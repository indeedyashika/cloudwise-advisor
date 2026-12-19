"use client";

/**
 * ============================================================================
 * CloudWise — Home Dashboard Container (/components/CloudWiseDashboard.tsx)
 * ============================================================================
 * Orchestrates:
 *   1. 24-hour WorkloadForm + inline validation
 *   2. `POST /api/estimate` -> displays recommendation, cost table, elasticity
 *   3. `POST /api/scenarios` -> saves scenario to Neon Postgres & links to `/scenario/[id]`
 */

import Link from "next/link";
import { useState } from "react";
import { INPUT_LIMITS, WORKLOAD_TEMPLATES } from "@/config/params";
import type { BreakEvenResult } from "@/lib/breakeven";
import type { AllModelsCost } from "@/lib/cost";
import type { ElasticityResult } from "@/lib/elasticity";
import type { MixedIaaSResult } from "@/lib/mixed";
import type {
  RecommendationInput,
  RecommendationResult,
} from "@/lib/recommend";
import {
  validateWorkloadForm,
  type WorkloadFormDraft,
  type WorkloadFormErrors,
} from "@/lib/validation";
import BreakEvenChart from "./BreakEvenChart";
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
  breakEven: BreakEvenResult;
  mixedIaaS: MixedIaaSResult;
}

export default function CloudWiseDashboard() {
  const [draft, setDraft] = useState<WorkloadFormDraft>(INITIAL_DRAFT);
  const [errors, setErrors] = useState<WorkloadFormErrors>(EMPTY_ERRORS);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisOutput | null>(null);

  // Save-to-Neon state
  const [scenarioName, setScenarioName] = useState("College ERP Estimate");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  async function handleSubmit() {
    setApiError(null);
    setSaveError(null);
    setSavedId(null);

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
        setApiError(
          data.error ?? "Estimation failed. Please check your inputs."
        );
        return;
      }

      setAnalysis({
        workload: validation.workload,
        recommendation: data.recommendation,
        costs: data.costs,
        elasticity: data.elasticity,
        breakEven: data.breakEven,
        mixedIaaS: data.mixedIaaS,
      });
    } catch {
      setApiError("Network error while contacting /api/estimate.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSaveScenario() {
    if (!analysis) return;
    setSaveError(null);
    setSavedId(null);

    const trimmedName = scenarioName.trim();
    if (!trimmedName) {
      setSaveError("Please enter a scenario name before saving.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          workload: analysis.workload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error ?? "Could not save scenario.");
        return;
      }
      setSavedId(data.scenario.id);
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setIsSaving(false);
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
          <nav className="flex flex-wrap items-center gap-2">
            <Link
              href="/scenarios"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Saved Scenarios
            </Link>
            <Link
              href="/compare"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Compare
            </Link>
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
            {/* Save Scenario Bar (Neon Postgres) */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <label
                    htmlFor="scenario-name"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Scenario Name:
                  </label>
                  <input
                    id="scenario-name"
                    type="text"
                    maxLength={INPUT_LIMITS.scenarioNameMaxLength}
                    value={scenarioName}
                    onChange={(e) => setScenarioName(e.target.value)}
                    placeholder="e.g. College ERP Peak Semester"
                    className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveScenario}
                  disabled={isSaving}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {isSaving ? "Saving..." : "Save Scenario"}
                </button>
              </div>

              {saveError && (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {saveError}
                </p>
              )}

              {savedId && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
                  <span>
                    Saved to Neon Postgres! Shareable link:{" "}
                    <Link
                      href={`/scenario/${savedId}`}
                      className="font-semibold underline hover:text-emerald-950"
                    >
                      /scenario/{savedId}
                    </Link>
                  </span>
                  <Link
                    href="/scenarios"
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    View all saved →
                  </Link>
                </div>
              )}
            </section>

            <RecommendationBanner recommendation={analysis.recommendation} />
            <CostComparisonTable
              costs={analysis.costs}
              mixedIaaS={analysis.mixedIaaS}
            />
            <ElasticityChart
              hourlyRps={analysis.workload.hourlyRps}
              defaultTier={analysis.costs.onDemandIaaS.vmSize}
              initialElasticity={analysis.elasticity}
            />
            <BreakEvenChart breakEven={analysis.breakEven} />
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
              and lets you save scenarios to Neon Postgres.
            </p>
          </section>
        )}

        <RateCardReference />
      </main>
    </div>
  );
}
