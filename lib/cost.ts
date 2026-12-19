/**
 * ============================================================================
 * CloudWise — Service-Model Cost Calculators (/lib/cost.ts)
 * ============================================================================
 * Pure functions that price all 5 hosting/service models using ONLY the rates
 * defined in `/config/params.ts`:
 *   1. IaaS On-Demand  (Small ₹4/h, Medium ₹8/h, Large ₹16/h)
 *   2. IaaS Reserved   (40% off On-Demand, billed 720 h/month)
 *   3. PaaS            (₹6/h, 150 rps, scales +1 instance per hour)
 *   4. SaaS            (₹150/user/month)
 *   5. On-Premises     (VM Large 400 rps, ₹2,40,000/36m + ₹3,000/m per server)
 *
 * Shared add-ons: Storage (₹2/GB-month) + Transfer out (₹5/GB).
 */

import { RATE_CARD, SCALING_PARAMS, TCO_HORIZONS } from "@/config/params";
import {
  calculateInstancesNeeded,
  generateHourlyRpsProfile,
  simulateElasticScaling,
  simulateStaticCapacity,
  summarizeSimulation,
} from "./sizing";
import type { CostBreakdown, ModelEvaluation, WorkloadInput } from "./types";

/** Calculates shared monthly storage and outbound bandwidth (egress) costs. */
export function calculateInfrastructureAddOns(
  storageGb: number,
  transferOutGb: number
) {
  const storageInr = storageGb * RATE_CARD.storage.ratePerGbMonthInr;
  const transferOutInr = transferOutGb * RATE_CARD.transferOut.ratePerGbInr;
  return { storageInr, transferOutInr };
}

/** Assembles monthly, 1-year, and 3-year TCO totals from cost components. */
export function buildCostBreakdown(
  computeInr: number,
  storageInr: number,
  transferOutInr: number
): CostBreakdown {
  const monthlyTotalInr = computeInr + storageInr + transferOutInr;
  return {
    computeInr,
    storageInr,
    transferOutInr,
    monthlyTotalInr,
    annualTotalInr: monthlyTotalInr * TCO_HORIZONS.oneYearMonths,
    threeYearTcoInr: monthlyTotalInr * TCO_HORIZONS.threeYearMonths,
  };
}

/** 1. IaaS On-Demand: elastic VMs billed per active instance-hour. */
export function evaluateIaaSOnDemand(input: WorkloadInput): ModelEvaluation {
  const vm = RATE_CARD.vm[input.vmSize];
  const hourlyRps = generateHourlyRpsProfile(
    input.baseRps,
    input.peakRps,
    input.peakHoursPerDay
  );
  const hourlyProfile = simulateElasticScaling(hourlyRps, vm.capacityRps, null);
  const summary = summarizeSimulation(hourlyProfile, vm.capacityRps);

  const monthlyInstanceHours =
    summary.totalActiveInstanceHours * SCALING_PARAMS.daysPerMonth;
  const computeInr = monthlyInstanceHours * vm.hourlyRateInr;
  const { storageInr, transferOutInr } = calculateInfrastructureAddOns(
    input.storageGb,
    input.transferOutGb
  );

  return {
    id: "iaas-ondemand",
    name: `IaaS On-Demand (${vm.label})`,
    tagline: `₹${vm.hourlyRateInr}/h per VM · ${vm.capacityRps} rps · Pay only for active hours`,
    instanceCapacityRps: vm.capacityRps,
    minActiveInstances: summary.minActiveInstances,
    peakActiveInstances: summary.peakActiveInstances,
    avgActiveInstances: summary.avgActiveInstances,
    averageUtilisation: summary.averageUtilisation,
    underProvisionedHoursPerDay: summary.underProvisionedHoursPerDay,
    costs: buildCostBreakdown(computeInr, storageInr, transferOutInr),
    hourlyProfile,
    pros: [
      "Zero upfront commitment; scales down during off-peak hours",
      "Scales multiple VMs at once after the 1-hour warm-up delay",
    ],
    cons: [
      "Highest per-hour VM rate for steady 24/7 workloads",
      "1-hour scale-up delay can cause brief lag on sudden spikes",
    ],
  };
}

