/**
 * ============================================================================
 * CloudWise — Side-by-Side Scenario Comparison (/app/compare/page.tsx)
 * ============================================================================
 */

import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import CompareSelector from "@/components/CompareSelector";
import { SCALING_PARAMS } from "@/config/params";
import {
  buildCostComparisonRows,
  summarizeScenarioWorkload,
  validateCompareParams,
} from "@/lib/compare";
import {
  getScenarioById,
  isDatabaseConfigured,
  listScenarios,
  type ScenarioRecord,
} from "@/lib/db";
import { formatHour, formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";

function formatSignedInr(diff: number): string {
  if (diff === 0) return formatInr(0);
  const sign = diff > 0 ? "+" : "-";
  return `${sign}${formatInr(Math.abs(diff))}`;
}

function formatSignedPct(diffPct: number | null): string {
  if (diffPct === null) return "N/A";
  if (diffPct === 0) return "0%";
  const sign = diffPct > 0 ? "+" : "";
  return `${sign}${diffPct.toFixed(1)}%`;
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: { a?: string; b?: string };
}) {
  const idA = typeof searchParams.a === "string" ? searchParams.a : "";
  const idB = typeof searchParams.b === "string" ? searchParams.b : "";

  const dbConfigured = isDatabaseConfigured();
  let scenarios: ScenarioRecord[] = [];
  let dbError: string | null = null;

  if (dbConfigured) {
    try {
      scenarios = await listScenarios();
    } catch {
      dbError = "Could not load saved scenarios from Neon Postgres.";
    }
  }

  const paramCheck = validateCompareParams(idA, idB);

  let scenarioA: ScenarioRecord | null = null;
  let scenarioB: ScenarioRecord | null = null;
  let lookupError: string | null = null;

  if (dbConfigured && !dbError && paramCheck.isValid) {
    try {
      [scenarioA, scenarioB] = await Promise.all([
        getScenarioById(idA),
        getScenarioById(idB),
      ]);
      if (!scenarioA && !scenarioB) {
        lookupError = "Neither Scenario A nor Scenario B could be found.";
      } else if (!scenarioA) {
        lookupError = `Scenario A (${idA}) was not found.`;
      } else if (!scenarioB) {
        lookupError = `Scenario B (${idB}) was not found.`;
      }
    } catch {
      lookupError = "Error fetching the selected scenarios from Neon Postgres.";
    }
  }

  const options = scenarios.map((s) => ({
    id: s.id,
    name: s.name,
    createdAt: s.createdAt,
  }));

  const statsA = scenarioA ? summarizeScenarioWorkload(scenarioA) : null;
  const statsB = scenarioB ? summarizeScenarioWorkload(scenarioB) : null;
  const costRows =
    scenarioA && scenarioB
      ? buildCostComparisonRows(scenarioA, scenarioB)
      : [];

  return (
    <div className="pb-10">
      <AppHeader
        title="CloudWise"
        subtitle="Side-by-side scenario cost, recommendation & elasticity diff"
      />

      <main className="mx-auto max-w-6xl space-y-6 px-5 pt-4 sm:px-8">
        {!dbConfigured ? (
          <section className="rounded-card bg-peach p-7 shadow-card">
            <h1 className="text-lg font-bold text-ink">
              Neon Postgres Not Configured
            </h1>
            <p className="mt-1.5 text-sm text-ink-soft">
              Configure{" "}
              <code className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-xs text-accent">
                DATABASE_URL
              </code>{" "}
              to save and compare scenarios.
            </p>
          </section>
        ) : (
          <>
            <CompareSelector
              options={options}
              initialA={idA}
              initialB={idB}
            />

            {dbError && (
              <div className="rounded-card bg-danger-tint px-6 py-4 text-sm font-semibold text-danger">
                {dbError}
              </div>
            )}

            {!dbError && !paramCheck.isValid && (
              <div className="rounded-card bg-peach px-6 py-4 text-sm font-semibold text-accent">
                {paramCheck.error}
              </div>
            )}

            {!dbError && paramCheck.isValid && lookupError && (
              <div className="rounded-card bg-danger-tint px-6 py-4 text-sm font-semibold text-danger">
                {lookupError}
              </div>
            )}

            {scenarioA && scenarioB && statsA && statsB && (
              <div className="space-y-6">
                {/* 1. Inputs Side by Side */}
                <section className="rounded-card bg-surface p-6 shadow-card sm:p-7">
                  <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
                    Inputs
                  </span>
                  <h2 className="mt-2 mb-4 text-xl font-bold tracking-tight text-ink">
                    1. Workload Inputs
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle">
                          <th className="py-2.5 pr-4 font-semibold">
                            Parameter
                          </th>
                          <th className="px-4 py-2.5 font-semibold text-ink">
                            A: {scenarioA.name}
                          </th>
                          <th className="pl-4 py-2.5 font-semibold text-accent">
                            B: {scenarioB.name}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line text-xs sm:text-sm">
                        <tr>
                          <td className="py-3 pr-4 font-medium text-muted">
                            Users
                          </td>
                          <td className="px-4 py-3 font-bold tabular-nums text-ink">
                            {scenarioA.workload.users.toLocaleString("en-IN")}
                          </td>
                          <td className="pl-4 py-3 font-bold tabular-nums text-ink">
                            {scenarioB.workload.users.toLocaleString("en-IN")}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-medium text-muted">
                            Peak / Avg RPS (Burst Ratio)
                          </td>
                          <td className="px-4 py-3 tabular-nums text-ink-soft">
                            {statsA.peakRps} / {statsA.avgRps} rps (
                            {statsA.peakToAvgRatio}x)
                          </td>
                          <td className="pl-4 py-3 tabular-nums text-ink-soft">
                            {statsB.peakRps} / {statsB.avgRps} rps (
                            {statsB.peakToAvgRatio}x)
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-medium text-muted">
                            Storage / Data-Out (GB)
                          </td>
                          <td className="px-4 py-3 tabular-nums text-ink-soft">
                            {scenarioA.workload.storageGB} GB /{" "}
                            {scenarioA.workload.dataOutGB} GB
                          </td>
                          <td className="pl-4 py-3 tabular-nums text-ink-soft">
                            {scenarioB.workload.storageGB} GB /{" "}
                            {scenarioB.workload.dataOutGB} GB
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-medium text-muted">
                            OS Control / Data On Campus
                          </td>
                          <td className="px-4 py-3 text-ink-soft">
                            {scenarioA.workload.needsOsControl ? "Yes" : "No"} /{" "}
                            {scenarioA.workload.dataOnCampus ? "Yes" : "No"}
                          </td>
                          <td className="pl-4 py-3 text-ink-soft">
                            {scenarioB.workload.needsOsControl ? "Yes" : "No"} /{" "}
                            {scenarioB.workload.dataOnCampus ? "Yes" : "No"}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 2. Recommendations Side by Side */}
                <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[
                    { tag: "Scenario A", record: scenarioA, isAccent: false },
                    { tag: "Scenario B", record: scenarioB, isAccent: true },
                  ].map(({ tag, record, isAccent }) => (
                    <div
                      key={record.id}
                      className="rounded-card bg-surface p-6 shadow-card"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                            isAccent
                              ? "bg-peach text-accent"
                              : "bg-canvas text-ink"
                          }`}
                        >
                          {tag}: {record.name}
                        </span>
                        <Link
                          href={`/scenario/${record.id}`}
                          className="text-xs font-bold text-accent hover:underline"
                        >
                          Open detail →
                        </Link>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full bg-ink px-4 py-1.5 text-xs font-bold text-surface">
                          {record.result.recommendation.serviceModel}
                        </span>
                        <span className="rounded-full bg-peach px-4 py-1.5 text-xs font-bold text-accent">
                          {record.result.recommendation.deploymentModel}
                        </span>
                      </div>

                      <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-muted">
                        {record.result.recommendation.reasons.map((r, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </section>

                {/* 3. Cost Table with Per-Row Difference (₹ and %) */}
                <section className="rounded-card bg-surface p-6 shadow-card sm:p-7">
                  <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
                    Cost Delta
                  </span>
                  <h2 className="mt-2 text-xl font-bold tracking-tight text-ink">
                    3. 30-Day Monthly Cost Comparison (B − A)
                  </h2>
                  <p className="mt-0.5 mb-5 text-xs text-muted">
                    Negative difference (green) means Scenario B is cheaper than
                    Scenario A.
                  </p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle">
                          <th className="py-3 pr-4 font-semibold">Option</th>
                          <th className="px-3 py-3 text-right font-semibold text-ink">
                            A: {scenarioA.name}
                          </th>
                          <th className="px-3 py-3 text-right font-semibold text-accent">
                            B: {scenarioB.name}
                          </th>
                          <th className="px-3 py-3 text-right font-semibold">
                            Diff (₹)
                          </th>
                          <th className="pl-3 py-3 text-right font-semibold">
                            Diff (%)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {costRows.map((row) => {
                          const deltaColor =
                            row.diffInr < 0
                              ? "text-success"
                              : row.diffInr > 0
                              ? "text-danger"
                              : "text-muted";
                          return (
                            <tr
                              key={row.id}
                              className="transition hover:bg-surface-alt"
                            >
                              <td className="py-3.5 pr-4 font-bold text-ink">
                                {row.label}
                              </td>
                              <td className="px-3 py-3.5 text-right tabular-nums text-ink-soft">
                                {formatInr(row.totalA)}
                              </td>
                              <td className="px-3 py-3.5 text-right tabular-nums text-ink-soft">
                                {formatInr(row.totalB)}
                              </td>
                              <td
                                className={`px-3 py-3.5 text-right font-bold tabular-nums ${deltaColor}`}
                              >
                                {formatSignedInr(row.diffInr)}
                              </td>
                              <td
                                className={`pl-3 py-3.5 text-right font-bold tabular-nums ${deltaColor}`}
                              >
                                {formatSignedPct(row.diffPct)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 4. Elasticity Summaries Side by Side */}
                <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[
                    { tag: "Scenario A", record: scenarioA },
                    { tag: "Scenario B", record: scenarioB },
                  ].map(({ tag, record }) => {
                    const el = record.result.elasticity;
                    return (
                      <div
                        key={record.id}
                        className="rounded-card bg-surface p-6 shadow-card"
                      >
                        <h3 className="text-base font-bold text-ink">
                          Elasticity — {tag}: {record.name}
                        </h3>
                        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                          <div className="rounded-inner bg-canvas p-3.5">
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                              Waste %
                            </dt>
                            <dd className="mt-1 text-2xl font-extrabold tabular-nums text-ink">
                              {el.overProvisioningWastePct}%
                            </dd>
                          </div>
                          <div className="rounded-inner bg-peach/70 p-3.5">
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                              Money Saved
                            </dt>
                            <dd className="mt-1 text-2xl font-extrabold tabular-nums text-accent">
                              {formatInr(el.moneySaved)}/d
                            </dd>
                            <div className="text-[11px] font-medium text-ink-soft">
                              {formatInr(
                                el.moneySaved * SCALING_PARAMS.daysPerMonth
                              )}
                              /mo
                            </div>
                          </div>
                          <div className="rounded-inner bg-canvas p-3.5">
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                              Fixed vs Elastic
                            </dt>
                            <dd className="mt-1 text-sm font-bold tabular-nums text-ink">
                              {el.fixedInstanceHours} fixed ·{" "}
                              {el.elasticInstanceHours} elastic
                            </dd>
                          </div>
                          <div className="rounded-inner bg-canvas p-3.5">
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                              SLA Breaches ({el.breachHours.length})
                            </dt>
                            <dd className="mt-1.5 flex flex-wrap gap-1">
                              {el.breachHours.length === 0 ? (
                                <span className="font-bold text-success">
                                  None (0)
                                </span>
                              ) : (
                                el.breachHours.map((h) => (
                                  <span
                                    key={h}
                                    className="rounded-full bg-danger px-2 py-0.5 text-[10px] font-bold text-surface"
                                  >
                                    {formatHour(h)}
                                  </span>
                                ))
                              )}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    );
                  })}
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
