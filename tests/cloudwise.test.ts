/**
 * ============================================================================
 * CloudWise — Vitest Suite for Sizing, Advisor & Health (tests/cloudwise.test.ts)
 * ============================================================================
 */

import { describe, expect, it } from "vitest";
import { APP_META, RATE_CARD } from "@/config/params";
import { evaluateWorkload } from "@/lib/advisor";
import { buildHealthPayload } from "@/lib/health";
import { buildPdfFilename } from "@/lib/pdfReport";
import {
  generateHourlyRpsProfile,
  simulateElasticScaling,
} from "@/lib/sizing";
import {
  sanitizeWorkloadInput,
  validateWorkloadForm,
} from "@/lib/validation";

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
      roll_no: "2500320101354",
      problem: 2,
      commit: "abcdef1",
    });
  });
});

describe("validateWorkloadForm", () => {
  it("rejects negative values and missing hourly readings with inline errors", () => {
    const hours = Array(24).fill("50");
    hours[5] = "-10";
    hours[12] = "";

    const res = validateWorkloadForm({
      users: "-5",
      hourlyRps: hours,
      storageGB: "-1",
      dataOutGB: "100",
      needsOsControl: false,
      dataOnCampus: false,
      offTheShelf: false,
      sharedByStartups: false,
    });

    expect(res.isValid).toBe(false);
    expect(res.errors.users).toBeDefined();
    expect(res.errors.storageGB).toBeDefined();
    expect(res.errors.dataOutGB).toBeUndefined();
    expect(res.errors.hourlyErrors[5]).toBe("Must be ≥ 0");
    expect(res.errors.hourlyErrors[12]).toBe("Required");
    expect(res.errors.hourlyRps).toContain("2 of 24");
  });

  it("accepts a valid 24-hour workload draft", () => {
    const res = validateWorkloadForm({
      users: "100",
      hourlyRps: Array(24).fill("80"),
      storageGB: "200",
      dataOutGB: "150",
      needsOsControl: true,
      dataOnCampus: false,
      offTheShelf: false,
      sharedByStartups: false,
    });

    expect(res.isValid).toBe(true);
    expect(res.workload?.hourlyRps).toHaveLength(24);
    expect(res.workload?.users).toBe(100);
  });
});

describe("buildPdfFilename", () => {
  it("sanitizes scenario names into safe PDF filenames", () => {
    expect(buildPdfFilename("College ERP (2026)!")).toBe(
      "cloudwise-college-erp-2026.pdf"
    );
    expect(buildPdfFilename("   ")).toBe("cloudwise-scenario.pdf");
  });
});
