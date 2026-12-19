/**
 * ============================================================================
 * CloudWise — 24-Hour Elasticity & Scale-Up Delay Model (/lib/elasticity.ts)
 * ============================================================================
 *
 * SCALE-UP DELAY RULE (1-Hour Provisioning Lag):
 *   Cloud auto-scalers cannot spin up warm instances instantaneously when
 *   traffic jumps. We model a 1-hour scale-up delay (`SCALING_PARAMS.scaleUpDelayHours`):
 *     - Hour 0: `provisioned[0] = needed[0]` (system starts warmed up at baseline).
 *     - Hour h > 0:
 *         * If `needed[h] > needed[h - 1]`: demand spiked, so new instances
 *           triggered at hour `h` only arrive next hour -> `provisioned[h] = needed[h - 1]`.
 *         * Otherwise (`needed[h] <= needed[h - 1]`): capacity is already
 *           sufficient or scales down immediately -> `provisioned[h] = needed[h]`.
 *   - Any hour `h` where `provisioned[h] < needed[h]` is recorded as an
 *     SLA breach hour (`breachHours`).
 *
 * FIXED VS. ELASTIC COMPARISON (over the 24-hour window):
 *   - `fixed` = `max(needed)` held constant across all 24 hours (`fixedInstanceHours = fixed * 24`).
 *   - `neededInstanceHours` = `sum(needed)`.
 *   - `overProvisioningWastePct` and `moneySaved` are measured against `neededInstanceHours`
 *     (not `provisioned`), so scale-up delay does not artificially inflate savings;
 *     `provisioned[]`, `elasticInstanceHours`, and `breachHours[]` report delay impact separately:
 *       * `overProvisioningWastePct` = `(fixedInstanceHours - neededInstanceHours) / fixedInstanceHours * 100`
 *       * `moneySaved` = `(fixedInstanceHours - neededInstanceHours) * hourlyPriceInr`
 */

import { SCALING_PARAMS } from "@/config/params";
import { instancesNeeded } from "./cost";

export interface ElasticityResult {
  /** Required instances per hour from max(min, ceil(rps / (capacity * 0.7))). */
  needed: number[];
  /** Actually running instances per hour after applying the 1-hour scale-up delay. */
  provisioned: number[];
  /** Constant peak instance count required under fixed (static) provisioning. */
  fixed: number;
  /** Hour indices (0–23) where provisioned[h] < needed[h] (SLA breach). */
  breachHours: number[];
  /** Total instance-hours billed under fixed provisioning (fixed * 24). */
  fixedInstanceHours: number;
  /** Total instance-hours required across the 24-hour window (sum of needed). */
  neededInstanceHours: number;
  /** Total instance-hours billed under elastic provisioning (sum of provisioned). */
  elasticInstanceHours: number;
  /** Percentage of fixed instance-hours wasted vs. needed instance-hours. */
  overProvisioningWastePct: number;
  /** INR saved over the 24-hour window: (fixedInstanceHours - neededInstanceHours) * price/h. */
  moneySaved: number;
}

/** Rounds a number to 2 decimal places for clean percentage & INR reporting. */
function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Simulates 24 hours of elastic vs. fixed provisioning for a chosen instance
 * capacity (`capacityRps`) and hourly rate (`hourlyPriceInr`).
 */
export function simulateElasticity(
  hourlyRps: number[],
  capacityRps: number,
  hourlyPriceInr: number
): ElasticityResult {
  const needed = hourlyRps.map((rps) => instancesNeeded(rps, capacityRps));

  // Apply the 1-hour scale-up delay rule.
  const provisioned: number[] = [];
  const breachHours: number[] = [];

  for (let h = 0; h < needed.length; h++) {
    const active =
      h === 0
        ? needed[0]
        : needed[h] > needed[h - 1]
        ? needed[h - 1]
        : needed[h];

    provisioned.push(active);

    if (active < needed[h]) {
      breachHours.push(h);
    }
  }

  const fixed =
    needed.length > 0 ? Math.max(...needed) : SCALING_PARAMS.minInstances;
  const fixedInstanceHours = fixed * needed.length;
  const neededInstanceHours = needed.reduce((sum, n) => sum + n, 0);
  const elasticInstanceHours = provisioned.reduce((sum, n) => sum + n, 0);
  const savedInstanceHours = fixedInstanceHours - neededInstanceHours;

  const overProvisioningWastePct =
    fixedInstanceHours > 0
      ? roundTwo((savedInstanceHours / fixedInstanceHours) * 100)
      : 0;
  const moneySaved = roundTwo(savedInstanceHours * hourlyPriceInr);

  return {
    needed,
    provisioned,
    fixed,
    breachHours,
    fixedInstanceHours,
    neededInstanceHours,
    elasticInstanceHours,
    overProvisioningWastePct,
    moneySaved,
  };
}
