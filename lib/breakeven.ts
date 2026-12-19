/**
 * ============================================================================
 * CloudWise — 48-Month On-Prem vs. Cloud Break-Even Model (/lib/breakeven.ts)
 * ============================================================================
 * Pure function computing cumulative monthly spend across months 1..48:
 *   - On-Premises: upfront hardware CapEx (₹2,40,000 × servers) paid at t = 0
 *     plus recurring monthly OpEx (₹3,000 × servers) + storage + transfer.
 *   - Cheapest Cloud Option: the lowest-cost monthly option among
 *     `onDemandIaaS`, `reservedIaaS`, `paas`, and `saas`, accumulated linearly.
 *
 * Returns the first month (1..48) where `onPremCumulative <= cloudCumulative`,
 * or `null` if on-prem never breaks even within 48 months.
 */

import { RATE_CARD, TCO_HORIZONS } from "@/config/params";
import {
  calculateAllModelCosts,
  computeAddOnCosts,
  instancesNeeded,
  type AllModelsCost,
  type Workload,
} from "./cost";

export type CloudOptionKey = "onDemandIaaS" | "reservedIaaS" | "paas" | "saas";

export interface BreakEvenPoint {
  month: number;
  onPremCumulative: number;
  cloudCumulative: number;
}

export interface BreakEvenResult {
  cheapestCloudModel: CloudOptionKey;
  cheapestCloudLabel: string;
  cheapestCloudMonthlyInr: number;
  onPremServers: number;
  onPremUpfrontInr: number;
  onPremMonthlyRecurringInr: number;
  /** First month in 1..48 where on-prem <= cheapest cloud, or null. */
  breakEvenMonth: number | null;
  /** Viva-friendly sentence summarizing the break-even outcome. */
  summarySentence: string;
  points: BreakEvenPoint[];
}

function roundInr(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Identifies the cheapest cloud option (excluding On-Premises). */
function pickCheapestCloud(costs: AllModelsCost): {
  key: CloudOptionKey;
  label: string;
  monthlyTotal: number;
} {
  const candidates: Array<{
    key: CloudOptionKey;
    label: string;
    monthlyTotal: number;
  }> = [
    {
      key: "onDemandIaaS",
      label: `On-Demand IaaS (${RATE_CARD.vm[costs.onDemandIaaS.vmSize].label})`,
      monthlyTotal: costs.onDemandIaaS.total,
    },
    {
      key: "reservedIaaS",
      label: `Reserved IaaS (${RATE_CARD.vm[costs.reservedIaaS.vmSize].label})`,
      monthlyTotal: costs.reservedIaaS.total,
    },
    {
      key: "paas",
      label: "PaaS",
      monthlyTotal: costs.paas.total,
    },
    {
      key: "saas",
      label: "SaaS",
      monthlyTotal: costs.saas.total,
    },
  ];

  return candidates.reduce((best, curr) =>
    curr.monthlyTotal < best.monthlyTotal ? curr : best
  );
}

/**
 * Computes 1..48 month cumulative costs for On-Premises vs. the cheapest cloud
 * option and returns the first break-even month (or `null`).
 */
export function calculateBreakEven(
  workload: Workload,
  precomputedCosts?: AllModelsCost
): BreakEvenResult {
  const costs = precomputedCosts ?? calculateAllModelCosts(workload);
  const cheapestCloud = pickCheapestCloud(costs);

  const peakRps = Math.max(...workload.hourlyRps, 0);
  const onPremServers = instancesNeeded(peakRps, RATE_CARD.onPrem.capacityRps);
  const { storage, transfer } = computeAddOnCosts(
    workload.storageGB,
    workload.dataOutGB
  );

  const onPremUpfrontInr = roundInr(
    onPremServers * RATE_CARD.onPrem.hardwareCapexInr
  );
  const onPremMonthlyRecurringInr = roundInr(
    onPremServers * RATE_CARD.onPrem.monthlyOpexInr + storage + transfer
  );

  const horizon = TCO_HORIZONS.breakEvenHorizonMonths;
  const points: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 1; month <= horizon; month++) {
    const onPremCumulative = roundInr(
      onPremUpfrontInr + month * onPremMonthlyRecurringInr
    );
    const cloudCumulative = roundInr(month * cheapestCloud.monthlyTotal);

    if (breakEvenMonth === null && onPremCumulative <= cloudCumulative) {
      breakEvenMonth = month;
    }

    points.push({
      month,
      onPremCumulative,
      cloudCumulative,
    });
  }

  const summarySentence =
    breakEvenMonth !== null
      ? `On-prem breaks even in month ${breakEvenMonth} against ${cheapestCloud.label}.`
      : `On-prem never breaks even within ${horizon} months against ${cheapestCloud.label}.`;

  return {
    cheapestCloudModel: cheapestCloud.key,
    cheapestCloudLabel: cheapestCloud.label,
    cheapestCloudMonthlyInr: cheapestCloud.monthlyTotal,
    onPremServers,
    onPremUpfrontInr,
    onPremMonthlyRecurringInr,
    breakEvenMonth,
    summarySentence,
    points,
  };
}
