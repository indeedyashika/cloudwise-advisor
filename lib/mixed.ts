/**
 * ============================================================================
 * CloudWise — Optimal Mixed Reserved + On-Demand IaaS (/lib/mixed.ts)
 * ============================================================================
 * Pure FinOps optimizer that searches every VM size (Small, Medium, Large)
 * and every reserved baseline count `k = 0..peakInstances`:
 *   - Reserved baseline: `k` instances billed 720 h/month at 40% off.
 *   - On-Demand burst: for each hour `h` where `needed[h] > k`, pay On-Demand
 *     for the `(needed[h] - k)` excess instances across 30 days.
 *   - Total = reservedCompute + onDemandCompute + storage + transfer.
 *
 * Returns the globally cheapest `(vmSize, k)` mix along with its savings vs.
 * pure On-Demand IaaS and pure Reserved IaaS.
 */

import { RATE_CARD, SCALING_PARAMS, type VmSize } from "@/config/params";
import {
  calculateAllModelCosts,
  computeAddOnCosts,
  instancesNeeded,
  type AllModelsCost,
  type OptionCost,
  type Workload,
} from "./cost";
import { formatInr } from "./format";

export interface MixedIaaSResult extends OptionCost {
  vmSize: VmSize;
  /** Number of baseline reserved instances (0..peakInstances). */
  reservedCount: number;
  /** Peak hourly instances required on the chosen VM size. */
  peakInstances: number;
  /** Monthly INR spent on the `k` reserved baseline instances. */
  reservedCompute: number;
  /** Monthly INR spent on On-Demand burst instances where `needed[h] > k`. */
  onDemandCompute: number;
  /** Monthly INR saved compared to pure On-Demand IaaS. */
  savingsVsOnDemand: number;
  /** Monthly INR saved compared to pure Reserved IaaS. */
  savingsVsReserved: number;
  /** Short human-readable explanation for the cost comparison table. */
  explanation: string;
}

function roundInr(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Builds a concise explanation string describing the optimal mix & savings. */
function buildExplanation(
  vmLabel: string,
  k: number,
  peak: number,
  savingsVsOnDemand: number,
  savingsVsReserved: number
): string {
  const maxBurst = Math.max(0, peak - k);
  const mixPart =
    k === 0
      ? `0 reserved + up to ${peak} On-Demand ${vmLabel}`
      : maxBurst === 0
      ? `${k} reserved ${vmLabel} (covers 100% of peak)`
      : `${k} reserved ${vmLabel} baseline + up to ${maxBurst} On-Demand burst`;

  return `${mixPart} · saves ${formatInr(
    savingsVsOnDemand
  )} vs On-Demand and ${formatInr(savingsVsReserved)} vs Reserved`;
}

/**
 * Searches all VM sizes and `k = 0..peakInstances` to find the cheapest
 * Reserved + On-Demand IaaS mix over a 30-day (720-hour) month.
 */
export function calculateOptimalMixedIaaS(
  workload: Workload,
  precomputedCosts?: AllModelsCost
): MixedIaaSResult {
  const costs = precomputedCosts ?? calculateAllModelCosts(workload);
  const { storage, transfer } = computeAddOnCosts(
    workload.storageGB,
    workload.dataOutGB
  );

  const vmSizes = Object.keys(RATE_CARD.vm) as VmSize[];
  const discountMultiplier = 1 - RATE_CARD.reservedIaaS.discountRate;

  let best: Omit<
    MixedIaaSResult,
    "savingsVsOnDemand" | "savingsVsReserved" | "explanation"
  > | null = null;

  for (const vmSize of vmSizes) {
    const vm = RATE_CARD.vm[vmSize];
    const needed = workload.hourlyRps.map((rps) =>
      instancesNeeded(rps, vm.capacityRps)
    );
    const peakInstances =
      needed.length > 0 ? Math.max(...needed) : SCALING_PARAMS.minInstances;

    // Because the piecewise-linear cost function C(k) is convex, its global
    // minimum over k in [0..peakInstances] always occurs at one of the distinct
    // breakpoints `{0, ...needed}` (at most 25 candidates, O(1) even for huge spikes).
    const candidateKs = Array.from(new Set([0, ...needed])).sort(
      (a, b) => a - b
    );

    for (const k of candidateKs) {
      const reservedCompute = roundInr(
        k *
          vm.hourlyRateInr *
          discountMultiplier *
          RATE_CARD.reservedIaaS.billedHoursPerMonth
      );

      const dailyExcessInstanceHours = needed.reduce(
        (sum, req) => sum + Math.max(0, req - k),
        0
      );
      const onDemandCompute = roundInr(
        dailyExcessInstanceHours *
          SCALING_PARAMS.daysPerMonth *
          vm.hourlyRateInr
      );

      const compute = roundInr(reservedCompute + onDemandCompute);
      const total = roundInr(compute + storage + transfer);

      if (best === null || total < best.total) {
        best = {
          vmSize,
          reservedCount: k,
          peakInstances,
          reservedCompute,
          onDemandCompute,
          compute,
          storage: roundInr(storage),
          transfer: roundInr(transfer),
          total,
        };
      }
    }
  }

  const chosen = best!;
  const savingsVsOnDemand = roundInr(costs.onDemandIaaS.total - chosen.total);
  const savingsVsReserved = roundInr(costs.reservedIaaS.total - chosen.total);
  const vmLabel = RATE_CARD.vm[chosen.vmSize].label;

  return {
    ...chosen,
    savingsVsOnDemand,
    savingsVsReserved,
    explanation: buildExplanation(
      vmLabel,
      chosen.reservedCount,
      chosen.peakInstances,
      savingsVsOnDemand,
      savingsVsReserved
    ),
  };
}
