/**
 * ============================================================================
 * CloudWise — Vitest Unit Tests for /lib/cost.ts (tests/cost.test.ts)
 * ============================================================================
 * Hand-computed expected values for 2 contrasting workloads over a 30-day
 * (720-hour) month so every figure can be verified with pen & paper in a viva.
 */

import { describe, expect, it } from "vitest";
import {
  calculateAllModelCosts,
  instancesNeeded,
  type Workload,
} from "@/lib/cost";

describe("instancesNeeded sizing formula", () => {
  it("computes max(1, ceil(rps / (capacity * 0.7)))", () => {
    expect(instancesNeeded(0, 100)).toBe(1);
    expect(instancesNeeded(70, 100)).toBe(1); // 70 / 70 = 1
    expect(instancesNeeded(71, 100)).toBe(2); // ceil(71 / 70) = 2
    expect(instancesNeeded(200, 150)).toBe(2); // ceil(200 / 105) = 2
    expect(instancesNeeded(500, 400)).toBe(2); // ceil(500 / 280) = 2
  });
});

describe("Workload 1: Spiky Daytime Campus App (40 users, 50 -> 200 rps)", () => {
  /**
   * Hand-computed expectations (30-day month):
   * - hourlyRps: 16h @ 50 rps + 8h @ 200 rps (peak = 200 rps)
   * - storage: 100 GB * ₹2 = ₹200
   * - transfer: 60 GB * ₹5 = ₹300
   *
   * 1. On-Demand IaaS:
   *    - Small (₹4/h, eff 70 rps): 16*1 + 8*3 = 40 inst-h/day -> 40*30*4 = ₹4,800 (CHEAPEST)
   *    - Medium (₹8/h, eff 140 rps): 16*1 + 8*2 = 32 inst-h/day -> 32*30*8 = ₹7,680
   *    - Large (₹16/h, eff 280 rps): 16*1 + 8*1 = 24 inst-h/day -> 24*30*16 = ₹11,520
   *    -> total = 4800 + 200 + 300 = ₹5,300 (vmSize: "small")
   *
   * 2. Reserved IaaS (40% off, 720h, peak = 200 rps):
   *    - Small: peak 3 inst * (4 * 0.6) * 720 = ₹5,184 (CHEAPEST)
   *    - Medium: peak 2 inst * (8 * 0.6) * 720 = ₹6,912
   *    - Large: peak 1 inst * (16 * 0.6) * 720 = ₹6,912
   *    -> total = 5184 + 200 + 300 = ₹5,684 (vmSize: "small")
   *
   * 3. PaaS (₹6/h, eff 105 rps):
   *    - 16*ceil(50/105)=16 + 8*ceil(200/105)=16 -> 32 inst-h/day
   *    - compute = 32 * 30 * 6 = ₹5,760
   *    -> total = 5760 + 200 + 300 = ₹6,260
   *
   * 4. SaaS:
   *    - compute = 40 * 150 = ₹6,000; storage = 0; transfer = 0; total = ₹6,000
   *
   * 5. On-Prem (eff 280 rps, peak = 200 rps):
   *    - servers = ceil(200 / 280) = 1
   *    - compute = 1 * (240000/36 + 3000) = ₹9,666.6667
   *    -> total = 9666.6667 + 200 + 300 = ₹10,166.6667
   */
  const workload1: Workload = {
    users: 40,
    hourlyRps: [...Array(16).fill(50), ...Array(8).fill(200)],
    storageGB: 100,
    dataOutGB: 60,
    needsOsControl: false,
    dataOnCampus: false,
  };

  it("matches all hand-computed costs across all 5 service models", () => {
    const result = calculateAllModelCosts(workload1);

    expect(result.onDemandIaaS).toEqual({
      vmSize: "small",
      compute: 4800,
      storage: 200,
      transfer: 300,
      total: 5300,
    });

    expect(result.reservedIaaS).toEqual({
      vmSize: "small",
      compute: 5184,
      storage: 200,
      transfer: 300,
      total: 5684,
    });

    expect(result.paas).toEqual({
      compute: 5760,
      storage: 200,
      transfer: 300,
      total: 6260,
    });

    expect(result.saas).toEqual({
      compute: 6000,
      storage: 0,
      transfer: 0,
      total: 6000,
    });

    expect(result.onPrem).toEqual({
      compute: 9666.67,
      storage: 200,
      transfer: 300,
      total: 10166.67,
    });
  });
});

describe("Workload 2: Steady High-Load Enterprise API (500 users, 500 rps 24/7)", () => {
  /**
   * Hand-computed expectations (30-day month):
   * - hourlyRps: 24h @ 500 rps (peak = 500 rps)
   * - storage: 500 GB * ₹2 = ₹1,000
   * - transfer: 400 GB * ₹5 = ₹2,000
   *
   * 1. On-Demand IaaS (720h):
   *    - Small (eff 70): ceil(500/70) = 8 -> 8 * 720 * 4 = ₹23,040
   *    - Medium (eff 140): ceil(500/140) = 4 -> 4 * 720 * 8 = ₹23,040
   *    - Large (eff 280): ceil(500/280) = 2 -> 2 * 720 * 16 = ₹23,040
   *    -> total = 23040 + 1000 + 2000 = ₹26,040 (tie broken to "small")
   *
   * 2. Reserved IaaS (40% off, 720h):
   *    - compute = 23040 * 0.6 = ₹13,824
   *    -> total = 13824 + 1000 + 2000 = ₹16,824
   *
   * 3. PaaS (eff 105 rps):
   *    - ceil(500 / 105) = 5 inst/h -> 5 * 24 * 30 * 6 = ₹21,600
   *    -> total = 21600 + 1000 + 2000 = ₹24,600
   *
   * 4. SaaS:
   *    - compute = 500 * 150 = ₹75,000; storage = 0; transfer = 0; total = ₹75,000
   *
   * 5. On-Prem (eff 280 rps):
   *    - servers = ceil(500 / 280) = 2
   *    - compute = 2 * (240000/36 + 3000) = ₹19,333.3333
   *    -> total = 19333.3333 + 1000 + 2000 = ₹22,333.3333
   */
  const workload2: Workload = {
    users: 500,
    hourlyRps: Array(24).fill(500),
    storageGB: 500,
    dataOutGB: 400,
    needsOsControl: true,
    dataOnCampus: false,
  };

  it("matches all hand-computed costs and favors Reserved IaaS", () => {
    const result = calculateAllModelCosts(workload2);

    expect(result.onDemandIaaS).toEqual({
      vmSize: "small",
      compute: 23040,
      storage: 1000,
      transfer: 2000,
      total: 26040,
    });

    expect(result.reservedIaaS).toEqual({
      vmSize: "small",
      compute: 13824,
      storage: 1000,
      transfer: 2000,
      total: 16824,
    });

    expect(result.paas).toEqual({
      compute: 21600,
      storage: 1000,
      transfer: 2000,
      total: 24600,
    });

    expect(result.saas).toEqual({
      compute: 75000,
      storage: 0,
      transfer: 0,
      total: 75000,
    });

    expect(result.onPrem).toEqual({
      compute: 19333.33,
      storage: 1000,
      transfer: 2000,
      total: 22333.33,
    });

    // Reserved IaaS should be strictly cheapest on this steady workload
    expect(result.reservedIaaS.total).toBeLessThan(result.onPrem.total);
    expect(result.reservedIaaS.total).toBeLessThan(result.paas.total);
    expect(result.reservedIaaS.total).toBeLessThan(result.onDemandIaaS.total);
    expect(result.reservedIaaS.total).toBeLessThan(result.saas.total);
  });
});
