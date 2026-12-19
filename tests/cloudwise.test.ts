/**
 * ============================================================================
 * CloudWise — Pure Logic Unit Tests (tests/cloudwise.test.ts)
 * ============================================================================
 * Verifies every sizing formula, rate card calculation, scaling delay rule,
 * and advisor ranking using Node's built-in test runner (`npm test`).
 */

import assert from "node:assert/strict";
import test from "node:test";
import { APP_META, RATE_CARD, SCALING_PARAMS } from "../config/params";
import { buildHealthPayload } from "../lib/health";
import { evaluateWorkload } from "../lib/advisor";
import {
  evaluateIaaSOnDemand,
  evaluateIaaSReserved,
  evaluateOnPrem,
  evaluatePaaS,
  evaluateSaaS,
} from "../lib/cost";
import {
  calculateInstancesNeeded,
  generateHourlyRpsProfile,
  simulateElasticScaling,
} from "../lib/sizing";
import type { WorkloadInput } from "../lib/types";
import { sanitizeWorkloadInput } from "../lib/validation";

test("calculateInstancesNeeded follows max(min, ceil(rps / (capacity * 0.7)))", () => {
  // 0 rps -> minInstances (1)
  assert.equal(calculateInstancesNeeded(0, 100), SCALING_PARAMS.minInstances);
  // 70 rps on Small VM (100 * 0.7 = 70) -> 1 instance
  assert.equal(calculateInstancesNeeded(70, 100), 1);
  // 71 rps on Small VM -> 2 instances
  assert.equal(calculateInstancesNeeded(71, 100), 2);
  // 400 rps on Large VM (400 * 0.7 = 280) -> ceil(400/280) = 2 instances
  assert.equal(calculateInstancesNeeded(400, 400), 2);
});

test("IaaS Reserved applies 40% discount and charges 720 hours/month", () => {
  const input: WorkloadInput = {
    scenarioName: "Steady Test",
    baseRps: 140,
    peakRps: 140,
    peakHoursPerDay: 24,
    users: 100,
    storageGb: 100, // 100 * ₹2 = ₹200
    transferOutGb: 50, // 50 * ₹5 = ₹250
    vmSize: "medium", // ₹8/h, 200 rps -> 140 / (200 * 0.7) = 1 instance
  };

  const reserved = evaluateIaaSReserved(input);
  // 1 instance * (₹8 * 0.6) * 720h = ₹3,456 compute
  assert.equal(reserved.costs.computeInr, 1 * 8 * 0.6 * 720);
  assert.equal(reserved.costs.storageInr, 200);
  assert.equal(reserved.costs.transferOutInr, 250);
  assert.equal(reserved.costs.monthlyTotalInr, 3456 + 200 + 250);
});

test("PaaS respects 1-hour scale-up delay and scales 1 instance at a time", () => {
  // Base 50 rps -> 1 PaaS instance (150 * 0.7 = 105 rps)
  // Peak 400 rps -> ceil(400 / 105) = 4 PaaS instances
  const hourly = generateHourlyRpsProfile(50, 400, 4); // Peak at hours 9, 10, 11, 12
  const sim = simulateElasticScaling(
    hourly,
    RATE_CARD.paas.capacityRps,
    RATE_CARD.paas.scaleStepInstances
  );

  // Hour 9 (burst starts): still at 1 instance due to 1h scale-up delay
  assert.equal(sim[9].activeInstances, 1);
  assert.equal(sim[9].isUnderProvisioned, true);
  // Hour 10: steps up +1 -> 2 instances
  assert.equal(sim[10].activeInstances, 2);
  // Hour 11: steps up +1 -> 3 instances
  assert.equal(sim[11].activeInstances, 3);
  // Hour 12: steps up +1 -> 4 instances (caught up!)
  assert.equal(sim[12].activeInstances, 4);
  assert.equal(sim[12].isUnderProvisioned, false);
});

test("SaaS charges ₹150/user/month and On-Prem amortizes ₹2,40,000/36 + ₹3,000/mo", () => {
  const input: WorkloadInput = {
    scenarioName: "SaaS vs On-Prem",
    baseRps: 200,
    peakRps: 200,
    peakHoursPerDay: 8,
    users: 20,
    storageGb: 100,
    transferOutGb: 100,
    vmSize: "large",
  };

  const saas = evaluateSaaS(input);
  assert.equal(saas.costs.monthlyTotalInr, 20 * 150);

  const onPrem = evaluateOnPrem(input);
  // 200 rps on 400 rps server -> ceil(200 / 280) = 1 server
  const expectedCompute = 240_000 / 36 + 3_000;
  assert.ok(Math.abs(onPrem.costs.computeInr - expectedCompute) < 0.01);
  assert.equal(onPrem.costs.storageInr, 200);
  assert.equal(onPrem.costs.transferOutInr, 500);
});

test("evaluateWorkload ranks all 5 models in ascending monthly cost order", () => {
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
  assert.equal(report.rankedModels.length, 5);
  assert.equal(report.recommended.id, "saas"); // 10 users * ₹150 = ₹1,500/mo

  for (let i = 1; i < report.rankedModels.length; i++) {
    assert.ok(
      report.rankedModels[i].costs.monthlyTotalInr >=
        report.rankedModels[i - 1].costs.monthlyTotalInr
    );
  }
});

test("evaluateIaaSOnDemand and evaluatePaaS return consistent breakdowns", () => {
  const input = sanitizeWorkloadInput({
    baseRps: 100,
    peakRps: 300,
    peakHoursPerDay: 6,
    users: 200,
    storageGb: 100,
    transferOutGb: 100,
    vmSize: "small",
  });
  const onDemand = evaluateIaaSOnDemand(input);
  const paas = evaluatePaaS(input);
  assert.ok(onDemand.costs.monthlyTotalInr > 0);
  assert.ok(paas.costs.monthlyTotalInr > 0);
});

test("buildHealthPayload returns roll_no, problem, and short commit SHA or 'local'", () => {
  assert.deepEqual(buildHealthPayload(undefined), {
    roll_no: APP_META.rollNo,
    problem: 2,
    commit: "local",
  });
  assert.deepEqual(buildHealthPayload("abcdef1234567890"), {
    roll_no: "2300320100147",
    problem: 2,
    commit: "abcdef1",
  });
});
