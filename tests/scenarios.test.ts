/**
 * ============================================================================
 * CloudWise — Vitest Tests for Scenarios API & UUID Guards (tests/scenarios.test.ts)
 * ============================================================================
 */

import { describe, expect, it } from "vitest";
import { GET as getScenarioByIdRoute } from "@/app/api/scenarios/[id]/route";
import { GET as listScenariosRoute } from "@/app/api/scenarios/route";
import { isValidUuid } from "@/lib/db";

describe("isValidUuid", () => {
  it("accepts valid v4 UUIDs and rejects non-UUID strings", () => {
    expect(isValidUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isValidUuid("not-a-uuid")).toBe(false);
    expect(isValidUuid("12345")).toBe(false);
    expect(isValidUuid("")).toBe(false);
  });
});

describe("Scenarios API routes (stateless behavior)", () => {
  it("GET /api/scenarios/[id] returns 404 for invalid UUID", async () => {
    const req = new Request("http://localhost:3000/api/scenarios/bad-id");
    const res = await getScenarioByIdRoute(req, { params: { id: "bad-id" } });
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe("Scenario not found.");
  });

  it("GET /api/scenarios returns configured: false when DATABASE_URL is unset", async () => {
    const original = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      const res = await listScenariosRoute();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual({ configured: false, scenarios: [] });
    } finally {
      if (original !== undefined) {
        process.env.DATABASE_URL = original;
      }
    }
  });
});
