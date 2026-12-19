/**
 * ============================================================================
 * CloudWise — Saved Scenario Detail Page (/app/scenario/[id]/page.tsx)
 * ============================================================================
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import DeleteScenarioButton from "@/components/DeleteScenarioButton";
import ExportPdfButton from "@/components/ExportPdfButton";
import ResultsGrid from "@/components/ResultsGrid";
import { Card, EmptyIllustration } from "@/components/ui";
import { calculateBreakEven } from "@/lib/breakeven";
import {
  getScenarioById,
  isDatabaseConfigured,
  isMissingScenariosTableError,
  isValidUuid,
  MISSING_TABLE_ERROR_MESSAGE,
} from "@/lib/db";
import { calculateOptimalMixedIaaS } from "@/lib/mixed";

export const dynamic = "force-dynamic";

export default async function SavedScenarioDetailPage({
  params,
}: {
  params: { id: string };
}) {
  if (!isValidUuid(params.id)) {
    notFound();
  }

  if (!isDatabaseConfigured()) {
    return (
      <div className="pb-10">
        <AppHeader />
        <main className="mx-auto max-w-lg px-5 pt-12">
          <Card className="text-center">
            <EmptyIllustration variant="empty" />
            <h1 className="mt-4 text-lg font-extrabold text-ink">
              Database Not Configured
            </h1>
            <p className="mt-2 text-sm text-muted">
              Set <code className="rounded bg-canvas px-1.5 py-0.5">DATABASE_URL</code>{" "}
              in your environment to load saved scenarios from Neon Postgres.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-surface"
            >
              ← Back to Advisor
            </Link>
          </Card>
        </main>
      </div>
    );
  }

  let scenario = null;
  try {
    scenario = await getScenarioById(params.id);
  } catch (error) {
    const isMissingTable = isMissingScenariosTableError(error);
    return (
      <div className="pb-10">
        <AppHeader />
        <main className="mx-auto max-w-lg px-5 pt-12">
          <div className="rounded-card bg-surface p-8 text-center shadow-card">
            <h1 className="text-lg font-bold text-danger">
              {isMissingTable
                ? "Database Table Missing"
                : "Database Temporarily Unavailable"}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {isMissingTable
                ? MISSING_TABLE_ERROR_MESSAGE
                : "CloudWise could not reach Neon Postgres right now. Please try again in a moment or run a new stateless estimate."}
            </p>
            <div className="mt-6 flex justify-center gap-2">
              <Link
                href="/scenarios"
                className="rounded-full bg-canvas px-4 py-2 text-xs font-bold text-ink"
              >
                Saved Scenarios
              </Link>
              <Link
                href="/"
                className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-surface"
              >
                Back to Advisor
              </Link>
            </div>
          </div>
        </main>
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
    <div className="pb-10">
      <AppHeader
        title={scenario.name}
        subtitle={`Saved ${new Date(scenario.createdAt).toLocaleString("en-IN")}`}
        rightSlot={
          <div className="flex items-center gap-2">
            <DeleteScenarioButton
              id={scenario.id}
              name={scenario.name}
              redirectOnDelete
            />
            <ExportPdfButton
              scenario={scenario}
              breakEven={breakEven}
              mixedIaaS={mixedIaaS}
            />
          </div>
        }
      />

      <main className="mx-auto max-w-6xl space-y-6 px-5 pt-4 sm:px-8">
        {/* Workload Inputs Summary */}
        <section className="rounded-card bg-surface p-6 shadow-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
              Saved Workload Parameters
            </h2>
            <span className="font-mono text-[11px] text-subtle">
              ID: {scenario.id}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-inner bg-canvas p-3.5">
              <div className="text-[11px] font-medium text-muted">Users</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-ink">
                {workload.users.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-inner bg-canvas p-3.5">
              <div className="text-[11px] font-medium text-muted">Peak RPS</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-accent">
                {peakRps}
              </div>
            </div>
            <div className="rounded-inner bg-canvas p-3.5">
              <div className="text-[11px] font-medium text-muted">Storage</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-ink">
                {workload.storageGB} GB
              </div>
            </div>
            <div className="rounded-inner bg-canvas p-3.5">
              <div className="text-[11px] font-medium text-muted">Data-Out</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-ink">
                {workload.dataOutGB} GB
              </div>
            </div>
            <div className="rounded-inner bg-canvas p-3.5">
              <div className="text-[11px] font-medium text-muted">
                OS Control
              </div>
              <div className="mt-1 text-xl font-extrabold text-ink">
                {workload.needsOsControl ? "Yes" : "No"}
              </div>
            </div>
            <div className="rounded-inner bg-canvas p-3.5">
              <div className="text-[11px] font-medium text-muted">
                On Campus
              </div>
              <div className="mt-1 text-xl font-extrabold text-ink">
                {workload.dataOnCampus ? "Yes" : "No"}
              </div>
            </div>
          </div>
        </section>

        <ResultsGrid
          hourlyRps={workload.hourlyRps}
          recommendation={result.recommendation}
          costs={result.costs}
          elasticity={result.elasticity}
          breakEven={breakEven}
          mixedIaaS={mixedIaaS}
          dataOnCampus={workload.dataOnCampus}
        />
      </main>
    </div>
  );
}
