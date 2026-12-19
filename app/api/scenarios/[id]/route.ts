/**
 * ============================================================================
 * DELETE /api/scenarios/[id] — Delete a Saved Scenario
 * ============================================================================
 */

import { NextResponse } from "next/server";
import { deleteSavedScenario, isDatabaseConfigured } from "@/lib/db";

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured." },
      { status: 503 }
    );
  }

  const id = Number(context.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid scenario ID." }, { status: 400 });
  }

  try {
    const deleted = await deleteSavedScenario(id);
    if (!deleted) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("Failed to delete scenario:", error);
    return NextResponse.json(
      { error: "Could not delete scenario." },
      { status: 500 }
    );
  }
}
