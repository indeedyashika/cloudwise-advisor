/**
 * ============================================================================
 * CloudWise — Pure Monthly Cost Engine (/lib/cost.ts)
 * ============================================================================
 *
 * ASSUMPTIONS & MODELING RULES (30-Day Billing Month):
 * 1. Billing period: 1 month = 30 days = 720 hours (`SCALING_PARAMS.daysPerMonth`,
 *    `SCALING_PARAMS.hoursPerMonth`). The 24-hour `hourlyRps[24]` profile repeats
 *    identically for all 30 days.
 * 2. Capacity sizing formula: For any hour with demand `rps` and instance
 *    capacity `C`, instances needed = `max(minInstances, ceil(rps / (C × 0.7)))`,
 *    keeping a 30% headroom buffer (`targetUtilisation = 0.7`, `minInstances = 1`).
 * 3. On-Demand IaaS: Evaluates Small (₹4/h, 100 rps), Medium (₹8/h, 200 rps),
 *    and Large (₹16/h, 400 rps) independently across all 24 hours, scales by 30
 *    days, and picks the cheapest VM size (ties broken Small -> Medium -> Large).
 * 4. Reserved IaaS: Applies a 40% discount (`discountRate = 0.4`) to the hourly
 *    VM rate and bills flat for 720 hours/month at peak hourly instance count
 *    (`peakRps = max(hourlyRps)`), picking the cheapest VM size.
 * 5. PaaS: ₹6/h per instance at 150 rps capacity, billed hourly using
 *    `max(1, ceil(rps / (150 × 0.7)))` summed over 24 hours × 30 days.
 * 6. SaaS: ₹150/user/month. Storage and outbound transfer are bundled (₹0).
 * 7. On-Premises: Hardware equivalent to VM Large (400 rps/server). Peak-sized
 *    servers = `max(1, ceil(peakRps / (400 × 0.7)))`. Monthly compute cost per
 *    server = `₹2,40,000 / 36 months + ₹3,000/month`.
 * 8. Shared Add-Ons (applied to IaaS On-Demand, IaaS Reserved, PaaS, On-Prem):
 *    Storage = `storageGB × ₹2/GB-month`; Transfer out = `dataOutGB × ₹5/GB`.
 * 9. Constraint flags (`needsOsControl`, `dataOnCampus`) are preserved on
 *    `Workload` for downstream feasibility/advisory rules; this module computes
 *    pure costs for all five options regardless of policy constraints.
 * 10. All numeric rates and limits come exclusively from `/config/params.ts`.
 * 11. Monetary outputs are rounded to 2 decimal places (paise) to avoid
 *     IEEE-754 floating-point drift (e.g., `0.6 * 720`).
 */

import { RATE_CARD, SCALING_PARAMS, type VmSize } from "@/config/params";

/** Standard 24-hour workload input for cost modeling. */
export interface Workload {
  users: number;
  /** 24 hourly RPS values representing one typical day. */
  hourlyRps: number[];
  storageGB: number;
  dataOutGB: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
}

/** Monthly INR cost breakdown for a single hosting/service option. */
export interface OptionCost {
  compute: number;
  storage: number;
  transfer: number;
  total: number;
}

/** Monthly cost breakdown for VM-based IaaS options, including chosen VM size. */
export interface VmOptionCost extends OptionCost {
  vmSize: VmSize;
}

/** Combined monthly cost output across all 5 service models. */
export interface AllModelsCost {
  onDemandIaaS: VmOptionCost;
  reservedIaaS: VmOptionCost;
  paas: OptionCost;
  saas: OptionCost;
  onPrem: OptionCost;
}

/** Core sizing formula: max(minInstances, ceil(rps / (capacity × 0.7))). */
export function instancesNeeded(rps: number, capacityRps: number): number {
  if (rps <= 0) {
    return SCALING_PARAMS.minInstances;
  }
  const effectiveCapacity = capacityRps * SCALING_PARAMS.targetUtilisation;
  return Math.max(
    SCALING_PARAMS.minInstances,
    Math.ceil(rps / effectiveCapacity)
  );
}

/** Computes shared monthly storage and outbound transfer costs. */
export function computeAddOnCosts(storageGB: number, dataOutGB: number) {
  const storage = storageGB * RATE_CARD.storage.ratePerGbMonthInr;
  const transfer = dataOutGB * RATE_CARD.transferOut.ratePerGbInr;
  return { storage, transfer };
}

