/**
 * ============================================================================
 * CloudWise — Stateless Neon Postgres Data Layer (/lib/db.ts)
 * ============================================================================
 * Uses `@neondatabase/serverless` over HTTPS so it runs cleanly inside
 * stateless Vercel serverless functions with zero local disk writes.
 *
 * Schema:
 *   scenarios(id uuid pk default gen_random_uuid(), name text, workload jsonb,
 *             result jsonb, created_at timestamptz default now())
 */

import { neon } from "@neondatabase/serverless";
import { INPUT_LIMITS } from "@/config/params";
import type { BreakEvenResult } from "./breakeven";
import type { AllModelsCost } from "./cost";
import type { ElasticityResult } from "./elasticity";
import type { MixedIaaSResult } from "./mixed";
import type { RecommendationInput, RecommendationResult } from "./recommend";

/** Combined estimation payload stored in `scenarios.result`. */
export interface EstimateResult {
  recommendation: RecommendationResult;
  costs: AllModelsCost;
  elasticity: ElasticityResult;
  breakEven?: BreakEvenResult;
  mixedIaaS?: MixedIaaSResult;
}

/** Typed row from the Neon Postgres `scenarios` table. */
export interface ScenarioRecord {
  id: string;
  name: string;
  workload: RecommendationInput;
  result: EstimateResult;
  createdAt: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Returns true when `process.env.DATABASE_URL` is configured. */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/** Pure UUID format guard to prevent invalid Postgres `uuid` cast errors. */
export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

export const MISSING_TABLE_ERROR_MESSAGE =
  "Database table missing. Run db/schema.sql in the Neon SQL Editor.";

/** Returns true when Postgres reports that the `scenarios` relation is missing. */
export function isMissingScenariosTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const err = error as { code?: unknown; message?: unknown };
  if (err.code === "42P01") {
    return true;
  }
  if (
    typeof err.message === "string" &&
    /relation\s+"?scenarios"?\s+does not exist/i.test(err.message)
  ) {
    return true;
  }
  return false;
}

/** Creates a stateless Neon HTTP SQL client using `DATABASE_URL`. */
function getSqlClient() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }
  return neon(url);
}

/** Maps a raw Postgres row to a typed `ScenarioRecord`. */
function mapScenarioRow(row: Record<string, unknown>): ScenarioRecord {
  return {
    id: String(row.id),
    name: String(row.name),
    workload: row.workload as RecommendationInput,
    result: row.result as EstimateResult,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

/** Lists recent saved scenarios ordered newest first. */
export async function listScenarios(): Promise<ScenarioRecord[]> {
  const sql = getSqlClient();
  const rows = await sql`
    SELECT id, name, workload, result, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT ${INPUT_LIMITS.maxSavedScenarios}
  `;
  return rows.map((row) => mapScenarioRow(row as Record<string, unknown>));
}

/** Fetches a single saved scenario by UUID, or returns `null` if not found. */
export async function getScenarioById(
  id: string
): Promise<ScenarioRecord | null> {
  if (!isValidUuid(id)) {
    return null;
  }
  const sql = getSqlClient();
  const rows = await sql`
    SELECT id, name, workload, result, created_at
    FROM scenarios
    WHERE id = ${id}::uuid
    LIMIT 1
  `;
  if (rows.length === 0) {
    return null;
  }
  return mapScenarioRow(rows[0] as Record<string, unknown>);
}

/** Inserts a new saved scenario and returns the created record with UUID. */
export async function saveScenario(
  name: string,
  workload: RecommendationInput,
  result: EstimateResult
): Promise<ScenarioRecord> {
  const sql = getSqlClient();
  const trimmedName =
    name.trim().slice(0, INPUT_LIMITS.scenarioNameMaxLength) ||
    "Untitled Scenario";

  const rows = await sql`
    INSERT INTO scenarios (name, workload, result)
    VALUES (
      ${trimmedName},
      ${JSON.stringify(workload)}::jsonb,
      ${JSON.stringify(result)}::jsonb
    )
    RETURNING id, name, workload, result, created_at
  `;
  return mapScenarioRow(rows[0] as Record<string, unknown>);
}

/** Deletes a saved scenario by UUID. Returns true if a row was deleted. */
export async function deleteScenario(id: string): Promise<boolean> {
  if (!isValidUuid(id)) {
    return false;
  }
  const sql = getSqlClient();
  const rows = await sql`
    DELETE FROM scenarios
    WHERE id = ${id}::uuid
    RETURNING id
  `;
  return rows.length > 0;
}
