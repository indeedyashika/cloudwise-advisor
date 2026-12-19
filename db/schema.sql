-- ============================================================================
-- CloudWise — Neon Postgres Schema (db/schema.sql)
-- ============================================================================
-- Stateless persistence layer for saved workload estimates.
-- Nothing is stored on local disk; all rows live in Neon Postgres via
-- `process.env.DATABASE_URL`.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  workload jsonb NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
