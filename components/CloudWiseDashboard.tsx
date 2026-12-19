"use client";

/**
 * ============================================================================
 * CloudWise — Main Dashboard Container (/components/CloudWiseDashboard.tsx)
 * ============================================================================
 * Orchestrates:
 *   1. Instant client-side evaluation using pure `/lib/advisor.ts` functions
 *   2. Optional persistence to Neon Postgres via `/api/scenarios`
 */

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_WORKLOAD } from "@/config/params";
import { evaluateWorkload } from "@/lib/advisor";
import type { SavedScenario, WorkloadInput } from "@/lib/types";
import CostComparisonTable from "./CostComparisonTable";
import RateCardReference from "./RateCardReference";
import RecommendationBanner from "./RecommendationBanner";
import SavedScenariosPanel from "./SavedScenariosPanel";
import ScalingChart from "./ScalingChart";
import WorkloadForm from "./WorkloadForm";

export default function CloudWiseDashboard() {
  const [input, setInput] = useState<WorkloadInput>({ ...DEFAULT_WORKLOAD });
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [dbConfigured, setDbConfigured] = useState(false);
  const [isLoadingScenarios, setIsLoadingScenarios] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Pure, synchronous recalculation whenever any input slider/field changes.
  const report = useMemo(() => evaluateWorkload(input), [input]);

  // Fetch saved scenarios (and DB availability) on initial mount.
  useEffect(() => {
    async function loadScenarios() {
      try {
        const res = await fetch("/api/scenarios");
        if (!res.ok) return;
        const data = await res.json();
        setDbConfigured(Boolean(data.configured));
        setScenarios(Array.isArray(data.scenarios) ? data.scenarios : []);
      } catch {
        setDbConfigured(false);
      } finally {
        setIsLoadingScenarios(false);
      }
    }
    loadScenarios();
  }, []);

  async function handleSaveScenario() {
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage(data.error ?? "Failed to save scenario.");
        return;
      }
      setScenarios((prev) => [data.scenario, ...prev]);
      setStatusMessage(`Saved "${data.scenario.scenarioName}" to Neon Postgres.`);
    } catch {
      setStatusMessage("Network error while saving scenario.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteScenario(id: number) {
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) {
        setScenarios((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {
      setStatusMessage("Could not delete scenario.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              CloudWise
            </h1>
            <p className="text-xs text-slate-500">
              Cloud Service-Model &amp; Cost Advisor · IaaS · PaaS · SaaS · On-Prem
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            Stateless · Next.js 14 + Neon Postgres
          </span>
        </div>
      </header>

      {/* Main Two-Column Dashboard */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {statusMessage && (
          <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-800">
            {statusMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Inputs + Saved Scenarios */}
          <div className="space-y-6 lg:col-span-4">
            <WorkloadForm
              input={input}
              onChange={setInput}
              onSave={handleSaveScenario}
              isSaving={isSaving}
              dbConfigured={dbConfigured}
            />
            <SavedScenariosPanel
              scenarios={scenarios}
              dbConfigured={dbConfigured}
              isLoading={isLoadingScenarios}
              onLoad={(savedInput) => setInput({ ...savedInput })}
              onDelete={handleDeleteScenario}
            />
          </div>

          {/* Right Column: Recommendation, Cost Table, Scaling Chart, Rate Card */}
          <div className="space-y-6 lg:col-span-8">
            <RecommendationBanner report={report} />
            <CostComparisonTable models={report.rankedModels} />
            <ScalingChart models={report.rankedModels} />
            <RateCardReference />
          </div>
        </div>
      </main>
    </div>
  );
}
