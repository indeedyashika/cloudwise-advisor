/**
 * ============================================================================
 * CloudWise — Vitest Tests for /lib/recommend.ts (tests/recommend.test.ts)
 * ============================================================================
 * Tests all 6 recommendation rules, verifies the exported `RECOMMENDATION_RULES`
 * data array structure, and checks that reasons reference actual input values.
 */

import { describe, expect, it } from "vitest";
import {
  RECOMMENDATION_RULES,
  recommendModels,
  type RecommendationInput,
} from "@/lib/recommend";

const baseWorkload: RecommendationInput = {
  users: 120,
  hourlyRps: Array(24).fill(100),
  storageGB: 100,
  dataOutGB: 100,
  needsOsControl: false,
  dataOnCampus: false,
};

describe("RECOMMENDATION_RULES data array", () => {
  it("exports all 6 rules with id, condition, effect, and explanation", () => {
    expect(RECOMMENDATION_RULES).toHaveLength(6);
    for (const rule of RECOMMENDATION_RULES) {
      expect(rule.id.length).toBeGreaterThan(0);
      expect(rule.condition.length).toBeGreaterThan(0);
      expect(rule.effect.length).toBeGreaterThan(0);
      expect(rule.explanation.length).toBeGreaterThan(0);
    }
  });
});

describe("recommendModels", () => {
  it("recommends IaaS when needsOsControl is true", () => {
    const result = recommendModels({
      ...baseWorkload,
      needsOsControl: true,
    });
    expect(result.serviceModel).toBe("IaaS");
    expect(result.reasons.some((r) => r.includes("needsOsControl = true"))).toBe(
      true
    );
  });

  it("recommends PaaS for low-ops standard app without OS control", () => {
    const result = recommendModels({
      ...baseWorkload,
      needsOsControl: false,
      offTheShelf: false,
    });
    expect(result.serviceModel).toBe("PaaS");
    expect(result.reasons.some((r) => r.includes("120 users"))).toBe(true);
  });

  it("recommends SaaS for off-the-shelf need with few users", () => {
    const result = recommendModels({
      ...baseWorkload,
      users: 25,
      offTheShelf: true,
      needsOsControl: false,
    });
    expect(result.serviceModel).toBe("SaaS");
    expect(result.reasons.some((r) => r.includes("25 users"))).toBe(true);
  });

  it("recommends Private when dataOnCampus is true and traffic is steady", () => {
    const result = recommendModels({
      ...baseWorkload,
      dataOnCampus: true,
    });
    expect(result.deploymentModel).toBe("Private");
    expect(
      result.reasons.some((r) => r.toLowerCase().includes("on campus"))
    ).toBe(true);
  });

  it("recommends Hybrid when dataOnCampus is true and traffic is bursty (peak/avg > 3)", () => {
    // 22h @ 20 rps + 2h @ 400 rps -> avg = 51.67, peak = 400, ratio = 7.74 > 3
    const burstyRps = [...Array(22).fill(20), 400, 400];
    const result = recommendModels({
      ...baseWorkload,
      hourlyRps: burstyRps,
      dataOnCampus: true,
    });
    expect(result.deploymentModel).toBe("Hybrid");
    expect(result.reasons.some((r) => r.includes("400"))).toBe(true);
  });

  it("recommends Public when traffic is bursty (peak/avg > 3) and data is not on campus", () => {
    const burstyRps = [...Array(22).fill(20), 400, 400];
    const result = recommendModels({
      ...baseWorkload,
      hourlyRps: burstyRps,
      dataOnCampus: false,
    });
    expect(result.deploymentModel).toBe("Public");
    expect(result.reasons.some((r) => r.includes("Bursty traffic"))).toBe(true);
  });

  it("recommends Community when several startups share infrastructure", () => {
    const result = recommendModels({
      ...baseWorkload,
      sharedByStartups: true,
    });
    expect(result.deploymentModel).toBe("Community");
    expect(
      result.reasons.some((r) => r.includes("sharedByStartups = true"))
    ).toBe(true);
  });
});
