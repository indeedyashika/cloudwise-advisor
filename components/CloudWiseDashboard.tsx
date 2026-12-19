"use client";

/**
 * ============================================================================
 * CloudWise — Home Dashboard Container (/components/CloudWiseDashboard.tsx)
 * ============================================================================
 * Orchestrates the 24-hour WorkloadForm, inline validation, and `POST /api/estimate`
 * submission to display:
 *   1. Recommendation with input-specific reasons (`recommendation`)
 *   2. 30-day Cost Comparison Table (`costs`)
 *   3. Recharts Elasticity & SLA Breach Chart (`elasticity`)
 */

import Link from "next/link";
import { useState } from "react";
import { WORKLOAD_TEMPLATES } from "@/config/params";
import type { AllModelsCost } from "@/lib/cost";
import type { ElasticityResult } from "@/lib/elasticity";
import type {
  RecommendationInput,
  RecommendationResult,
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
  elasticity: ElasticityResult;
}

export default function CloudWiseDashboard() {
  const [draft, setDraft] = useState<WorkloadFormDraft>(INITIAL_DRAFT);
  const [errors, setErrors] = useState<WorkloadFormErrors>(EMPTY_ERRORS);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisOutput | null>(null);

  async function handleSubmit() {
    setApiError(null);
    const validation = validateWorkloadForm(draft);
    setErrors(validation.errors);

    if (!validation.isValid || !validation.workload) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.workload),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(data.error ?? "Estimation failed. Please check your inputs.");
        return;
      }

      setAnalysis({
        workload: validation.workload,
        recommendation: data.recommendation,
        costs: data.costs,
        elasticity: data.elasticity,
      });
    } catch {
      setApiError("Network error while contacting /api/estimate.");
    } finally {
      setIsSubmitting(false);
    }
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
          <nav className="flex items-center gap-2">
            <Link
              href="/how-we-decide"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              How we decide
            </Link>
            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
            >
              /health
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <WorkloadForm
          draft={draft}
          errors={errors}
          isSubmitting={isSubmitting}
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

        {apiError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {apiError}
          </div>
        )}

        {analysis ? (
          <div className="space-y-6">
            <RecommendationBanner recommendation={analysis.recommendation} />
            <CostComparisonTable costs={analysis.costs} />
            <ElasticityChart
              hourlyRps={analysis.workload.hourlyRps}
              defaultTier={analysis.costs.onDemandIaaS.vmSize}
              initialElasticity={analysis.elasticity}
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
              Submits to{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5">
                POST /api/estimate
              </code>{" "}
              and displays the recommendation, 30-day cost comparison, and
              24-hour elasticity chart.
            </p>
          </section>
        )}

        <RateCardReference />
      </main>
    </div>
  );
}