/** 2. IaaS Reserved: 40% discount off On-Demand, billed flat 720 h/month. */
export function evaluateIaaSReserved(input: WorkloadInput): ModelEvaluation {
  const vm = RATE_CARD.vm[input.vmSize];
  const hourlyRps = generateHourlyRpsProfile(
    input.baseRps,
    input.peakRps,
    input.peakHoursPerDay
  );
  const hourlyProfile = simulateStaticCapacity(hourlyRps, vm.capacityRps);
  const summary = summarizeSimulation(hourlyProfile, vm.capacityRps);

  const discountedRate =
    vm.hourlyRateInr * (1 - RATE_CARD.reservedIaaS.discountRate);
  const computeInr =
    summary.peakActiveInstances *
    discountedRate *
    RATE_CARD.reservedIaaS.billedHoursPerMonth;
  const { storageInr, transferOutInr } = calculateInfrastructureAddOns(
    input.storageGb,
    input.transferOutGb
  );

  return {
    id: "iaas-reserved",
    name: `IaaS Reserved (${vm.label})`,
    tagline: `40% off (₹${discountedRate.toFixed(2)}/h) · Billed 720 h/month for peak capacity`,
    instanceCapacityRps: vm.capacityRps,
    minActiveInstances: summary.minActiveInstances,
    peakActiveInstances: summary.peakActiveInstances,
    avgActiveInstances: summary.avgActiveInstances,
    averageUtilisation: summary.averageUtilisation,
    underProvisionedHoursPerDay: 0,
    costs: buildCostBreakdown(computeInr, storageInr, transferOutInr),
    hourlyProfile,
    pros: [
      "40% cheaper per hour than On-Demand for steady traffic",
      "Peak capacity is always warm — zero scale-up lag",
    ],
    cons: [
      "Charged for all 720 hours/month even when traffic is idle",
      "Over-provisions during off-peak hours on spiky workloads",
    ],
  };
}

/** 3. PaaS: managed platform (₹6/h, 150 rps) scaling 1 instance at a time. */
export function evaluatePaaS(input: WorkloadInput): ModelEvaluation {
  const { hourlyRateInr, capacityRps, scaleStepInstances } = RATE_CARD.paas;
  const hourlyRps = generateHourlyRpsProfile(
    input.baseRps,
    input.peakRps,
    input.peakHoursPerDay
  );
  const hourlyProfile = simulateElasticScaling(
    hourlyRps,
    capacityRps,
    scaleStepInstances
  );
  const summary = summarizeSimulation(hourlyProfile, capacityRps);

  const monthlyInstanceHours =
    summary.totalActiveInstanceHours * SCALING_PARAMS.daysPerMonth;
  const computeInr = monthlyInstanceHours * hourlyRateInr;
  const { storageInr, transferOutInr } = calculateInfrastructureAddOns(
    input.storageGb,
    input.transferOutGb
  );

  return {
    id: "paas",
    name: "PaaS (Managed App Platform)",
    tagline: `₹${hourlyRateInr}/h per instance · ${capacityRps} rps · Scales +${scaleStepInstances} instance/h`,
    instanceCapacityRps: capacityRps,
    minActiveInstances: summary.minActiveInstances,
    peakActiveInstances: summary.peakActiveInstances,
    avgActiveInstances: summary.avgActiveInstances,
    averageUtilisation: summary.averageUtilisation,
    underProvisionedHoursPerDay: summary.underProvisionedHoursPerDay,
    costs: buildCostBreakdown(computeInr, storageInr, transferOutInr),
    hourlyProfile,
    pros: [
      "Managed OS patching, routing, and deployments — low ops overhead",
      "Right-sized 150 rps granularity bridges Small and Medium VMs",
    ],
    cons: [
      "Scales only 1 instance per hour — slow to absorb sharp traffic spikes",
      "Less OS-level customization than raw IaaS VMs",
    ],
  };
}

