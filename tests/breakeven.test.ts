/**
 * ============================================================================
 * CloudWise — Vitest Tests for /lib/breakeven.ts (tests/breakeven.test.ts)
 * ============================================================================
 * Verifies 1..48 month cumulative on-prem vs. cheapest cloud cost math,
 * exact break-even month detection, and the `null` ("never within 48 months")
 * case.
 */

import { describe, expect, it } from "vitest";
import { calculateBreakEven } from "@/lib/breakeven";
import type { AllModelsCost, Workload } from "@/lib/cost";

describe("calculateBreakEven", () => {
  it("returns 48 monthly points and null when on-prem never breaks even within 48 months", () => {
    /**
     * Steady 280 rps workload (1 on-prem server = 400 rps @ 70% = 280 rps):
     * - storage = 100 * 2 = ₹200, transfer = 100 * 5 = ₹500
     * - On-Prem upfront = ₹2,40,000, monthly recurring = 3000 + 200 + 500 = ₹3,700
     * - Cheapest cloud = Reserved IaaS = 1 * 16 * 0.6 * 720 + 700 = ₹7,612/mo
     * - Monthly savings = 7612 - 3700 = ₹3,912 -> needs ceil(240000/3912) = 62 months (> 48)
     */
    const workload: Workload = {
      users: 500,
      hourlyRps: Array(24).fill(280),
      storageGB: 100,
      dataOutGB: 100,
      needsOsControl: false,
      dataOnCampus: false,
    };

    const res = calculateBreakEven(workload);

    expect(res.points).toHaveLength(48);
    expect(res.points[0]).toEqual({
      month: 1,
      onPremCumulative: 243_700,
      cloudCumulative: 7_612,
    });
    expect(res.points[47]).toEqual({
      month: 48,
      onPremCumulative: 240_000 + 48 * 3_700,
      cloudCumulative: 48 * 7_612,
    });
    expect(res.breakEvenMonth).toBeNull();
    expect(res.summarySentence).toContain("never breaks even within 48 months");
  });

  it("identifies exact break-even month when on-prem overtakes cheapest cloud within 48 months", () => {
    /**
     * 1 on-prem server: ₹2,40,000 upfront + ₹3,700/mo recurring (3000 + 200 + 500).
     * Synthetic cheapest cloud at ₹13,700/mo -> saves ₹10,000/mo.
     * Break-even = 240,000 / 10,000 = exact month 24:
     *   Month 23: onPrem = 325,100 > cloud = 315,100
     *   Month 24: onPrem = 328,800 <= cloud = 328,800
     */
    const workload: Workload = {
      users: 500,
      hourlyRps: Array(24).fill(280),
      storageGB: 100,
      dataOutGB: 100,
      needsOsControl: false,
      dataOnCampus: false,
    };

    const precomputedCosts: AllModelsCost = {
      onDemandIaaS: {
        vmSize: "large",
        compute: 15_000,
        storage: 200,
        transfer: 500,
        total: 15_700,
      },
      reservedIaaS: {
        vmSize: "large",
        compute: 13_000,
        storage: 200,
        transfer: 500,
        total: 13_700,
      },
      paas: { compute: 16_000, storage: 200, transfer: 500, total: 16_700 },
      saas: { compute: 75_000, storage: 0, transfer: 0, total: 75_000 },
      onPrem: {
        compute: 9_666.67,
        storage: 200,
        transfer: 500,
        total: 10_366.67,
      },
    };

    const res = calculateBreakEven(workload, precomputedCosts);

    expect(res.breakEvenMonth).toBe(24);
    expect(res.summarySentence).toContain("On-prem breaks even in month 24");
    expect(res.points[22].onPremCumulative).toBeGreaterThan(
      res.points[22].cloudCumulative
    );
    expect(res.points[23].onPremCumulative).toBeLessThanOrEqual(
      res.points[23].cloudCumulative
    );
  });
});
