"use client";

/**
 * ============================================================================
 * CloudWise — Home Dashboard Container (/components/CloudWiseDashboard.tsx)
 * ============================================================================
 * Orchestrates the 24-hour WorkloadForm, inline validation, and submit-driven
 * results:
 *   1. Recommendation with input-specific reasons (`lib/recommend.ts`)
 *   2. 30-day Cost Comparison Table (`lib/cost.ts`)
 *   3. Recharts Elasticity & SLA Breach Chart (`lib/elasticity.ts`)
 */

import { useState } from "react";
import { WORKLOAD_TEMPLATES } from "@/config/params";
import { calculateAllModelCosts, type AllModelsCost } from "@/lib/cost";
import {
  recommendModels,
  type RecommendationInput,
  type RecommendationResult,
} from "@/lib/recommend";
import {
  validateWorkloadForm,
  type WorkloadFormDraft,
  type WorkloadFormErrors,
} from "@/lib/validation";
import CostComparisonTable from "./CostComparisonTable";
import ElasticityChart from "./ElasticityChart";
import RateCardReference from "./RateCardReference";
import RecommendationBanner from "./RecommendationBanner";
import WorkloadForm from "./WorkloadForm";

const INITIAL_DRAFT: WorkloadFormDraft = {
  users: String(WORKLOAD_TEMPLATES.collegeErp.users),
  hourlyRps: WORKLOAD_TEMPLATES.collegeErp.hourlyRps.map(String),
  storageGB: String(WORKLOAD_TEMPLATES.collegeErp.storageGB),
  dataOutGB: String(WORKLOAD_TEMPLATES.collegeErp.dataOutGB),
  needsOsControl: WORKLOAD_TEMPLATES.collegeErp.needsOsControl,
  dataOnCampus: WORKLOAD_TEMPLATES.collegeErp.dataOnCampus,
  offTheShelf: WORKLOAD_TEMPLATES.collegeErp.offTheShelf,
  sharedByStartups: WORKLOAD_TEMPLATES.collegeErp.sharedByStartups,
};

const EMPTY_ERRORS: WorkloadFormErrors = { hourlyErrors: {} };

interface AnalysisOutput {
  workload: RecommendationInput;
  recommendation: RecommendationResult;
  costs: AllModelsCost;
}

export default function CloudWiseDashboard() {
  const [draft, setDraft] = useState<WorkloadFormDraft>(INITIAL_DRAFT);
  const [errors, setErrors] = useState<WorkloadFormErrors>(EMPTY_ERRORS);
  const [analysis, setAnalysis] = useState<AnalysisOutput | null>(null);

  function handleSubmit() {
    const validation = validateWorkloadForm(draft);
    setErrors(validation.errors);

    if (!validation.isValid || !validation.workload) {
      return;
    }

    const workload = validation.workload;
    const recommendation = recommendModels(workload);
    const costs = calculateAllModelCosts(workload);

    setAnalysis({ workload, recommendation, costs });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              CloudWise
            </h1>
            <p className="text-xs text-slate-500">
              Cloud Service-Model &amp; Cost Advisor · IaaS · PaaS · SaaS ·
              On-Premises
            </p>
          </div>
          <a
            href="/health"
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
          >
            /health
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <WorkloadForm
          draft={draft}
          errors={errors}
          onChange={(next) => {
            setDraft(next);
            if (
              errors.users ||
              errors.storageGB ||
              errors.dataOutGB ||
              errors.hourlyRps
            ) {
              setErrors(EMPTY_ERRORS);
            }
          }}
          onSubmit={handleSubmit}
        />

        {analysis ? (
          <div className="space-y-6">
            <RecommendationBanner recommendation={analysis.recommendation} />
            <CostComparisonTable costs={analysis.costs} />
            <ElasticityChart
              hourlyRps={analysis.workload.hourlyRps}
              defaultTier={analysis.costs.onDemandIaaS.vmSize}
            />
          </div>
        ) : (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              Choose a template (<strong>College ERP</strong> or{" "}
              <strong>Food delivery</strong>) or customize the 24 hourly RPS
              inputs above, then click <strong>Analyze Workload</strong>.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              CloudWise will display the recommended service &amp; deployment
              model, 30-day cost comparison, and 24-hour elasticity chart.
            </p>
          </section>
        )}

        <RateCardReference />
      </main>
    </div>
  );
}
