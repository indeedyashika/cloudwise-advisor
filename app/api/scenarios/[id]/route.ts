/**
 * ============================================================================
 * GET & DELETE /api/scenarios/[id] — Single Saved Scenario API
 * ============================================================================
 * Fetches or deletes one saved scenario by UUID. Returns HTTP 404 when the
 * UUID is malformed or no matching row exists in Neon Postgres.
 */

import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  deleteScenario,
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

export async function DELETE(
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
    const deleted = await deleteScenario(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    revalidatePath("/scenarios");
    revalidatePath("/compare");
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/scenarios/[id] failed:", error);
    return NextResponse.json(
      {
        error: isMissingScenariosTableError(error)
          ? MISSING_TABLE_ERROR_MESSAGE
          : "Could not delete scenario.",
      },
      { status: 500 }
    );
  }
}
