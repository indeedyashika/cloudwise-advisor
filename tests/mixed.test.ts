/**
 * ============================================================================
 * CloudWise — Vitest Tests for /lib/mixed.ts (tests/mixed.test.ts)
 * ============================================================================
 * Verifies optimal `(vmSize, k)` Reserved + On-Demand mix search with
 * hand-computed expected values and savings vs. pure On-Demand & pure Reserved.
 */

import { describe, expect, it } from "vitest";
import type { Workload } from "@/lib/cost";
import { calculateOptimalMixedIaaS } from "@/lib/mixed";

describe("calculateOptimalMixedIaaS", () => {
  it("finds k=1 Reserved VM Small + On-Demand bursts for a spiky daytime workload", () => {
    /**
     * Workload: 16h @ 50 rps + 8h @ 200 rps, storage 100 GB (₹200), dataOut 60 GB (₹300).
     * On VM Small (₹4/h, eff 70 rps): 16h need 1 inst, 8h need 3 inst (peak = 3).
     *   - k=0 (pure On-Demand): 40*30*4 = ₹4,800 compute -> ₹5,300 total
     *   - k=1: Reserved 1*4*0.6*720 = ₹1,728 + On-Demand 8*(3-1)*30*4 = ₹1,920
     *          -> ₹3,648 compute -> ₹4,148 total (OPTIMAL!)
     *   - k=2: Reserved ₹3,456 + On-Demand 8*(3-2)*30*4 = ₹960 -> ₹4,416 compute
     *   - k=3 (pure Reserved): 3*1728 = ₹5,184 compute -> ₹5,684 total
     * Savings:
     *   - vs On-Demand: 5300 - 4148 = ₹1,152
     *   - vs Reserved:  5684 - 4148 = ₹1,536
     */
    const workload: Workload = {
      users: 40,
      hourlyRps: [...Array(16).fill(50), ...Array(8).fill(200)],
      storageGB: 100,
      dataOutGB: 60,
      needsOsControl: false,
      dataOnCampus: false,
    };

    const res = calculateOptimalMixedIaaS(workload);

    expect(res.vmSize).toBe("small");
    expect(res.reservedCount).toBe(1);
    expect(res.peakInstances).toBe(3);
    expect(res.reservedCompute).toBe(1728);
    expect(res.onDemandCompute).toBe(1920);
    expect(res.compute).toBe(3648);
    expect(res.storage).toBe(200);
    expect(res.transfer).toBe(300);
    expect(res.total).toBe(4148);
    expect(res.savingsVsOnDemand).toBe(1152);
    expect(res.savingsVsReserved).toBe(1536);
    expect(res.explanation).toContain("1 reserved VM Small");
  });

  it("converges to pure Reserved (k = peakInstances) on a flat 24/7 workload", () => {
    const workload: Workload = {
      users: 500,
      hourlyRps: Array(24).fill(280), // 4 Small VMs 24/7
      storageGB: 100,
      dataOutGB: 100,
      needsOsControl: false,
      dataOnCampus: false,
    };

    const res = calculateOptimalMixedIaaS(workload);

    expect(res.reservedCount).toBe(res.peakInstances);
    expect(res.onDemandCompute).toBe(0);
    expect(res.savingsVsReserved).toBe(0);
    expect(res.savingsVsOnDemand).toBeGreaterThan(0);
  });

  it("beats both pure On-Demand and pure Reserved on a sharp 2-hour flash spike", () => {
    // 22h @ 50 rps (1 Small VM) + 2h @ 630 rps (9 Small VMs)
    const workload: Workload = {
      users: 300,
      hourlyRps: [...Array(22).fill(50), 630, 630],
      storageGB: 50,
      dataOutGB: 50,
      needsOsControl: false,
      dataOnCampus: false,
    };

    const res = calculateOptimalMixedIaaS(workload);

    expect(res.vmSize).toBe("small");
    expect(res.reservedCount).toBe(1);
    expect(res.peakInstances).toBe(9);
    expect(res.savingsVsOnDemand).toBeGreaterThan(0);
    expect(res.savingsVsReserved).toBeGreaterThan(0);
  });
});
