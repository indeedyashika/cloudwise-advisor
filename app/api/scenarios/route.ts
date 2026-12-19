/**
 * ============================================================================
 * GET & POST /api/scenarios — Saved Scenarios API (Neon Postgres)
 * ============================================================================
 * - GET:  Lists saved scenarios ordered newest first.
 * - POST: Validates `{ name, workload }`, computes `{ recommendation, costs,
 *         elasticity }` via pure `/lib` functions, and persists to Neon Postgres.
 *
 * Stateless — nothing is written to disk.
 */

import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { RATE_CARD } from "@/config/params";
import { calculateBreakEven } from "@/lib/breakeven";
import { calculateAllModelCosts } from "@/lib/cost";
import {
  isDatabaseConfigured,
  isMissingScenariosTableError,
  listScenarios,
  MISSING_TABLE_ERROR_MESSAGE,
  saveScenario,
  type EstimateResult,
} from "@/lib/db";
import { simulateElasticity } from "@/lib/elasticity";
import { calculateOptimalMixedIaaS } from "@/lib/mixed";
import { recommendModels } from "@/lib/recommend";
import { validateWorkloadJson } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { configured: false, scenarios: [] },
      { status: 200 }
    );
  }

  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ configured: true, scenarios }, { status: 200 });
  } catch (error) {
    console.error("GET /api/scenarios failed:", error);
    return NextResponse.json(
      {
        error: isMissingScenariosTableError(error)
          ? MISSING_TABLE_ERROR_MESSAGE
          : "Could not load scenarios from Neon Postgres.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "DATABASE_URL is not configured. Add your free Neon Postgres connection string to .env.local or Vercel Environment Variables.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object with 'name' and 'workload'." },
      { status: 400 }
    );
  }

  const obj = body as Record<string, unknown>;
  const name =
    typeof obj.name === "string" && obj.name.trim().length > 0
      ? obj.name.trim()
      : "";

  if (!name) {
    return NextResponse.json(
      { error: "Field 'name' is required." },
      { status: 400 }
    );
  }

  const validation = validateWorkloadJson(obj.workload);
  if (!validation.isValid || !validation.workload) {
    return NextResponse.json(
      { error: validation.error ?? "Invalid workload payload." },
      { status: 400 }
    );
  }

  const workload = validation.workload;
  const recommendation = recommendModels(workload);
  const costs = calculateAllModelCosts(workload);
  const cheapestVm = RATE_CARD.vm[costs.onDemandIaaS.vmSize];
  const elasticity = simulateElasticity(
    workload.hourlyRps,
    cheapestVm.capacityRps,
    cheapestVm.hourlyRateInr
  );
  const breakEven = calculateBreakEven(workload, costs);
  const mixedIaaS = calculateOptimalMixedIaaS(workload, costs);

  const result: EstimateResult = {
    recommendation,
    costs,
    elasticity,
    breakEven,
    mixedIaaS,
  };

  try {
    const scenario = await saveScenario(name, workload, result);
    revalidatePath("/scenarios");
    revalidatePath("/compare");
    return NextResponse.json({ scenario }, { status: 201 });
  } catch (error) {
    console.error("POST /api/scenarios failed:", error);
    return NextResponse.json(
      {
        error: isMissingScenariosTableError(error)
          ? MISSING_TABLE_ERROR_MESSAGE
          : "Could not save scenario to Neon Postgres.",
      },
      { status: 500 }
    );
  }
}
