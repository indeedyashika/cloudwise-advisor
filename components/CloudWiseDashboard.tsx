"use client";

/**
 * ============================================================================
 * CloudWise — Home Dashboard Container (/components/CloudWiseDashboard.tsx)
 * ============================================================================
 * Balanced bento-grid layout:
 *   - Top row (12-col split): WorkloadForm (left, 5 cols) paired with Save Bar,
 *     3 KPI StatPills, and Recommendation Insights card (right, 7 cols) so both
 *     columns finish at balanced height with zero empty vertical space.
 *   - Full-width analytics rows below:
 *       1. Cost Comparison Card (Recharts bar chart + 6-row progress-bar table)
 *       2. Elasticity Card (8 cols) + Circular Waste Gauge Card (4 cols)
 *       3. 48-Month Break-Even Line Chart
 *       4. Live Rate Card & Formula Reference
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, StatPill } from "@/components/ui";
import { INPUT_LIMITS, RATE_CARD, WORKLOAD_TEMPLATES } from "@/config/params";
import type { BreakEvenResult } from "@/lib/breakeven";
import type { AllModelsCost } from "@/lib/cost";
import type { ElasticityResult } from "@/lib/elasticity";
import { formatInr } from "@/lib/format";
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
import ResultsSkeleton from "./ResultsSkeleton";
import WasteGaugeCard from "./WasteGaugeCard";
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

function findCheapestOption(costs: AllModelsCost, mixedIaaS: MixedIaaSResult) {
  const candidates = [
    {
      label: `On-Demand (${RATE_CARD.vm[costs.onDemandIaaS.vmSize].label})`,
      total: costs.onDemandIaaS.total,
    },
    {
      label: `Reserved (${RATE_CARD.vm[costs.reservedIaaS.vmSize].label})`,
      total: costs.reservedIaaS.total,
    },
    { label: "PaaS", total: costs.paas.total },
    { label: "SaaS", total: costs.saas.total },
    { label: "On-Premises", total: costs.onPrem.total },
    {
      label: `Mixed IaaS (${mixedIaaS.reservedCount} Res)`,
      total: mixedIaaS.total,
    },
  ];
  return candidates.reduce((best, curr) =>
    curr.total < best.total ? curr : best
  );
}

export default function CloudWiseDashboard() {
  const router = useRouter();
  const [draft, setDraft] = useState<WorkloadFormDraft>(INITIAL_DRAFT);
  const [errors, setErrors] = useState<WorkloadFormErrors>(EMPTY_ERRORS);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisOutput | null>(null);
  const [activeElasticity, setActiveElasticity] =
    useState<ElasticityResult | null>(null);

  // Save-to-Neon state
  const [scenarioName, setScenarioName] = useState("College ERP Estimate");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  async function runEstimate(): Promise<AnalysisOutput | null> {
    setApiError(null);
    setSaveError(null);
    setSavedId(null);

    const validation = validateWorkloadForm(draft);
    setErrors(validation.errors);

    if (!validation.isValid || !validation.workload) {
      return null;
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
        return null;
      }

      const nextAnalysis: AnalysisOutput = {
        workload: validation.workload,
        recommendation: data.recommendation,
        costs: data.costs,
        elasticity: data.elasticity,
        breakEven: data.breakEven,
        mixedIaaS: data.mixedIaaS,
      };
      setAnalysis(nextAnalysis);
      setActiveElasticity(data.elasticity);
      return nextAnalysis;
    } catch {
      setApiError("Network error while contacting /api/estimate.");
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit() {
    await runEstimate();
  }

  async function handleSaveScenario(targetAnalysis?: AnalysisOutput | null) {
    const active = targetAnalysis ?? analysis;
    if (!active) return;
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
          workload: active.workload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error ?? "Could not save scenario.");
        return;
      }
      setSavedId(data.scenario.id);
      router.refresh();
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleHeaderSaveClick() {
    const current = analysis ?? (await runEstimate());
    if (!current) return;
    await handleSaveScenario(current);
    const saveEl = document.getElementById("save-scenario");
    if (saveEl) {
      saveEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  const displayedElasticity = activeElasticity ?? analysis?.elasticity ?? null;
  const cheapest = analysis
    ? findCheapestOption(analysis.costs, analysis.mixedIaaS)
    : null;
  const breachCount = displayedElasticity?.breachHours.length ?? 0;

  return (
    <div className="pb-10">
      <AppHeader
        title="CloudWise Advisor"
        subtitle="Configure your 24-hour workload to compare IaaS, PaaS, SaaS, On-Premises & Mixed plans."
        onSaveClick={handleHeaderSaveClick}
        isSaving={isSaving}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-5 pt-6 sm:px-8">
        {/* Top Bento Row: Workload Form (Left) paired with KPIs + Recommendation (Right) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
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

          <div className="min-w-0 space-y-6 lg:col-span-7">
            {apiError && (
              <div className="rounded-card bg-danger-tint px-6 py-4 text-sm font-semibold text-danger">
                {apiError}
              </div>
            )}

            {isSubmitting ? (
              <ResultsSkeleton />
            ) : analysis && cheapest && displayedElasticity ? (
              <>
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
                      onClick={() => void handleSaveScenario()}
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

                {/* Row 1: Three KPI Stat Pills */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <StatPill
                    tone="peach"
                    label="Cheapest Monthly"
                    value={formatInr(cheapest.total)}
                    sublabel={cheapest.label}
                    className="rounded-card shadow-card"
                  />

                  <StatPill
                    label="Elasticity Waste"
                    value={`${displayedElasticity.overProvisioningWastePct}%`}
                    sublabel={`${displayedElasticity.elasticInstanceHours} vs ${displayedElasticity.fixedInstanceHours} inst-h/d`}
                    className="rounded-card bg-surface shadow-card"
                  />

                  <StatPill
                    tone={breachCount > 0 ? "danger" : "success"}
                    label="SLA Breaches"
                    value={
                      breachCount === 0
                        ? "0 hrs"
                        : `${breachCount} hr${breachCount === 1 ? "" : "s"}`
                    }
                    sublabel={
                      breachCount === 0
                        ? "Zero scale-up lag"
                        : "1-hour delay lag"
                    }
                    className="rounded-card shadow-card"
                  />
                </div>

                {/* Recommendation Insights Card */}
                <RecommendationBanner
                  recommendation={analysis.recommendation}
                />
              </>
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

        {/* Full-Width Analytics Rows (zero dead space on either side!) */}
        {!isSubmitting && analysis && displayedElasticity && (
          <div className="space-y-6">
            {/* Row 2: Full-Width Cost Comparison Card */}
            <CostComparisonTable
              costs={analysis.costs}
              mixedIaaS={analysis.mixedIaaS}
              dataOnCampus={analysis.workload.dataOnCampus}
            />

            {/* Row 3: Elasticity Step Chart (8 cols) + Waste Donut Gauge (4 cols) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-8">
                <ElasticityChart
                  hourlyRps={analysis.workload.hourlyRps}
                  defaultTier={analysis.costs.onDemandIaaS.vmSize}
                  initialElasticity={analysis.elasticity}
                  onSimulationChange={setActiveElasticity}
                />
              </div>
              <div className="min-w-0 lg:col-span-4">
                <WasteGaugeCard elasticity={displayedElasticity} />
              </div>
            </div>

            {/* Row 4: Full-Width 48-Month Break-Even Line Chart */}
            <BreakEvenChart breakEven={analysis.breakEven} />
          </div>
        )}

        <RateCardReference />
      </main>
    </div>
  );
}
