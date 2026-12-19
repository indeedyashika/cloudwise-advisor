/**
 * ============================================================================
 * CloudWise — Input Validation & Sanitization (/lib/validation.ts)
 * ============================================================================
 * Pure validation helper used by both API routes and UI forms so invalid or
 * out-of-range payloads are rejected consistently using `INPUT_LIMITS`.
 */

import {
  DEFAULT_WORKLOAD,
  INPUT_LIMITS,
  RATE_CARD,
  type VmSize,
} from "@/config/params";
import type { WorkloadInput } from "./types";

function clampNumber(value: unknown, fallback: number, min: number, max: number) {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, num));
}

function isValidVmSize(value: unknown): value is VmSize {
  return typeof value === "string" && value in RATE_CARD.vm;
}

/**
 * Converts untrusted JSON into a safe, bounded `WorkloadInput`.
 * Guarantees `peakRps >= baseRps`.
 */
export function sanitizeWorkloadInput(raw: unknown): WorkloadInput {
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const rawName =
    typeof obj.scenarioName === "string" && obj.scenarioName.trim().length > 0
      ? obj.scenarioName.trim()
      : DEFAULT_WORKLOAD.scenarioName;

  const baseRps = Math.round(
    clampNumber(
      obj.baseRps,
      DEFAULT_WORKLOAD.baseRps,
      INPUT_LIMITS.baseRps.min,
      INPUT_LIMITS.baseRps.max
    )
  );

  const rawPeakRps = Math.round(
    clampNumber(
      obj.peakRps,
      DEFAULT_WORKLOAD.peakRps,
      INPUT_LIMITS.peakRps.min,
      INPUT_LIMITS.peakRps.max
    )
  );

  return {
    scenarioName: rawName.slice(0, INPUT_LIMITS.scenarioNameMaxLength),
    baseRps,
    peakRps: Math.max(baseRps, rawPeakRps),
    peakHoursPerDay: Math.round(
      clampNumber(
        obj.peakHoursPerDay,
        DEFAULT_WORKLOAD.peakHoursPerDay,
        INPUT_LIMITS.peakHoursPerDay.min,
        INPUT_LIMITS.peakHoursPerDay.max
      )
    ),
    users: Math.round(
      clampNumber(
        obj.users,
        DEFAULT_WORKLOAD.users,
        INPUT_LIMITS.users.min,
        INPUT_LIMITS.users.max
      )
    ),
    storageGb: Math.round(
      clampNumber(
        obj.storageGb,
        DEFAULT_WORKLOAD.storageGb,
        INPUT_LIMITS.storageGb.min,
        INPUT_LIMITS.storageGb.max
      )
    ),
    transferOutGb: Math.round(
      clampNumber(
        obj.transferOutGb,
        DEFAULT_WORKLOAD.transferOutGb,
        INPUT_LIMITS.transferOutGb.min,
        INPUT_LIMITS.transferOutGb.max
      )
    ),
    vmSize: isValidVmSize(obj.vmSize) ? obj.vmSize : DEFAULT_WORKLOAD.vmSize,
  };
}
