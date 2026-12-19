/**
 * ============================================================================
 * CloudWise — Pure Scenario Comparison Logic (/lib/compare.ts)
 * ============================================================================
 * Pure helper functions for `/compare?a=<id>&b=<id>`:
 *   - Validates `a` and `b` query params (missing or identical IDs)
 *   - Computes per-row monthly cost differences in INR (₹) and percentage (%)
 *   - Summarizes workload input metrics (peak/avg RPS) for side-by-side display
 */

import { RATE_CARD } from "@/config/params";
import type { ScenarioRecord } from "./db";
import { computeBurstMetrics } from "./recommend";

export interface CompareValidation {
  isValid: boolean;
  error?: string;
}

export interface CostDiffRow {
  id: string;
  label: string;
  totalA: number;
  totalB: number;
  /** Signed INR difference: `totalB - totalA` (negative means B is cheaper). */
  diffInr: number;
  /** Signed percentage difference relative to A: `((totalB - totalA) / totalA) * 100`. */
  diffPct: number | null;
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Validates `/compare?a=<id>&b=<id>` parameters.
 * Returns a clear user-facing error if either ID is missing or both are equal.
 */
export function validateCompareParams(
  a: string | undefined,
  b: string | undefined
): CompareValidation {
  const idA = a?.trim() ?? "";
  const idB = b?.trim() ?? "";

  if (!idA && !idB) {
    return {
      isValid: false,
      error:
        "Select two saved scenarios above to compare them side by side (both 'a' and 'b' are required).",
    };
  }
  if (!idA) {
    return {
      isValid: false,
      error: "Scenario A ('a') is missing. Please choose Scenario A.",
    };
  }
  if (!idB) {
    return {
      isValid: false,
      error: "Scenario B ('b') is missing. Please choose Scenario B.",
    };
  }
  if (idA === idB) {
    return {
      isValid: false,
      error:
        "Scenario A and Scenario B cannot be the same. Please select two different scenarios.",
    };
  }

  return { isValid: true };
}

/** Builds one cost-diff row computing `B - A` in both ₹ and %. */
function makeDiffRow(
  id: string,
  label: string,
  totalA: number,
  totalB: number
): CostDiffRow {
  const diffInr = roundTwo(totalB - totalA);
  const diffPct =
    totalA > 0 ? roundTwo(((totalB - totalA) / totalA) * 100) : null;
  return { id, label, totalA, totalB, diffInr, diffPct };
}

/**
 * Computes per-option monthly total cost differences (₹ and %) between
 * Scenario A and Scenario B across all 5 service models.
 */
export function buildCostComparisonRows(
  a: ScenarioRecord,
  b: ScenarioRecord
): CostDiffRow[] {
  const costsA = a.result.costs;
  const costsB = b.result.costs;

  const odLabelA = RATE_CARD.vm[costsA.onDemandIaaS.vmSize].label;
  const odLabelB = RATE_CARD.vm[costsB.onDemandIaaS.vmSize].label;
  const resLabelA = RATE_CARD.vm[costsA.reservedIaaS.vmSize].label;
  const resLabelB = RATE_CARD.vm[costsB.reservedIaaS.vmSize].label;

  return [
    makeDiffRow(
      "onDemandIaaS",
      odLabelA === odLabelB
        ? `On-Demand IaaS (${odLabelA})`
        : `On-Demand IaaS (${odLabelA} vs ${odLabelB})`,
      costsA.onDemandIaaS.total,
      costsB.onDemandIaaS.total
    ),
    makeDiffRow(
      "reservedIaaS",
      resLabelA === resLabelB
        ? `Reserved IaaS (${resLabelA})`
        : `Reserved IaaS (${resLabelA} vs ${resLabelB})`,
      costsA.reservedIaaS.total,
      costsB.reservedIaaS.total
    ),
    makeDiffRow("paas", "PaaS", costsA.paas.total, costsB.paas.total),
    makeDiffRow("saas", "SaaS", costsA.saas.total, costsB.saas.total),
    makeDiffRow("onPrem", "On-Premises", costsA.onPrem.total, costsB.onPrem.total),
  ];
}

/** Computes concise input stats (peak RPS, avg RPS, burst ratio) for a scenario. */
export function summarizeScenarioWorkload(scenario: ScenarioRecord) {
  const { peakRps, avgRps, peakToAvgRatio } = computeBurstMetrics(
    scenario.workload.hourlyRps
  );
  return {
    peakRps,
    avgRps: roundTwo(avgRps),
    peakToAvgRatio: roundTwo(peakToAvgRatio),
  };
}
