/**
 * ============================================================================
 * CloudWise — Capacity Sizing & Scaling Simulation (/lib/sizing.ts)
 * ============================================================================
 * Pure functions implementing:
 *   1. Core sizing formula: Instances = max(min, ceil(rps / (capacity × 0.7)))
 *   2. 24-hour representative traffic profile generation
 *   3. Reactive auto-scaling simulation with 1-hour scale-up delay and optional
 *      step-size limits (e.g., PaaS scaling one instance at a time)
 *
 * Viva Note:
 *   Every function here is deterministic and side-effect free: identical inputs
 *   always return identical outputs, making unit testing straightforward.
 */

import { SCALING_PARAMS } from "@/config/params";
import type { HourlySimulationPoint } from "./types";

/**
 * Core CloudWise instance-sizing formula.
 * Reserves (1 - targetUtilisation) = 30% headroom so servers never run at 100%.
 */
export function calculateInstancesNeeded(
  rps: number,
  capacityRps: number
): number {
  if (rps <= 0) {
    return SCALING_PARAMS.minInstances;
  }
  const effectiveCapacityPerInstance =
    capacityRps * SCALING_PARAMS.targetUtilisation;
  const rawInstances = Math.ceil(rps / effectiveCapacityPerInstance);
  return Math.max(SCALING_PARAMS.minInstances, rawInstances);
}

/**
 * Builds a 24-hour RPS demand array with a contiguous peak window starting at
 * `SCALING_PARAMS.peakStartHour` (09:00 by default).
 */
export function generateHourlyRpsProfile(
  baseRps: number,
  peakRps: number,
  peakHoursPerDay: number
): number[] {
  const { hoursPerDay, peakStartHour } = SCALING_PARAMS;
  const clampedPeakHours = Math.max(0, Math.min(hoursPerDay, peakHoursPerDay));
  const profile: number[] = [];

  for (let hour = 0; hour < hoursPerDay; hour++) {
    // Distance from peak start hour, wrapped around 24 hours.
    const offsetFromStart = (hour - peakStartHour + hoursPerDay) % hoursPerDay;
    const isPeakHour = offsetFromStart < clampedPeakHours;
    profile.push(isPeakHour ? peakRps : baseRps);
  }

  return profile;
}

/**
 * Simulates reactive auto-scaling over 24 hours.
 *
 * - Scale-up delay (`SCALING_PARAMS.scaleUpDelayHours`, 1 hour):
 *   New capacity requested at hour `h` only becomes active at `h + delay`.
 * - Step-size limit (`maxStepUpPerHour`):
 *   If set (e.g., `1` for PaaS), active instances increase by at most 1 per hour.
 *   If `null` (IaaS On-Demand), all requested instances come online together
 *   once the 1-hour provisioning delay elapses.
 */
export function simulateElasticScaling(
  hourlyRps: number[],
  capacityRps: number,
  maxStepUpPerHour: number | null
): HourlySimulationPoint[] {
  const delay = SCALING_PARAMS.scaleUpDelayHours;
  const requiredByHour = hourlyRps.map((rps) =>
    calculateInstancesNeeded(rps, capacityRps)
  );

  // Start the day already warmed up at hour-0 baseline capacity.
  let active = requiredByHour[0] ?? SCALING_PARAMS.minInstances;
  const points: HourlySimulationPoint[] = [];

  for (let hour = 0; hour < hourlyRps.length; hour++) {
    const demandRps = hourlyRps[hour];
    const required = requiredByHour[hour];

    // Demand observed `delay` hours ago determines scale-ups ready right now.
    const delayedRequired =
      hour >= delay ? requiredByHour[hour - delay] : requiredByHour[0];

    if (delayedRequired > active) {
      const gap = delayedRequired - active;
      const delta =
        maxStepUpPerHour === null ? gap : Math.min(gap, maxStepUpPerHour);
      active += delta;
    } else if (required < active) {
      // Scale down when current demand drops below active capacity.
      const drop = active - required;
      const delta =
        maxStepUpPerHour === null ? drop : Math.min(drop, maxStepUpPerHour);
      active = Math.max(SCALING_PARAMS.minInstances, active - delta);
    }

    const effectiveCapacityRps =
      active * capacityRps * SCALING_PARAMS.targetUtilisation;

    points.push({
      hour,
      demandRps,
      requiredInstances: required,
      activeInstances: active,
      effectiveCapacityRps,
      isUnderProvisioned: active < required,
    });
  }

  return points;
}

/**
 * Simulates flat, peak-provisioned capacity (used by Reserved IaaS & On-Prem).
 * Capacity stays constant all 24 hours, so there is never a scale-up lag.
 */
export function simulateStaticCapacity(
  hourlyRps: number[],
  capacityRps: number
): HourlySimulationPoint[] {
  const peakRps = Math.max(...hourlyRps, 0);
  const provisioned = calculateInstancesNeeded(peakRps, capacityRps);
  const effectiveCapacityRps =
    provisioned * capacityRps * SCALING_PARAMS.targetUtilisation;

  return hourlyRps.map((demandRps, hour) => ({
    hour,
    demandRps,
    requiredInstances: calculateInstancesNeeded(demandRps, capacityRps),
    activeInstances: provisioned,
    effectiveCapacityRps,
    isUnderProvisioned: false,
  }));
}

/**
 * Computes summary metrics (min, peak, average instances, utilisation, and
 * under-provisioned hours) from a 24-hour simulation profile.
 */
export function summarizeSimulation(
  points: HourlySimulationPoint[],
  capacityRps: number
) {
  const activeCounts = points.map((p) => p.activeInstances);
  const totalActiveInstanceHours = activeCounts.reduce((sum, n) => sum + n, 0);
  const totalDemandRps = points.reduce((sum, p) => sum + p.demandRps, 0);
  const totalRawCapacityRps = totalActiveInstanceHours * capacityRps;

  return {
    totalActiveInstanceHours,
    minActiveInstances: Math.min(...activeCounts),
    peakActiveInstances: Math.max(...activeCounts),
    avgActiveInstances: totalActiveInstanceHours / points.length,
    averageUtilisation:
      totalRawCapacityRps > 0 ? totalDemandRps / totalRawCapacityRps : 0,
    underProvisionedHoursPerDay: points.filter((p) => p.isUnderProvisioned)
      .length,
  };
}
