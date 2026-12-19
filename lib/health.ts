/**
 * ============================================================================
 * CloudWise — Health Payload Helper (/lib/health.ts)
 * ============================================================================
 * Pure function that builds the `/api/health` (and `/health`) JSON payload
 * using constants from `/config/params.ts`.
 */

import { APP_META } from "@/config/params";

export interface HealthPayload {
  roll_no: string;
  problem: number;
  commit: string;
}

/** Extracts the first 7 characters of the commit SHA, or `"local"` if unset. */
export function getShortCommitSha(sha: string | undefined): string {
  const trimmed = sha?.trim();
  if (!trimmed) {
    return APP_META.localCommitFallback;
  }
  return trimmed.slice(0, APP_META.commitShaLength);
}

/** Builds the standardized health-check response payload. */
export function buildHealthPayload(
  commitSha: string | undefined
): HealthPayload {
  return {
    roll_no: APP_META.rollNo,
    problem: APP_META.problem,
    commit: getShortCommitSha(commitSha),
  };
}
