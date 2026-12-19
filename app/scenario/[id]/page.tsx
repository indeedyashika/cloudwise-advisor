/**
 * ============================================================================
 * CloudWise — Saved Scenario Detail Page (/app/scenario/[id]/page.tsx)
 * ============================================================================
 * Fetches a saved scenario by UUID from Neon Postgres and renders the full
 * saved recommendation, 30-day cost table, and 24-hour elasticity chart.
 * Triggers Next.js `notFound()` (rendering `./not-found.tsx`) on missing or
 * invalid UUIDs.
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import BreakEvenChart from "@/components/BreakEvenChart";
import CostComparisonTable from "@/components/CostComparisonTable";
import ElasticityChart from "@/components/ElasticityChart";
import ExportPdfButton from "@/components/ExportPdfButton";
import RecommendationBanner from "@/components/RecommendationBanner";
import { calculateBreakEven } from "@/lib/breakeven";
import {
  getScenarioById,
  isDatabaseConfigured,
  isValidUuid,
} from "@/lib/db";
import { calculateOptimalMixedIaaS } from "@/lib/mixed";

export const dynamic = "force-dynamic";

export default async function SavedScenarioDetailPage({
  params,
}: {
  params: { id: string };
}) {
  // Invalid UUID always triggers our friendly 404 page.
  if (!isValidUuid(params.id)) {
    notFound();
  }

  // Missing DATABASE_URL shows a clear setup message instead of a misleading 404.
  if (!isDatabaseConfigured()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-amber-900">
            Database Not Configured
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Set <code className="rounded bg-slate-100 px-1">DATABASE_URL</code>{" "}
            in your environment to load saved scenarios from Neon Postgres.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            ← Back to Advisor
          </Link>
        </div>
      </div>
    );
  }

  let scenario = null;
  try {
    scenario = await getScenarioById(params.id);
  } catch {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-rose-800">
            Database Temporarily Unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            CloudWise could not reach Neon Postgres right now. Please try again
            in a moment or run a new stateless estimate.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link
              href="/scenarios"
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Saved Scenarios
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Back to Advisor
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!scenario) {
    notFound();
  }

  const { workload, result } = scenario;
  const peakRps = Math.max(...workload.hourlyRps, 0);
  const breakEven =
    result.breakEven ?? calculateBreakEven(workload, result.costs);
  const mixedIaaS =
    result.mixedIaaS ?? calculateOptimalMixedIaaS(workload, result.costs);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {scenario.name}
            </h1>
            <p className="text-xs text-slate-500">
              Saved on {new Date(scenario.createdAt).toLocaleString("en-IN")} ·
              ID:{" "}
              <code className="font-mono text-[11px] text-slate-600">
                {scenario.id}
              </code>
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            <ExportPdfButton
              scenario={scenario}
              breakEven={breakEven}
              mixedIaaS={mixedIaaS}
            />
            <Link
              href="/scenarios"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              ← All Scenarios
            </Link>
            <Link
              href="/"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              New Estimate
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Workload Inputs Summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Saved Workload Parameters
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg bg-slate-50 p-2.5">
              <div className="text-slate-500">Users</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {workload.users.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <div className="text-slate-500">Peak RPS</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {peakRps} rps
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <div className="text-slate-500">Storage</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {workload.storageGB} GB
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <div className="text-slate-500">Data-Out</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {workload.dataOutGB} GB
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <div className="text-slate-500">OS Control</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {workload.needsOsControl ? "Yes" : "No"}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <div className="text-slate-500">Data On Campus</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {workload.dataOnCampus ? "Yes" : "No"}
              </div>
            </div>
          </div>
        </section>

        {/* Full Saved Analysis */}
        <RecommendationBanner recommendation={result.recommendation} />
        <CostComparisonTable costs={result.costs} mixedIaaS={mixedIaaS} />
        <ElasticityChart
          hourlyRps={workload.hourlyRps}
          defaultTier={result.costs.onDemandIaaS.vmSize}
          initialElasticity={result.elasticity}
        />
        <BreakEvenChart breakEven={breakEven} />
      </main>
    </div>
  );
}
