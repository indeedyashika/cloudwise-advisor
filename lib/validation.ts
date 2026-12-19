/**
 * ============================================================================
 * CloudWise — Input Validation & Sanitization (/lib/validation.ts)
 * ============================================================================
 * Pure validation helpers used by the Home page workload form and API routes.
 * Enforces non-negative values and exact 24 hourly traffic readings using
 * constants from `/config/params.ts`.
 */

import {
  INPUT_LIMITS,
  RECOMMENDATION_PARAMS,
  SCALING_PARAMS,
} from "@/config/params";
import type { RecommendationInput } from "./recommend";

/** Raw string-backed form state so users can type freely before validation. */
export interface WorkloadFormDraft {
  users: string;
  hourlyRps: string[];
  storageGB: string;
  dataOutGB: string;
  needsOsControl: boolean;
  dataOnCampus: boolean;
  offTheShelf: boolean;
  sharedByStartups: boolean;
}

/** Inline validation errors keyed by field name (plus per-hour errors). */
export interface WorkloadFormErrors {
  users?: string;
  storageGB?: string;
  dataOutGB?: string;
  hourlyRps?: string;
  hourlyErrors: Record<number, string>;
}

/** Result of validating the 24-hour home-page workload form. */
export interface WorkloadValidationResult {
  isValid: boolean;
  errors: WorkloadFormErrors;
  workload: RecommendationInput | null;
}

/** Result of validating an incoming JSON payload for `POST /api/estimate`. */
export interface EstimatePayloadValidationResult {
  isValid: boolean;
  error?: string;
  workload: RecommendationInput | null;
}

/**
 * Strict pure validator for `POST /api/estimate` JSON requests.
 * Rejects non-objects, negative numbers, non-finite values, or `hourlyRps`
 * arrays whose length is not 24.
 */
export function validateWorkloadJson(
  raw: unknown
): EstimatePayloadValidationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      isValid: false,
      error: "Request body must be a JSON object.",
      workload: null,
    };
  }

  const obj = raw as Record<string, unknown>;

  const numericChecks: Array<{ key: string; label: string; max: number }> = [
    { key: "users", label: "users", max: INPUT_LIMITS.users.max },
    { key: "storageGB", label: "storageGB", max: INPUT_LIMITS.storageGb.max },
    {
      key: "dataOutGB",
      label: "dataOutGB",
      max: INPUT_LIMITS.transferOutGb.max,
    },
  ];

  for (const { key, label, max } of numericChecks) {
    const val = obj[key];
    if (typeof val !== "number" || !Number.isFinite(val)) {
      return {
        isValid: false,
        error: `Field '${label}' must be a finite number.`,
        workload: null,
      };
    }
    if (val < 0) {
      return {
        isValid: false,
        error: `Field '${label}' cannot be negative.`,
        workload: null,
      };
    }
    if (val > max) {
      return {
        isValid: false,
        error: `Field '${label}' cannot exceed ${max.toLocaleString("en-IN")}.`,
        workload: null,
      };
    }
  }

  if (!Array.isArray(obj.hourlyRps)) {
    return {
      isValid: false,
      error: `Field 'hourlyRps' must be an array of ${SCALING_PARAMS.hoursPerDay} non-negative numbers.`,
      workload: null,
    };
  }

  if (obj.hourlyRps.length !== SCALING_PARAMS.hoursPerDay) {
    return {
      isValid: false,
      error: `Field 'hourlyRps' must contain exactly ${SCALING_PARAMS.hoursPerDay} values (received ${obj.hourlyRps.length}).`,
      workload: null,
    };
  }

  const hourlyRps: number[] = [];
  for (let h = 0; h < obj.hourlyRps.length; h++) {
    const val = obj.hourlyRps[h];
    if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
      return {
        isValid: false,
        error: `Field 'hourlyRps[${h}]' must be a non-negative number.`,
        workload: null,
      };
    }
    if (val > INPUT_LIMITS.hourlyRps.max) {
      return {
        isValid: false,
        error: `Field 'hourlyRps[${h}]' cannot exceed ${INPUT_LIMITS.hourlyRps.max.toLocaleString(
          "en-IN"
        )} rps.`,
        workload: null,
      };
    }
    hourlyRps.push(val);
  }

  const users = obj.users as number;
  const offTheShelf =
    obj.offTheShelf === undefined
      ? users <= RECOMMENDATION_PARAMS.fewUsersThreshold
      : Boolean(obj.offTheShelf);
  const sharedByStartups =
    obj.sharedByStartups === undefined ? false : Boolean(obj.sharedByStartups);

  return {
    isValid: true,
    workload: {
      users,
      hourlyRps,
      storageGB: obj.storageGB as number,
      dataOutGB: obj.dataOutGB as number,
      needsOsControl: Boolean(obj.needsOsControl),
      dataOnCampus: Boolean(obj.dataOnCampus),
      offTheShelf,
      sharedByStartups,
    },
  };
}

function parseNonNegativeNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  return num;
}

/**
 * Pure validator for the 24-hour Workload Form:
 * - Rejects negative numbers and blank/non-numeric fields
 * - Requires all 24 hourly traffic inputs (`SCALING_PARAMS.hoursPerDay`)
 */
export function validateWorkloadForm(
  draft: WorkloadFormDraft
): WorkloadValidationResult {
  const errors: WorkloadFormErrors = { hourlyErrors: {} };

  const users = parseNonNegativeNumber(draft.users);
  if (users === null) {
    errors.users = "Enter a valid number of users.";
  } else if (users < 0) {
    errors.users = "Users cannot be negative.";
  } else if (users > INPUT_LIMITS.users.max) {
    errors.users = `Users cannot exceed ${INPUT_LIMITS.users.max.toLocaleString(
      "en-IN"
    )}.`;
  }

  const storageGB = parseNonNegativeNumber(draft.storageGB);
  if (storageGB === null) {
    errors.storageGB = "Enter a valid storage value (GB).";
  } else if (storageGB < 0) {
    errors.storageGB = "Storage GB cannot be negative.";
  } else if (storageGB > INPUT_LIMITS.storageGb.max) {
    errors.storageGB = `Storage GB cannot exceed ${INPUT_LIMITS.storageGb.max.toLocaleString(
      "en-IN"
    )}.`;
  }

  const dataOutGB = parseNonNegativeNumber(draft.dataOutGB);
  if (dataOutGB === null) {
    errors.dataOutGB = "Enter a valid data-out value (GB).";
  } else if (dataOutGB < 0) {
    errors.dataOutGB = "Data-out GB cannot be negative.";
  } else if (dataOutGB > INPUT_LIMITS.transferOutGb.max) {
    errors.dataOutGB = `Data-out GB cannot exceed ${INPUT_LIMITS.transferOutGb.max.toLocaleString(
      "en-IN"
    )}.`;
  }

  const parsedHours: number[] = [];
  if (draft.hourlyRps.length !== SCALING_PARAMS.hoursPerDay) {
    errors.hourlyRps = `Exactly ${SCALING_PARAMS.hoursPerDay} hourly traffic values are required.`;
  } else {
    for (let h = 0; h < SCALING_PARAMS.hoursPerDay; h++) {
      const val = parseNonNegativeNumber(draft.hourlyRps[h] ?? "");
      if (val === null) {
        errors.hourlyErrors[h] = "Required";
      } else if (val < 0) {
        errors.hourlyErrors[h] = "Must be ≥ 0";
      } else if (val > INPUT_LIMITS.hourlyRps.max) {
        errors.hourlyErrors[h] = `Max ${INPUT_LIMITS.hourlyRps.max.toLocaleString(
          "en-IN"
        )}`;
      } else {
        parsedHours.push(val);
      }
    }

    const badHourCount = Object.keys(errors.hourlyErrors).length;
    if (badHourCount > 0) {
      errors.hourlyRps = `${badHourCount} of ${
        SCALING_PARAMS.hoursPerDay
      } hourly traffic inputs are invalid. All 24 values must be between 0 and ${INPUT_LIMITS.hourlyRps.max.toLocaleString(
        "en-IN"
      )}.`;
    }
  }

  const isValid =
    !errors.users &&
    !errors.storageGB &&
    !errors.dataOutGB &&
    !errors.hourlyRps &&
    parsedHours.length === SCALING_PARAMS.hoursPerDay;

  if (!isValid || users === null || storageGB === null || dataOutGB === null) {
    return { isValid: false, errors, workload: null };
  }

  return {
    isValid: true,
    errors,
    workload: {
      users,
      hourlyRps: parsedHours,
      storageGB,
      dataOutGB,
      needsOsControl: draft.needsOsControl,
      dataOnCampus: draft.dataOnCampus,
      offTheShelf: draft.offTheShelf,
      sharedByStartups: draft.sharedByStartups,
    },
  };
}