/** 4. SaaS: turnkey per-user subscription (₹150/user/month). */
export function evaluateSaaS(input: WorkloadInput): ModelEvaluation {
  const hourlyRps = generateHourlyRpsProfile(
    input.baseRps,
    input.peakRps,
    input.peakHoursPerDay
  );
  const computeInr = input.users * RATE_CARD.saas.monthlyRatePerUserInr;

  // SaaS abstracts away infrastructure; we model a flat nominal profile for charts.
  const hourlyProfile = hourlyRps.map((demandRps, hour) => ({
    hour,
    demandRps,
    requiredInstances: 1,
    activeInstances: 1,
    effectiveCapacityRps: demandRps,
    isUnderProvisioned: false,
  }));

  return {
    id: "saas",
    name: "SaaS (Per-User Subscription)",
    tagline: `₹${RATE_CARD.saas.monthlyRatePerUserInr}/user/month · Compute, storage & egress bundled`,
    instanceCapacityRps: null,
    minActiveInstances: 0,
    peakActiveInstances: 0,
    avgActiveInstances: 0,
    averageUtilisation: SCALING_PARAMS.targetUtilisation,
    underProvisionedHoursPerDay: 0,
    costs: buildCostBreakdown(computeInr, 0, 0),
    hourlyProfile,
    pros: [
      "Zero infrastructure management, scaling, or capacity planning",
      "Very cost-effective for small teams with predictable user counts",
    ],
    cons: [
      "Costs scale linearly with users — expensive for large consumer apps",
      "Limited architectural customization and potential vendor lock-in",
    ],
  };
}

/**
 * 5. On-Premises: hardware equivalent to VM Large (400 rps per server).
 *    ₹2,40,000 CapEx amortized over 36 months + ₹3,000/month OpEx per server.
 */
export function evaluateOnPrem(input: WorkloadInput): ModelEvaluation {
  const { capacityRps, hardwareCapexInr, amortizationMonths, monthlyOpexInr } =
    RATE_CARD.onPrem;
  const hourlyRps = generateHourlyRpsProfile(
    input.baseRps,
    input.peakRps,
    input.peakHoursPerDay
  );
  const hourlyProfile = simulateStaticCapacity(hourlyRps, capacityRps);
  const summary = summarizeSimulation(hourlyProfile, capacityRps);

  const serversNeeded = calculateInstancesNeeded(input.peakRps, capacityRps);
  const monthlyCapexPerServer = hardwareCapexInr / amortizationMonths;
  const computeInr = serversNeeded * (monthlyCapexPerServer + monthlyOpexInr);
  const { storageInr, transferOutInr } = calculateInfrastructureAddOns(
    input.storageGb,
    input.transferOutGb
  );

  return {
    id: "on-prem",
    name: "On-Premises (VM Large Equivalent)",
    tagline: `₹${Math.round(monthlyCapexPerServer + monthlyOpexInr).toLocaleString("en-IN")}/server/mo · ${capacityRps} rps · 36-mo CapEx + OpEx`,
    instanceCapacityRps: capacityRps,
    minActiveInstances: summary.minActiveInstances,
    peakActiveInstances: summary.peakActiveInstances,
    avgActiveInstances: summary.avgActiveInstances,
    averageUtilisation: summary.averageUtilisation,
    underProvisionedHoursPerDay: 0,
    costs: buildCostBreakdown(computeInr, storageInr, transferOutInr),
    hourlyProfile,
    pros: [
      "Full data sovereignty and predictable hardware cost over 36 months",
      "Peak capacity is always available with zero cloud scale-up lag",
    ],
    cons: [
      "High upfront CapEx (₹2,40,000 per server) and 3-year hardware lock-in",
      "Requires in-house ops for power, cooling, and hardware replacement",
    ],
  };
}
