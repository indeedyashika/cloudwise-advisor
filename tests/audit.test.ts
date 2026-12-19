/**
 * ============================================================================
 * CloudWise — Edge-Case & Resilience Audit Tests (tests/audit.test.ts)
 * ============================================================================
 * Verifies every audited edge case:
 *   1. All-zero traffic
 *   2. Single huge spike (fast O(1) mixed optimizer, no NaN/hang)
 *   3. 0 users
 *   4. Non-numeric input
 *   5. Very large numbers exceeding INPUT_LIMITS
 *   6. Missing DATABASE_URL env var
 */

import { describe, expect, it } from "vitest";
import { POST as estimatePost } from "@/app/api/estimate/route";
import { POST as saveScenarioPost } from "@/app/api/scenarios/route";
import { INPUT_LIMITS } from "@/config/params";
import { validateWorkloadForm } from "@/lib/validation";

function jsonReq(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Resilience & Edge-Case Audit", () => {
  it("handles all-zero traffic and 0 users cleanly without NaN or division by zero", async () => {
    const res = await estimatePost(
      jsonReq("http://localhost:3000/api/estimate", {
        users: 0,
        hourlyRps: Array(24).fill(0),
        storageGB: 0,
        dataOutGB: 0,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.costs.saas.total).toBe(0);
    expect(data.costs.onDemandIaaS.total).toBeGreaterThan(0); // min 1 instance
    expect(data.elasticity.breachHours).toEqual([]);
    expect(data.elasticity.overProvisioningWastePct).toBe(0);
    expect(data.breakEven.breakEvenMonth).toBeNull();
    expect(Number.isFinite(data.mixedIaaS.total)).toBe(true);
  });

  it("handles a single huge spike (500,000 rps) instantaneously via O(1) breakpoint search", async () => {
    const start = Date.now();
    const res = await estimatePost(
      jsonReq("http://localhost:3000/api/estimate", {
        users: 1000,
        hourlyRps: [...Array(23).fill(0), 500_000],
        storageGB: 100,
        dataOutGB: 100,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );
    const elapsedMs = Date.now() - start;

    expect(res.status).toBe(200);
    expect(elapsedMs).toBeLessThan(500);
    const data = await res.json();
    expect(data.elasticity.breachHours).toEqual([23]);
    expect(Number.isFinite(data.mixedIaaS.total)).toBe(true);
    expect(data.mixedIaaS.savingsVsReserved).toBeGreaterThan(0);
  });

  it("rejects non-numeric inputs cleanly in both form and API validators", async () => {
    const formRes = validateWorkloadForm({
      users: "abc",
      hourlyRps: ["not-a-num", ...Array(23).fill("10")],
      storageGB: "NaN",
      dataOutGB: "50",
      needsOsControl: false,
      dataOnCampus: false,
      offTheShelf: false,
      sharedByStartups: false,
    });
    expect(formRes.isValid).toBe(false);
    expect(formRes.errors.users).toBeDefined();
    expect(formRes.errors.storageGB).toBeDefined();
    expect(formRes.errors.hourlyErrors[0]).toBe("Required");

    const apiRes = await estimatePost(
      jsonReq("http://localhost:3000/api/estimate", {
        users: "abc",
        hourlyRps: Array(24).fill(10),
        storageGB: 10,
        dataOutGB: 10,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );
    expect(apiRes.status).toBe(400);
    const data = await apiRes.json();
    expect(data.error).toContain("finite number");
  });

  it("rejects very large numbers exceeding INPUT_LIMITS with friendly errors", async () => {
    const apiRes = await estimatePost(
      jsonReq("http://localhost:3000/api/estimate", {
        users: INPUT_LIMITS.users.max + 1,
        hourlyRps: Array(24).fill(10),
        storageGB: 10,
        dataOutGB: 10,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );
    expect(apiRes.status).toBe(400);
    const data = await apiRes.json();
    expect(data.error).toContain("cannot exceed");

    const hugeRpsRes = await estimatePost(
      jsonReq("http://localhost:3000/api/estimate", {
        users: 10,
        hourlyRps: [INPUT_LIMITS.hourlyRps.max + 1, ...Array(23).fill(10)],
        storageGB: 10,
        dataOutGB: 10,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );
    expect(hugeRpsRes.status).toBe(400);
  });

  it("returns friendly 503 on POST /api/scenarios when DATABASE_URL is missing", async () => {
    const original = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      const res = await saveScenarioPost(
        jsonReq("http://localhost:3000/api/scenarios", {
          name: "Test",
          workload: {
            users: 10,
            hourlyRps: Array(24).fill(10),
            storageGB: 10,
            dataOutGB: 10,
            needsOsControl: false,
            dataOnCampus: false,
          },
        })
      );
      expect(res.status).toBe(503);
      const data = await res.json();
      expect(data.error).toContain("DATABASE_URL");
    } finally {
      if (original !== undefined) {
        process.env.DATABASE_URL = original;
      }
    }
  });
});
