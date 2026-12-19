"use client";

/**
 * ============================================================================
 * CloudWise — Home Dashboard Container (/components/CloudWiseDashboard.tsx)
 * ============================================================================
 * Orchestrates:
 *   1. 24-hour WorkloadForm + inline validation
 *   2. `POST /api/estimate` -> displays recommendation, cost table, elasticity, break-even
 *   3. `POST /api/scenarios` -> saves scenario to Neon Postgres & links to `/scenario/[id]`
 */

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui";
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
import AppHeader from "./AppHeader";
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

  function handleHeaderSaveClick() {
    if (analysis) {
      const saveEl = document.getElementById("save-scenario");
      if (saveEl) {
        saveEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      void handleSaveScenario();
    } else {
      void handleSubmit();
    }
  }

  return (
    <div className="pb-10">
      <AppHeader
        title="CloudWise Advisor"
        subtitle="Configure your 24-hour workload to compare IaaS, PaaS, SaaS, On-Premises & Mixed plans."
        onSaveClick={handleHeaderSaveClick}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-5 pt-6 sm:px-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Workload Form Card */}
          <div className="lg:col-span-5">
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
          </div>

          {/* Right Column: Results, Save Bar & Charts */}
          <div className="space-y-6 lg:col-span-7">
            {apiError && (
              <div className="rounded-card bg-danger-tint px-6 py-4 text-sm font-semibold text-danger">
                {apiError}
              </div>
            )}

            {analysis ? (
              <div className="space-y-6">
                {/* Save Scenario Bar (Neon Postgres) */}
                <Card id="save-scenario" className="p-5 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-1 flex-wrap items-center gap-3">
                      <label
                        htmlFor="scenario-name"
                        className="text-xs font-bold uppercase tracking-wider text-muted"
                      >
                        Scenario
                      </label>
                      <input
                        id="scenario-name"
                        type="text"
                        maxLength={INPUT_LIMITS.scenarioNameMaxLength}
                        value={scenarioName}
                        onChange={(e) => setScenarioName(e.target.value)}
                        placeholder="e.g. College ERP Peak Semester"
                        className="min-w-[180px] flex-1 rounded-full border border-line bg-canvas px-4 py-2 text-sm font-medium text-ink focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-peach"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveScenario}
                      disabled={isSaving}
                      className="rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-surface transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSaving ? "Saving..." : "Save Scenario"}
                    </button>
                  </div>

                  {saveError && (
                    <p className="mt-2.5 inline-block rounded-full bg-danger-tint px-3 py-0.5 text-xs font-bold text-danger">
                      {saveError}
                    </p>
                  )}

                  {savedId && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-inner bg-peach px-4 py-2.5 text-xs font-medium text-ink">
                      <span>
                        Saved! Link:{" "}
                        <Link
                          href={`/scenario/${savedId}`}
                          className="font-bold text-accent underline"
                        >
                          /scenario/{savedId}
                        </Link>
                      </span>
                      <Link
                        href="/scenarios"
                        className="font-bold text-accent hover:underline"
                      >
                        View all →
                      </Link>
                    </div>
                  )}
                </Card>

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
              <section className="rounded-card border border-dashed border-line bg-surface/80 p-10 text-center">
                <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
                  Ready to Analyze
                </span>
                <p className="mt-3 text-sm font-bold text-ink">
                  Pick a template (College ERP or Food delivery) or drag the
                  24-hour bars on the left, then click Analyze Workload.
                </p>
                <p className="mt-1.5 text-xs text-muted">
                  Submits to{" "}
                  <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
                    POST /api/estimate
                  </code>{" "}
                  to show service-model recommendation, 6-plan cost table,
                  elasticity, and 48-month break-even.
                </p>
              </section>
            )}
          </div>
        </div>

        <RateCardReference />
      </main>
    </div>
  );
}
