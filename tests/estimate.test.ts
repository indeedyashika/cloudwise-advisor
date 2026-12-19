/**
 * ============================================================================
 * CloudWise — Vitest Tests for POST /api/estimate (tests/estimate.test.ts)
 * ============================================================================
 * Exercises the App Router `POST` handler directly to confirm:
 *   - 400 with a clear error message on invalid/negative/incomplete input
 *   - 200 with `{ recommendation, costs, elasticity }` on valid input
 */

import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/estimate/route";
import { WORKLOAD_TEMPLATES } from "@/config/params";

function makeJsonRequest(payload: unknown): Request {
  return new Request("http://localhost:3000/api/estimate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

describe("POST /api/estimate", () => {
  it("returns 200 with recommendation, costs, and elasticity for valid workload", async () => {
    const tpl = WORKLOAD_TEMPLATES.foodDelivery;
    const res = await POST(
      makeJsonRequest({
        users: tpl.users,
        hourlyRps: [...tpl.hourlyRps],
        storageGB: tpl.storageGB,
        dataOutGB: tpl.dataOutGB,
        needsOsControl: tpl.needsOsControl,
        dataOnCampus: tpl.dataOnCampus,
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.recommendation.serviceModel).toBe("PaaS");
    expect(data.recommendation.deploymentModel).toBe("Public");
    expect(Array.isArray(data.recommendation.reasons)).toBe(true);
    expect(data.costs.onDemandIaaS.total).toBeGreaterThan(0);
    expect(data.costs.saas.total).toBe(tpl.users * 150);
    expect(data.elasticity.needed).toHaveLength(24);
    expect(data.elasticity.provisioned).toHaveLength(24);
    expect(data.elasticity.breachHours.length).toBeGreaterThan(0);
  });

  it("returns 400 with a clear error message when hourlyRps does not have 24 values", async () => {
    const res = await POST(
      makeJsonRequest({
        users: 50,
        hourlyRps: [10, 20, 30],
        storageGB: 100,
        dataOutGB: 50,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );

    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("24");
  });

  it("returns 400 with a clear error message on negative numbers", async () => {
    const res = await POST(
      makeJsonRequest({
        users: -10,
        hourlyRps: Array(24).fill(50),
        storageGB: 100,
        dataOutGB: 50,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );

    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("cannot be negative");
  });

  it("returns 400 on malformed JSON body", async () => {
    const badReq = new Request("http://localhost:3000/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-valid-json",
    });

    const res = await POST(badReq);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("Invalid JSON");
  });

  it("defaults offTheShelf for <= 50 users when omitted, while respecting explicit false", async () => {
    // 20 users, no OS control, offTheShelf absent -> SaaS
    const resDefaultSaas = await POST(
      makeJsonRequest({
        users: 20,
        hourlyRps: Array(24).fill(20),
        storageGB: 50,
        dataOutGB: 20,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );
    expect(resDefaultSaas.status).toBe(200);
    expect((await resDefaultSaas.json()).recommendation.serviceModel).toBe(
      "SaaS"
    );

    // 20 users, no OS control, explicit offTheShelf: false -> PaaS
    const resExplicitFalse = await POST(
      makeJsonRequest({
        users: 20,
        hourlyRps: Array(24).fill(20),
        storageGB: 50,
        dataOutGB: 20,
        needsOsControl: false,
        dataOnCampus: false,
        offTheShelf: false,
      })
    );
    expect(resExplicitFalse.status).toBe(200);
    expect((await resExplicitFalse.json()).recommendation.serviceModel).toBe(
      "PaaS"
    );

    // 500 users, no OS control, offTheShelf absent -> PaaS
    const resManyUsers = await POST(
      makeJsonRequest({
        users: 500,
        hourlyRps: Array(24).fill(100),
        storageGB: 100,
        dataOutGB: 100,
        needsOsControl: false,
        dataOnCampus: false,
      })
    );
    expect(resManyUsers.status).toBe(200);
    expect((await resManyUsers.json()).recommendation.serviceModel).toBe(
      "PaaS"
    );
  });
});