/** Rounds an INR amount to 2 decimal places (paise) to eliminate float drift. */
function roundInr(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/** Helper to assemble an `OptionCost` with total = compute + storage + transfer. */
function makeOptionCost(
  compute: number,
  storage: number,
  transfer: number
): OptionCost {
  const c = roundInr(compute);
  const s = roundInr(storage);
  const t = roundInr(transfer);
  return {
    compute: c,
    storage: s,
    transfer: t,
    total: roundInr(c + s + t),
  };
}

/**
 * 1. On-Demand IaaS: evaluates Small, Medium, and Large VMs using hourly
 *    instance counts over 30 days and returns the cheapest VM size.
 */
export function calculateOnDemandIaaS(workload: Workload): VmOptionCost {
  const { storage, transfer } = computeAddOnCosts(
    workload.storageGB,
    workload.dataOutGB
  );
  const vmSizes = Object.keys(RATE_CARD.vm) as VmSize[];

  let best: VmOptionCost | null = null;

  for (const vmSize of vmSizes) {
    const vm = RATE_CARD.vm[vmSize];
    const dailyInstanceHours = workload.hourlyRps.reduce(
      (sum, rps) => sum + instancesNeeded(rps, vm.capacityRps),
      0
    );
    const compute =
      dailyInstanceHours * SCALING_PARAMS.daysPerMonth * vm.hourlyRateInr;
    const candidate: VmOptionCost = {
      ...makeOptionCost(compute, storage, transfer),
      vmSize,
    };

    if (best === null || candidate.total < best.total) {
      best = candidate;
    }
  }

  return best!;
}

/**
 * 2. Reserved IaaS: 40% off hourly rate, billed flat 720 h/month at peak
 *    hourly instance count. Evaluates all 3 VM sizes and picks the cheapest.
 */
export function calculateReservedIaaS(workload: Workload): VmOptionCost {
  const { storage, transfer } = computeAddOnCosts(
    workload.storageGB,
    workload.dataOutGB
  );
  const peakRps = Math.max(...workload.hourlyRps, 0);
  const vmSizes = Object.keys(RATE_CARD.vm) as VmSize[];
  const discountMultiplier = 1 - RATE_CARD.reservedIaaS.discountRate;

  let best: VmOptionCost | null = null;

  for (const vmSize of vmSizes) {
    const vm = RATE_CARD.vm[vmSize];
    const peakInstances = instancesNeeded(peakRps, vm.capacityRps);
    const compute =
      peakInstances *
      vm.hourlyRateInr *
      discountMultiplier *
      RATE_CARD.reservedIaaS.billedHoursPerMonth;
    const candidate: VmOptionCost = {
      ...makeOptionCost(compute, storage, transfer),
      vmSize,
    };

    if (best === null || candidate.total < best.total) {
      best = candidate;
    }
  }

  return best!;
}

/**
 * 3. PaaS: max(1, ceil(rps / (150 × 0.7))) per hour × ₹6/h over 30 days.
 */
export function calculatePaaS(workload: Workload): OptionCost {
  const { storage, transfer } = computeAddOnCosts(
    workload.storageGB,
    workload.dataOutGB
  );
  const dailyInstanceHours = workload.hourlyRps.reduce(
    (sum, rps) => sum + instancesNeeded(rps, RATE_CARD.paas.capacityRps),
    0
  );
  const compute =
    dailyInstanceHours *
    SCALING_PARAMS.daysPerMonth *
    RATE_CARD.paas.hourlyRateInr;

  return makeOptionCost(compute, storage, transfer);
}

/**
 * 4. SaaS: users × ₹150/month; storage and outbound transfer are included.
 */
export function calculateSaaS(workload: Workload): OptionCost {
  const compute = workload.users * RATE_CARD.saas.monthlyRatePerUserInr;
  return makeOptionCost(compute, 0, 0);
}

/**
 * 5. On-Premises: servers = max(1, ceil(peak / (400 × 0.7))), billed at
 *    (₹2,40,000 / 36 + ₹3,000) per server/month + storage + transfer.
 */
export function calculateOnPrem(workload: Workload): OptionCost {
  const { storage, transfer } = computeAddOnCosts(
    workload.storageGB,
    workload.dataOutGB
  );
  const peakRps = Math.max(...workload.hourlyRps, 0);
  const servers = instancesNeeded(peakRps, RATE_CARD.onPrem.capacityRps);
  const monthlyPerServer =
    RATE_CARD.onPrem.hardwareCapexInr / RATE_CARD.onPrem.amortizationMonths +
    RATE_CARD.onPrem.monthlyOpexInr;
  const compute = servers * monthlyPerServer;

  return makeOptionCost(compute, storage, transfer);
}

/** Computes monthly costs for all 5 service models in one pure call. */
export function calculateAllModelCosts(workload: Workload): AllModelsCost {
  return {
    onDemandIaaS: calculateOnDemandIaaS(workload),
    reservedIaaS: calculateReservedIaaS(workload),
    paas: calculatePaaS(workload),
    saas: calculateSaaS(workload),
    onPrem: calculateOnPrem(workload),
  };
}
