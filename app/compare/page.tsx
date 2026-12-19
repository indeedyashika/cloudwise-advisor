/**
 * ============================================================================
 * CloudWise — Side-by-Side Scenario Comparison (/app/compare/page.tsx)
 * ============================================================================
 * Two-column comparison for Scenario A vs Scenario B (inputs, recommendations,
 * elasticity summaries) plus cost table with green/red difference pills and
 * a geometric SVG empty state when no pair is selected yet.
 */

import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import CompareSelector from "@/components/CompareSelector";
import { Card, EmptyIllustration } from "@/components/ui";
import { SCALING_PARAMS } from "@/config/params";
import {
  buildCostComparisonRows,
  summarizeScenarioWorkload,
  validateCompareParams,
} from "@/lib/compare";
import {
  getScenarioById,
  isDatabaseConfigured,
  isMissingScenariosTableError,
  listScenarios,
  MISSING_TABLE_ERROR_MESSAGE,
  type ScenarioRecord,
} from "@/lib/db";
import { formatHour, formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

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
  noStore();
  const idA = typeof searchParams.a === "string" ? searchParams.a : "";
  const idB = typeof searchParams.b === "string" ? searchParams.b : "";

  const dbConfigured = isDatabaseConfigured();
  let scenarios: ScenarioRecord[] = [];
  let dbError: string | null = null;

  if (dbConfigured) {
    try {
      scenarios = await listScenarios();
    } catch (error) {
      dbError = isMissingScenariosTableError(error)
        ? MISSING_TABLE_ERROR_MESSAGE
        : "Could not load saved scenarios from Neon Postgres.";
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
    } catch (error) {
      lookupError = isMissingScenariosTableError(error)
        ? MISSING_TABLE_ERROR_MESSAGE
        : "Error fetching the selected scenarios from Neon Postgres.";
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
        title="Compare Scenarios"
        subtitle="Side-by-side inputs, recommendations, cost differences (₹ & %), and elasticity metrics."
      />

      <main className="mx-auto max-w-6xl space-y-6 px-5 pt-6 sm:px-8">
        {!dbConfigured ? (
          <Card className="mx-auto max-w-lg text-center">
            <EmptyIllustration variant="empty" />
            <h2 className="mt-4 text-lg font-extrabold text-ink">
              Neon Postgres Not Configured
            </h2>
            <p className="mt-2 text-sm text-muted">
              Configure{" "}
              <code className="rounded-md bg-canvas px-1.5 py-0.5 font-mono text-xs text-accent">
                DATABASE_URL
              </code>{" "}
              to save and compare scenarios.
            </p>
          </Card>
        ) : (
          <>
            <CompareSelector
              options={options}
              initialA={idA}
              initialB={idB}
            />

            {dbError && (
              <div className="rounded-card bg-danger-tint px-6 py-4 text-sm font-bold text-danger">
                {dbError}
              </div>
            )}

            {!dbError && !paramCheck.isValid && (
              <Card className="mx-auto max-w-lg text-center">
                <EmptyIllustration variant="empty" />
                <div className="mt-4 inline-block rounded-full bg-danger-tint px-3.5 py-1 text-xs font-bold text-danger">
                  {paramCheck.error}
                </div>
                <p className="mt-2 text-xs text-muted">
                  Pick two distinct saved scenarios from the dropdowns above and
                  click <strong>Compare</strong>.
                </p>
              </Card>
            )}

            {!dbError && paramCheck.isValid && lookupError && (
              <Card className="mx-auto max-w-lg text-center">
                <EmptyIllustration variant="not-found" />
                <p className="mt-4 inline-block rounded-full bg-danger-tint px-3.5 py-1 text-xs font-bold text-danger">
                  {lookupError}
                </p>
              </Card>
            )}

            {scenarioA && scenarioB && statsA && statsB && (
              <div className="space-y-6">
                {/* 1. Inputs — Two Columns */}
                <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[
                    {
                      tag: "Scenario A",
                      record: scenarioA,
                      stats: statsA,
                      isAccent: false,
                    },
                    {
                      tag: "Scenario B",
                      record: scenarioB,
                      stats: statsB,
                      isAccent: true,
                    },
                  ].map(({ tag, record, stats, isAccent }) => (
                    <Card key={record.id} className="p-6">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                            isAccent
                              ? "bg-peach text-accent"
                              : "bg-ink text-surface"
                          }`}
                        >
                          {tag}: {record.name}
                        </span>
                        <Link
                          href={`/scenario/${record.id}`}
                          className="text-xs font-bold text-accent hover:underline"
                        >
                          Open report →
                        </Link>
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-inner bg-canvas p-3">
                          <dt className="text-[11px] font-medium text-muted">
                            Users
                          </dt>
                          <dd className="mt-0.5 text-lg font-extrabold tabular-nums text-ink">
                            {record.workload.users.toLocaleString("en-IN")}
                          </dd>
                        </div>
                        <div className="rounded-inner bg-canvas p-3">
                          <dt className="text-[11px] font-medium text-muted">
                            Peak / Avg RPS
                          </dt>
                          <dd className="mt-0.5 text-lg font-extrabold tabular-nums text-ink">
                            {stats.peakRps} / {stats.avgRps}
                            <span className="ml-1 text-xs font-semibold text-accent">
                              ({stats.peakToAvgRatio}x)
                            </span>
                          </dd>
                        </div>
                        <div className="rounded-inner bg-canvas p-3">
                          <dt className="text-[11px] font-medium text-muted">
                            Storage / Data-Out
                          </dt>
                          <dd className="mt-0.5 text-sm font-bold tabular-nums text-ink">
                            {record.workload.storageGB} GB /{" "}
                            {record.workload.dataOutGB} GB
                          </dd>
                        </div>
                        <div className="rounded-inner bg-canvas p-3">
                          <dt className="text-[11px] font-medium text-muted">
                            OS Control / On Campus
                          </dt>
                          <dd className="mt-0.5 text-sm font-bold text-ink">
                            {record.workload.needsOsControl ? "Yes" : "No"} /{" "}
                            {record.workload.dataOnCampus ? "Yes" : "No"}
                          </dd>
                        </div>
                      </dl>
                    </Card>
                  ))}
                </section>

                {/* 2. Recommendations — Two Columns */}
                <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[
                    { tag: "Scenario A", record: scenarioA, isAccent: false },
                    { tag: "Scenario B", record: scenarioB, isAccent: true },
                  ].map(({ tag, record, isAccent }) => (
                    <Card key={record.id} className="p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted">
                          Recommendation · {tag}
                        </span>
                        <div className="flex gap-1.5">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              isAccent
                                ? "bg-accent text-surface"
                                : "bg-ink text-surface"
                            }`}
                          >
                            {record.result.recommendation.serviceModel}
                          </span>
                          <span className="rounded-full bg-peach px-3 py-1 text-xs font-bold text-accent">
                            {record.result.recommendation.deploymentModel}
                          </span>
                        </div>
                      </div>

                      <ul className="mt-4 space-y-2 text-xs leading-relaxed text-ink-soft">
                        {record.result.recommendation.reasons.map((r, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 rounded-inner bg-canvas p-3"
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-peach text-[10px] font-extrabold text-accent">
                              {i + 1}
                            </span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  ))}
                </section>

                {/* 3. Cost Table with Green / Red Difference Pills */}
                <Card>
                  <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
                    Cost Delta
                  </span>
                  <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
                    30-Day Monthly Cost Comparison (B − A)
                  </h2>
                  <p className="mt-0.5 mb-5 text-xs text-muted">
                    Green pills indicate Scenario B is cheaper; red pills
                    indicate Scenario B costs more.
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
                          const pillClass =
                            row.diffInr < 0
                              ? "bg-success-tint text-success"
                              : row.diffInr > 0
                              ? "bg-danger-tint text-danger"
                              : "bg-canvas text-muted";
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
                              <td className="px-3 py-3.5 text-right">
                                <span
                                  className={`inline-block rounded-full px-3 py-1 text-xs font-bold tabular-nums ${pillClass}`}
                                >
                                  {formatSignedInr(row.diffInr)}
                                </span>
                              </td>
                              <td className="pl-3 py-3.5 text-right">
                                <span
                                  className={`inline-block rounded-full px-3 py-1 text-xs font-bold tabular-nums ${pillClass}`}
                                >
                                  {formatSignedPct(row.diffPct)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>

                {/* 4. Elasticity Summaries — Two Columns */}
                <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[
                    { tag: "Scenario A", record: scenarioA },
                    { tag: "Scenario B", record: scenarioB },
                  ].map(({ tag, record }) => {
                    const el = record.result.elasticity;
                    return (
                      <Card key={record.id} className="p-6">
                        <h3 className="text-base font-extrabold text-ink">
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
                                <span className="rounded-full bg-success-tint px-2.5 py-0.5 text-[11px] font-bold text-success">
                                  None (0)
                                </span>
                              ) : (
                                el.breachHours.map((h) => (
                                  <span
                                    key={h}
                                    className="rounded-full bg-danger-tint px-2 py-0.5 text-[10px] font-bold text-danger"
                                  >
                                    {formatHour(h)}
                                  </span>
                                ))
                              )}
                            </dd>
                          </div>
                        </dl>
                      </Card>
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
