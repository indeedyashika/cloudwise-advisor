/**
 * ============================================================================
 * CloudWise — Shared Domain Types (/lib/types.ts)
 * ============================================================================
 * Pure TypeScript interfaces shared across `/lib`, `/app/api`, and `/components`.
 * Keeping types in one file prevents circular imports and makes data flow easy
 * to trace during a viva.
 */

import type { VmSize } from "@/config/params";

export type ServiceModelId =
  | "iaas-ondemand"
  | "iaas-reserved"
  | "paas"
  | "saas"
  | "on-prem";

/** User-supplied workload specification. */
export interface WorkloadInput {
  scenarioName: string;
  /** Steady off-peak requests per second. */
  baseRps: number;
  /** Peak requests per second during busy hours (must be >= baseRps). */
  peakRps: number;
  /** Number of peak hours per 24-hour day (0–24). */
  peakHoursPerDay: number;
  /** Monthly active users (used for SaaS per-user pricing). */
  users: number;
  /** Persistent storage footprint in GB. */
  storageGb: number;
  /** Monthly outbound data transfer (egress) in GB. */
  transferOutGb: number;
  /** Selected VM tier for IaaS On-Demand & Reserved comparisons. */
  vmSize: VmSize;
}

/** Single hour in a 24-hour capacity & scaling simulation. */
export interface HourlySimulationPoint {
  hour: number;
  demandRps: number;
  requiredInstances: number;
  activeInstances: number;
  effectiveCapacityRps: number;
  /** True when active capacity is below demand (e.g. during 1-hour scale-up lag). */
  isUnderProvisioned: boolean;
}

/** Itemized monthly cost breakdown in INR. */
export interface CostBreakdown {
  computeInr: number;
  storageInr: number;
  transferOutInr: number;
  monthlyTotalInr: number;
  annualTotalInr: number;
  threeYearTcoInr: number;
}

/** Complete evaluation of one cloud/hosting service model. */
export interface ModelEvaluation {
  id: ServiceModelId;
  name: string;
  tagline: string;
  /** Effective RPS per instance (null for SaaS, which is user-licensed). */
  instanceCapacityRps: number | null;
  minActiveInstances: number;
  peakActiveInstances: number;
  /** Average active instances across the 24-hour profile. */
  avgActiveInstances: number;
  /** Average demand divided by average provisioned capacity (0 to 1+). */
  averageUtilisation: number;
  /** Count of hours/day where demand exceeded active capacity due to scale lag. */
  underProvisionedHoursPerDay: number;
  costs: CostBreakdown;
  hourlyProfile: HourlySimulationPoint[];
  pros: string[];
  cons: string[];
}

/** Full recommendation report returned by the advisor engine. */
export interface AdvisorReport {
  input: WorkloadInput;
  /** All 5 models sorted from lowest monthly total cost to highest. */
  rankedModels: ModelEvaluation[];
  recommended: ModelEvaluation;
  runnerUp: ModelEvaluation;
  monthlySavingsVsRunnerUpInr: number;
  monthlySavingsVsHighestInr: number;
  summaryReason: string;
  scalingAdvisory: string;
}

/** Database row shape for saved scenarios in Neon Postgres. */
export interface SavedScenario {
  id: number;
  scenarioName: string;
  input: WorkloadInput;
  recommendedModel: ServiceModelId;
  recommendedMonthlyInr: number;
  createdAt: string;
}
