/**
 * ============================================================================
 * GET & POST /api/scenarios — Saved Scenarios Endpoint (Neon Postgres)
 * ============================================================================
 * Stateless App Router handler that lists or persists workload scenarios in
 * Neon Postgres. Gracefully reports `configured: false` if DATABASE_URL is
 * not set yet.
 */

import { NextResponse } from "next/server";
import { evaluateWorkload } from "@/lib/advisor";
import {
  insertSavedScenario,
  isDatabaseConfigured,
  listSavedScenarios,
} from "@/lib/db";
import { sanitizeWorkloadInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ configured: false, scenarios: [] });
  }

  try {
    const scenarios = await listSavedScenarios();
    return NextResponse.json({ configured: true, scenarios });
  } catch (error) {
    console.error("Failed to list scenarios:", error);
    return NextResponse.json(
      { configured: true, error: "Could not read scenarios from Neon Postgres." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "DATABASE_URL is not set. Add your free Neon Postgres URL to .env.local or Vercel Env Vars to save scenarios.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const input = sanitizeWorkloadInput(body);
    // Re-evaluate server-side so stored recommendations always match the rate card.
    const report = evaluateWorkload(input);
    const saved = await insertSavedScenario(
      input,
      report.recommended.id,
      report.recommended.costs.monthlyTotalInr
    );
    return NextResponse.json({ configured: true, scenario: saved }, { status: 201 });
  } catch (error) {
    console.error("Failed to save scenario:", error);
    return NextResponse.json(
      { error: "Could not save scenario to Neon Postgres." },
      { status: 500 }
    );
  }
}
