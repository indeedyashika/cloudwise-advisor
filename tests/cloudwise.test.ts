/**
 * ============================================================================
 * CloudWise — Vitest Suite for Sizing, Advisor & Health (tests/cloudwise.test.ts)
 * ============================================================================
 */

import { describe, expect, it } from "vitest";
import { APP_META, RATE_CARD } from "@/config/params";
import { evaluateWorkload } from "@/lib/advisor";
import { buildHealthPayload } from "@/lib/health";
import {
  generateHourlyRpsProfile,
  simulateElasticScaling,
} from "@/lib/sizing";
import { sanitizeWorkloadInput } from "@/lib/validation";

describe("PaaS scaling simulation", () => {
  it("respects 1-hour scale-up delay and scales 1 instance at a time", () => {
    const hourly = generateHourlyRpsProfile(50, 400, 4); // Peak at hours 9..12
    const sim = simulateElasticScaling(
      hourly,
      RATE_CARD.paas.capacityRps,
      RATE_CARD.paas.scaleStepInstances
    );

    expect(sim[9].activeInstances).toBe(1);
    expect(sim[9].isUnderProvisioned).toBe(true);
    expect(sim[10].activeInstances).toBe(2);
    expect(sim[11].activeInstances).toBe(3);
    expect(sim[12].activeInstances).toBe(4);
    expect(sim[12].isUnderProvisioned).toBe(false);
  });
});

describe("Advisor ranking", () => {
  it("ranks all 5 models in ascending monthly cost order", () => {
    const input = sanitizeWorkloadInput({
      scenarioName: "Small Team",
      baseRps: 30,
      peakRps: 80,
      peakHoursPerDay: 6,
      users: 10,
      storageGb: 50,
      transferOutGb: 50,
      vmSize: "small",
    });

    const report = evaluateWorkload(input);
    expect(report.rankedModels).toHaveLength(5);
    expect(report.recommended.id).toBe("saas");

    for (let i = 1; i < report.rankedModels.length; i++) {
      expect(report.rankedModels[i].costs.monthlyTotalInr).toBeGreaterThanOrEqual(
        report.rankedModels[i - 1].costs.monthlyTotalInr
      );
    }
  });
});

describe("Health payload helper", () => {
  it("returns roll_no, problem, and first 7 chars of commit SHA or 'local'", () => {
    expect(buildHealthPayload(undefined)).toEqual({
      roll_no: APP_META.rollNo,
      problem: 2,
      commit: "local",
    });
    expect(buildHealthPayload("abcdef1234567890")).toEqual({
      roll_no: "2300320100147",
      problem: 2,
      commit: "abcdef1",
    });
  });
});
