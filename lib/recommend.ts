/**
 * ============================================================================
 * CloudWise — Service & Deployment Model Recommender (/lib/recommend.ts)
 * ============================================================================
 * Pure rule-based decision engine returning:
 *   `{ serviceModel, deploymentModel, reasons }`
 *
 * Viva Note:
 *   `RECOMMENDATION_RULES` is exported as a plain serializable data array of
 *   `{ id, condition, effect, explanation }` so the "How we decide" UI page
 *   renders the exact same rules that drive `recommendModels()`.
 */

import { RECOMMENDATION_PARAMS } from "@/config/params";
import type { Workload } from "./cost";

export type RecommendedServiceModel = "IaaS" | "PaaS" | "SaaS";
export type RecommendedDeploymentModel =
  | "Public"
  | "Private"
  | "Hybrid"
  | "Community";

/** Workload plus optional organizational qualifiers for recommendation rules. */
export interface RecommendationInput extends Workload {
  /** True when an off-the-shelf product satisfies functional needs. */
  offTheShelf?: boolean;
  /** True when multiple startups/organizations share the same platform. */
  sharedByStartups?: boolean;
}

/** Single documented decision rule (shared with the "How we decide" page). */
export interface DecisionRule {
  id: string;
  condition: string;
  effect: string;
  explanation: string;
}

/** Result returned by `recommendModels()`. */
export interface RecommendationResult {
  serviceModel: RecommendedServiceModel;
  deploymentModel: RecommendedDeploymentModel;
  reasons: string[];
}

/**
 * Single source of truth for all recommendation rules.
 * Rendered directly on the "How we decide" page and evaluated below.
 */
export const RECOMMENDATION_RULES: readonly DecisionRule[] = [
  {
    id: "os-control-iaas",
    condition: "Workload requires OS-level control (needsOsControl = true)",
    effect: "Service Model → IaaS",
    explanation:
      "Only IaaS gives root/OS access, custom kernels, and low-level networking control.",
  },
  {
    id: "off-the-shelf-saas",
    condition: `Off-the-shelf need with few users (≤ ${RECOMMENDATION_PARAMS.fewUsersThreshold} users) and no OS control`,
    effect: "Service Model → SaaS",
    explanation: `For small teams with standard requirements, per-user SaaS avoids building or operating infrastructure. When not specified, off-the-shelf is assumed for ≤ ${RECOMMENDATION_PARAMS.fewUsersThreshold} users.`,
  },
  {
    id: "low-ops-paas",
    condition:
      "Low-ops / custom standard app without OS control (not off-the-shelf small-team SaaS)",
    effect: "Service Model → PaaS",
    explanation:
      "PaaS removes server patching and scaling boilerplate while supporting custom application code.",
  },
  {
    id: "shared-startups-community",
    condition: "Several startups sharing infrastructure (sharedByStartups = true)",
    effect: "Deployment Model → Community",
    explanation:
      "A community cloud splits infrastructure and compliance costs across peer organizations with shared needs.",
  },
  {
    id: "data-on-campus-private-hybrid",
    condition: "Data must remain on campus (dataOnCampus = true)",
    effect: "Deployment Model → Private (steady) or Hybrid (bursty)",
    explanation:
      "Sensitive on-campus data requires local private hosting; if traffic is also bursty, hybrid bursts stateless compute to public cloud.",
  },
  {
    id: "bursty-public",
    condition: `Bursty traffic (peak/avg > ${RECOMMENDATION_PARAMS.burstyPeakToAvgRatio}) and data not required on campus`,
    effect: "Deployment Model → Public",
    explanation:
      "Public cloud elasticity absorbs steep traffic spikes without paying for idle peak hardware.",
  },
] as const;

/** Computes peak, average, and peak-to-average ratio from `hourlyRps`. */
export function computeBurstMetrics(hourlyRps: number[]) {
  if (hourlyRps.length === 0) {
    return { peakRps: 0, avgRps: 0, peakToAvgRatio: 1 };
  }
  const peakRps = Math.max(...hourlyRps);
  const avgRps =
    hourlyRps.reduce((sum, rps) => sum + rps, 0) / hourlyRps.length;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;
  return { peakRps, avgRps, peakToAvgRatio };
}

/** Chooses the service model (`IaaS | PaaS | SaaS`) and builds input-specific reasons. */
function pickServiceModel(
  input: RecommendationInput,
  reasons: string[]
): RecommendedServiceModel {
  if (input.needsOsControl) {
    reasons.push(
      "OS-level control is required (needsOsControl = true), so IaaS is selected."
    );
    return "IaaS";
  }

  if (
    input.offTheShelf &&
    input.users <= RECOMMENDATION_PARAMS.fewUsersThreshold
  ) {
    reasons.push(
      `Off-the-shelf need with ${input.users} users (≤ ${RECOMMENDATION_PARAMS.fewUsersThreshold}) and no OS control, so SaaS is selected.`
    );
    return "SaaS";
  }

  reasons.push(
    `No OS control is needed for ${input.users} users, so PaaS minimizes operations overhead for a standard app.`
  );
  return "PaaS";
}

/** Chooses the deployment model (`Public | Private | Hybrid | Community`). */
function pickDeploymentModel(
  input: RecommendationInput,
  reasons: string[]
): RecommendedDeploymentModel {
  const { peakRps, avgRps, peakToAvgRatio } = computeBurstMetrics(
    input.hourlyRps
  );
  const isBursty =
    peakToAvgRatio > RECOMMENDATION_PARAMS.burstyPeakToAvgRatio;
  const ratioLabel = peakToAvgRatio.toFixed(2);

  if (input.sharedByStartups) {
    reasons.push(
      "Several startups are sharing the platform (sharedByStartups = true), so a Community cloud deployment fits best."
    );
    return "Community";
  }

  if (input.dataOnCampus) {
    if (isBursty) {
      reasons.push(
        `Data must stay on campus (dataOnCampus = true) while traffic is bursty (peak ${peakRps} / avg ${avgRps.toFixed(
          1
        )} = ${ratioLabel}x > ${RECOMMENDATION_PARAMS.burstyPeakToAvgRatio}x), so Hybrid (private/hybrid) keeps data local and bursts compute.`
      );
      return "Hybrid";
    }
    reasons.push(
      `Data must stay on campus (dataOnCampus = true) with steady traffic (peak/avg = ${ratioLabel}x), so Private (private/hybrid) is recommended.`
    );
    return "Private";
  }

  if (isBursty) {
    reasons.push(
      `Bursty traffic (peak ${peakRps} / avg ${avgRps.toFixed(
        1
      )} = ${ratioLabel}x > ${RECOMMENDATION_PARAMS.burstyPeakToAvgRatio}x) and data is not restricted to campus, so Public cloud provides elasticity.`
    );
    return "Public";
  }

  reasons.push(
    `Data is not restricted to campus and traffic is steady (peak/avg = ${ratioLabel}x ≤ ${RECOMMENDATION_PARAMS.burstyPeakToAvgRatio}x), so Public cloud avoids upfront hardware CapEx.`
  );
  return "Public";
}

/**
 * Pure recommendation entry point: returns `{ serviceModel, deploymentModel, reasons }`.
 */
export function recommendModels(
  input: RecommendationInput
): RecommendationResult {
  const reasons: string[] = [];
  const serviceModel = pickServiceModel(input, reasons);
  const deploymentModel = pickDeploymentModel(input, reasons);

  return {
    serviceModel,
    deploymentModel,
    reasons,
  };
}
