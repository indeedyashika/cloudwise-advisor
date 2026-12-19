-- ============================================================================
-- CloudWise — Neon Postgres Schema (db/schema.sql)
-- ============================================================================
-- Stores saved workload scenarios and their top recommended model.
-- Executed automatically by `/lib/db.ts` on first request, or manually in
-- the Neon SQL Editor.

CREATE TABLE IF NOT EXISTS scenarios (
  id SERIAL PRIMARY KEY,
  scenario_name VARCHAR(80) NOT NULL,
  input_json JSONB NOT NULL,
  recommended_model VARCHAR(32) NOT NULL,
  recommended_monthly_inr DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
