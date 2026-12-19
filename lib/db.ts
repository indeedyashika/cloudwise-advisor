/**
 * ============================================================================
 * CloudWise — Stateless Neon Postgres Client (/lib/db.ts)
 * ============================================================================
 * Uses `@neondatabase/serverless` over HTTPS so it works seamlessly inside
 * stateless Vercel serverless functions with zero local disk storage.
 *
 * Security & Free-Tier Note:
 *   Reads `process.env.DATABASE_URL` at runtime. Never hardcodes credentials.
 *   If `DATABASE_URL` is unset, `isDatabaseConfigured()` returns false and
 *   CloudWise continues running as a stateless calculator without crashing.
 */

import { neon } from "@neondatabase/serverless";
import { INPUT_LIMITS } from "@/config/params";
import type { SavedScenario, ServiceModelId, WorkloadInput } from "./types";

/** Returns true when a Neon Postgres connection string is configured. */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/** Creates a stateless Neon HTTP query client using the env variable. */
function getSqlClient() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }
  return neon(url);
}

/** Ensures the `scenarios` table exists before reading or writing. */
async function ensureSchema() {
  const sql = getSqlClient();
  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id SERIAL PRIMARY KEY,
      scenario_name VARCHAR(80) NOT NULL,
      input_json JSONB NOT NULL,
      recommended_model VARCHAR(32) NOT NULL,
      recommended_monthly_inr DOUBLE PRECISION NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

/** Maps a raw Postgres row into the typed `SavedScenario` interface. */
function mapRow(row: Record<string, unknown>): SavedScenario {
  return {
    id: Number(row.id),
    scenarioName: String(row.scenario_name),
    input: row.input_json as WorkloadInput,
    recommendedModel: row.recommended_model as ServiceModelId,
    recommendedMonthlyInr: Number(row.recommended_monthly_inr),
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

/** Lists the most recent saved scenarios from Neon Postgres. */
export async function listSavedScenarios(): Promise<SavedScenario[]> {
  await ensureSchema();
  const sql = getSqlClient();
  const rows = await sql`
    SELECT id, scenario_name, input_json, recommended_model, recommended_monthly_inr, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT ${INPUT_LIMITS.maxSavedScenarios}
  `;
  return rows.map((row) => mapRow(row as Record<string, unknown>));
}

/** Saves a scenario and its computed recommendation to Neon Postgres. */
export async function insertSavedScenario(
  input: WorkloadInput,
  recommendedModel: ServiceModelId,
  recommendedMonthlyInr: number
): Promise<SavedScenario> {
  await ensureSchema();
  const sql = getSqlClient();
  const rows = await sql`
    INSERT INTO scenarios (
      scenario_name,
      input_json,
      recommended_model,
      recommended_monthly_inr
    )
    VALUES (
      ${input.scenarioName},
      ${JSON.stringify(input)}::jsonb,
      ${recommendedModel},
      ${recommendedMonthlyInr}
    )
    RETURNING id, scenario_name, input_json, recommended_model, recommended_monthly_inr, created_at
  `;
  return mapRow(rows[0] as Record<string, unknown>);
}

/** Deletes a saved scenario by ID. Returns true if a row was removed. */
export async function deleteSavedScenario(id: number): Promise<boolean> {
  await ensureSchema();
  const sql = getSqlClient();
  const rows = await sql`
    DELETE FROM scenarios
    WHERE id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
}
