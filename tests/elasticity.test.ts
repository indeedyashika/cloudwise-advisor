/**
 * ============================================================================
 * CloudWise — Vitest Tests for /lib/elasticity.ts (tests/elasticity.test.ts)
 * ============================================================================
 * Verifies the 1-hour scale-up delay rule, SLA breach detection, fixed vs.
 * elastic instance-hours, over-provisioning waste %, and daily money saved.
 */

import { describe, expect, it } from "vitest";
import { RATE_CARD } from "@/config/params";
import { simulateElasticity } from "@/lib/elasticity";

describe("simulateElasticity", () => {
  it("detects SLA breach hour on a sudden traffic spike and computes exact savings", () => {
    /**
     * Spike scenario on VM Small (capacity = 100 rps, effective = 70 rps, price = ₹4/h):
     * - Hours 0..8  (9h):  50 rps  -> needed = 1
     * - Hours 9..11 (3h): 280 rps  -> needed = ceil(280 / 70) = 4
     * - Hours 12..23 (12h): 50 rps -> needed = 1
     *
     * Applying the 1-hour scale-up delay rule:
     * - Hours 0..8:  provisioned = 1 (matches needed = 1)
     * - Hour 9:      needed[9]=4 > needed[8]=1 -> provisioned[9] = 1 (SLA BREACH!)
     * - Hours 10..11: needed[10]=4 <= needed[9]=4 -> provisioned = 4
     * - Hours 12..23: needed drops to 1 -> provisioned = 1
     *
     * Totals (waste & savings measured against neededInstanceHours):
     * - fixed = 4 -> fixedInstanceHours = 4 * 24 = 96
     * - neededInstanceHours = 9*1 + 3*4 + 12*1 = 33
     * - elasticInstanceHours (provisioned) = 9*1 + 1 + 2*4 + 12*1 = 30
     * - savedInstanceHours = 96 - 33 = 63
     * - overProvisioningWastePct = (63 / 96) * 100 = 65.625% -> 65.63%
     * - moneySaved = 63 * ₹4 = ₹252
     */
    const hourlyRps = [
      ...Array(9).fill(50),
      ...Array(3).fill(280),
      ...Array(12).fill(50),
    ];

    const result = simulateElasticity(
      hourlyRps,
      RATE_CARD.vm.small.capacityRps,
      RATE_CARD.vm.small.hourlyRateInr
    );

    expect(result.fixed).toBe(4);
    expect(result.needed[8]).toBe(1);
    expect(result.needed[9]).toBe(4);
    expect(result.provisioned[9]).toBe(1); // 1-hour delay
    expect(result.provisioned[10]).toBe(4); // arrived next hour
    expect(result.provisioned[12]).toBe(1); // scaled down after spike
    expect(result.breachHours).toEqual([9]);
    expect(result.fixedInstanceHours).toBe(96);
    expect(result.neededInstanceHours).toBe(33);
    expect(result.elasticInstanceHours).toBe(30);
    expect(result.overProvisioningWastePct).toBe(65.63);
    expect(result.moneySaved).toBe(252);
  });

  it("reports zero breaches and zero waste on a flat 24-hour workload", () => {
    const hourlyRps = Array(24).fill(140); // Medium VM (eff 140) -> 1 instance all day
    const result = simulateElasticity(
      hourlyRps,
      RATE_CARD.vm.medium.capacityRps,
      RATE_CARD.vm.medium.hourlyRateInr
    );

    expect(result.fixed).toBe(1);
    expect(result.breachHours).toEqual([]);
    expect(result.fixedInstanceHours).toBe(24);
    expect(result.elasticInstanceHours).toBe(24);
    expect(result.overProvisioningWastePct).toBe(0);
    expect(result.moneySaved).toBe(0);
  });

  it("records consecutive breach hours during a multi-hour rising ramp", () => {
    // PaaS capacity = 150 rps (eff 105 rps), ₹6/h
    // Hour 0..9: 50 rps (1 inst), Hour 10: 200 rps (2 inst), Hour 11: 400 rps (4 inst), Hour 12..23: 50 rps (1 inst)
    const hourlyRps = [
      ...Array(10).fill(50),
      200,
      400,
      ...Array(12).fill(50),
    ];

    const result = simulateElasticity(
      hourlyRps,
      RATE_CARD.paas.capacityRps,
      RATE_CARD.paas.hourlyRateInr
    );

    // Hour 10: needed 2 > prev 1 -> provisioned 1 (breach)
    // Hour 11: needed 4 > prev 2 -> provisioned 2 (breach)
    expect(result.breachHours).toEqual([10, 11]);
    expect(result.provisioned[10]).toBe(1);
    expect(result.provisioned[11]).toBe(2);
    expect(result.fixed).toBe(4);
  });
});
