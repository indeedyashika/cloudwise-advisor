/**
 * ============================================================================
 * GET /api/scenarios/[id] — Single Saved Scenario API
 * ============================================================================
 * Fetches one saved scenario by UUID. Returns HTTP 404 when the UUID is
 * malformed or no matching row exists in Neon Postgres.
 */

import { NextResponse } from "next/server";
import {
  getScenarioById,
  isDatabaseConfigured,
  isMissingScenariosTableError,
  isValidUuid,
  MISSING_TABLE_ERROR_MESSAGE,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: { id: string } }
) {
  const { id } = context.params;

  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Scenario not found." },
      { status: 404 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured." },
      { status: 503 }
    );
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (error) {
    console.error("GET /api/scenarios/[id] failed:", error);
    return NextResponse.json(
      {
        error: isMissingScenariosTableError(error)
          ? MISSING_TABLE_ERROR_MESSAGE
          : "Could not fetch scenario from Neon Postgres.",
      },
      { status: 500 }
    );
  }
}
