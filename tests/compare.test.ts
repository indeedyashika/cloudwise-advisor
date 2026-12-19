/**
 * ============================================================================
 * CloudWise — Vitest Tests for /lib/compare.ts (tests/compare.test.ts)
 * ============================================================================
 */

import { describe, expect, it } from "vitest";
import { RATE_CARD, WORKLOAD_TEMPLATES } from "@/config/params";
import {
  buildCostComparisonRows,
  validateCompareParams,
} from "@/lib/compare";
import { calculateAllModelCosts } from "@/lib/cost";
import type { ScenarioRecord } from "@/lib/db";
import { simulateElasticity } from "@/lib/elasticity";
import { recommendModels } from "@/lib/recommend";

function makeScenario(
  id: string,
  name: string,
  template: (typeof WORKLOAD_TEMPLATES)[keyof typeof WORKLOAD_TEMPLATES]
): ScenarioRecord {
  const workload = {
    users: template.users,
    hourlyRps: [...template.hourlyRps],
    storageGB: template.storageGB,
    dataOutGB: template.dataOutGB,
    needsOsControl: template.needsOsControl,
    dataOnCampus: template.dataOnCampus,
    offTheShelf: template.offTheShelf,
    sharedByStartups: template.sharedByStartups,
  };
  const recommendation = recommendModels(workload);
  const costs = calculateAllModelCosts(workload);
  const vm = RATE_CARD.vm[costs.onDemandIaaS.vmSize];
  const elasticity = simulateElasticity(
    workload.hourlyRps,
    vm.capacityRps,
    vm.hourlyRateInr
  );
  return {
    id,
    name,
    workload,
    result: { recommendation, costs, elasticity },
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("validateCompareParams", () => {
  it("returns an error when either id is missing", () => {
    expect(validateCompareParams(undefined, undefined).isValid).toBe(false);
    expect(validateCompareParams("id-a", undefined).isValid).toBe(false);
    expect(validateCompareParams(undefined, "id-b").isValid).toBe(false);
  });

  it("returns an error when both ids are the same", () => {
    const res = validateCompareParams("same-id", "same-id");
    expect(res.isValid).toBe(false);
    expect(res.error).toContain("cannot be the same");
  });

  it("passes when two distinct ids are provided", () => {
    expect(validateCompareParams("id-a", "id-b")).toEqual({ isValid: true });
  });
});

describe("buildCostComparisonRows", () => {
  it("computes exact ₹ and % differences per option between two scenarios", () => {
    const scenarioA = makeScenario(
      "00000000-0000-0000-0000-000000000001",
      "College ERP",
      WORKLOAD_TEMPLATES.collegeErp
    );
    const scenarioB = makeScenario(
      "00000000-0000-0000-0000-000000000002",
      "Food delivery",
      WORKLOAD_TEMPLATES.foodDelivery
    );

    const rows = buildCostComparisonRows(scenarioA, scenarioB);
    expect(rows).toHaveLength(5);

    // Check SaaS row: A = 1200 * 150 = 180000, B = 5000 * 150 = 750000
    // diffInr = +570000, diffPct = (570000 / 180000) * 100 = 316.67%
    const saasRow = rows.find((r) => r.id === "saas")!;
    expect(saasRow.totalA).toBe(180000);
    expect(saasRow.totalB).toBe(750000);
    expect(saasRow.diffInr).toBe(570000);
    expect(saasRow.diffPct).toBe(316.67);
  });
});
