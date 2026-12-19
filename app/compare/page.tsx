/**
 * ============================================================================
 * CloudWise — Side-by-Side Scenario Comparison (/app/compare/page.tsx)
 * ============================================================================
 * Reads `/compare?a=<id>&b=<id>` from query parameters, populates two scenario
 * dropdowns from Neon Postgres, validates missing/duplicate IDs, and renders:
 *   1. Workload inputs side by side
 *   2. Recommendations & reasons side by side
 *   3. 30-day cost table with per-row difference (₹ and %)
 *   4. Both 24-hour elasticity summaries side by side
 */

import Link from "next/link";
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
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Compare Scenarios
            </h1>
            <p className="text-xs text-slate-500">
              Side-by-side inputs, recommendations, cost deltas (₹ &amp; %), and
              elasticity metrics.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              ← Advisor
            </Link>
            <Link
              href="/scenarios"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Saved Scenarios
            </Link>
            <Link
              href="/how-we-decide"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              How we decide
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {!dbConfigured ? (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-base font-semibold text-amber-900">
              Neon Postgres Not Configured
            </h2>
            <p className="mt-1 text-sm text-amber-800">
              Configure{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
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
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {dbError}
              </div>
            )}

            {!dbError && !paramCheck.isValid && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {paramCheck.error}
              </div>
            )}

            {!dbError && paramCheck.isValid && lookupError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {lookupError}
              </div>
            )}

            {scenarioA && scenarioB && statsA && statsB && (
              <div className="space-y-6">
                {/* 1. Inputs Side by Side */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">
                    1. Workload Inputs
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                          <th className="py-2 pr-4 font-semibold">Parameter</th>
                          <th className="px-4 py-2 font-semibold text-indigo-700">
                            A: {scenarioA.name}
                          </th>
                          <th className="pl-4 py-2 font-semibold text-emerald-700">
                            B: {scenarioB.name}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        <tr>
                          <td className="py-2.5 pr-4 font-medium text-slate-600">
                            Users
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-slate-900">
                            {scenarioA.workload.users.toLocaleString("en-IN")}
                          </td>
                          <td className="pl-4 py-2.5 font-semibold text-slate-900">
                            {scenarioB.workload.users.toLocaleString("en-IN")}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 font-medium text-slate-600">
                            Peak / Avg RPS (Burst Ratio)
                          </td>
                          <td className="px-4 py-2.5 text-slate-800">
                            {statsA.peakRps} / {statsA.avgRps} rps (
                            {statsA.peakToAvgRatio}x)
                          </td>
                          <td className="pl-4 py-2.5 text-slate-800">
                            {statsB.peakRps} / {statsB.avgRps} rps (
                            {statsB.peakToAvgRatio}x)
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 font-medium text-slate-600">
                            Storage / Data-Out (GB)
                          </td>
                          <td className="px-4 py-2.5 text-slate-800">
                            {scenarioA.workload.storageGB} GB /{" "}
                            {scenarioA.workload.dataOutGB} GB
                          </td>
                          <td className="pl-4 py-2.5 text-slate-800">
                            {scenarioB.workload.storageGB} GB /{" "}
                            {scenarioB.workload.dataOutGB} GB
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 font-medium text-slate-600">
                            OS Control / Data On Campus
                          </td>
                          <td className="px-4 py-2.5 text-slate-800">
                            {scenarioA.workload.needsOsControl ? "Yes" : "No"} /{" "}
                            {scenarioA.workload.dataOnCampus ? "Yes" : "No"}
                          </td>
                          <td className="pl-4 py-2.5 text-slate-800">
                            {scenarioB.workload.needsOsControl ? "Yes" : "No"} /{" "}
                            {scenarioB.workload.dataOnCampus ? "Yes" : "No"}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 2. Recommendations Side by Side */}
                <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[
                    { tag: "Scenario A", record: scenarioA, accent: "indigo" },
                    { tag: "Scenario B", record: scenarioB, accent: "emerald" },
                  ].map(({ tag, record, accent }) => (
                    <div
                      key={record.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            accent === "indigo"
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {tag}: {record.name}
                        </span>
                        <Link
                          href={`/scenario/${record.id}`}
                          className="text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Open detail →
                        </Link>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-bold text-white">
                          {record.result.recommendation.serviceModel}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
                          {record.result.recommendation.deploymentModel}
                        </span>
                      </div>

                      <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                        {record.result.recommendation.reasons.map((r, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </section>

                {/* 3. Cost Table with Per-Row Difference (₹ and %) */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-900">
                      3. 30-Day Monthly Cost Comparison (B − A)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Negative difference (green) means Scenario B is cheaper
                      than Scenario A.
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                          <th className="py-2.5 pr-4 font-semibold">Option</th>
                          <th className="px-3 py-2.5 text-right font-semibold text-indigo-700">
                            A: {scenarioA.name}
                          </th>
                          <th className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                            B: {scenarioB.name}
                          </th>
                          <th className="px-3 py-2.5 text-right font-semibold">
                            Diff (₹)
                          </th>
                          <th className="pl-3 py-2.5 text-right font-semibold">
                            Diff (%)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {costRows.map((row) => {
                          const deltaColor =
                            row.diffInr < 0
                              ? "text-emerald-700"
                              : row.diffInr > 0
                              ? "text-rose-700"
                              : "text-slate-500";
                          return (
                            <tr key={row.id} className="hover:bg-slate-50/60">
                              <td className="py-3 pr-4 font-semibold text-slate-900">
                                {row.label}
                              </td>
                              <td className="px-3 py-3 text-right text-slate-700">
                                {formatInr(row.totalA)}
                              </td>
                              <td className="px-3 py-3 text-right text-slate-700">
                                {formatInr(row.totalB)}
                              </td>
                              <td
                                className={`px-3 py-3 text-right font-semibold ${deltaColor}`}
                              >
                                {formatSignedInr(row.diffInr)}
                              </td>
                              <td
                                className={`pl-3 py-3 text-right font-semibold ${deltaColor}`}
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
                <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[
                    { tag: "Scenario A", record: scenarioA },
                    { tag: "Scenario B", record: scenarioB },
                  ].map(({ tag, record }) => {
                    const el = record.result.elasticity;
                    return (
                      <div
                        key={record.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <h3 className="text-sm font-semibold text-slate-900">
                          Elasticity Summary — {tag}: {record.name}
                        </h3>
                        <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                          <div className="rounded-lg bg-slate-50 p-3">
                            <dt className="text-slate-500">
                              Over-Provisioning Waste
                            </dt>
                            <dd className="mt-1 text-lg font-bold text-slate-900">
                              {el.overProvisioningWastePct}%
                            </dd>
                          </div>
                          <div className="rounded-lg bg-emerald-50/70 p-3">
                            <dt className="text-emerald-700">Money Saved</dt>
                            <dd className="mt-1 text-lg font-bold text-emerald-800">
                              {formatInr(el.moneySaved)}/day
                            </dd>
                            <div className="text-[11px] text-emerald-700">
                              {formatInr(
                                el.moneySaved * SCALING_PARAMS.daysPerMonth
                              )}
                              /mo
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-50 p-3">
                            <dt className="text-slate-500">
                              Fixed vs Elastic Inst-Hours
                            </dt>
                            <dd className="mt-1 text-sm font-semibold text-slate-900">
                              {el.fixedInstanceHours} fixed ·{" "}
                              {el.elasticInstanceHours} elastic (peak {el.fixed}
                              )
                            </dd>
                          </div>
                          <div className="rounded-lg bg-slate-50 p-3">
                            <dt className="text-slate-500">
                              SLA Breach Hours ({el.breachHours.length})
                            </dt>
                            <dd className="mt-1 flex flex-wrap gap-1">
                              {el.breachHours.length === 0 ? (
                                <span className="font-semibold text-emerald-700">
                                  None (0 breaches)
                                </span>
                              ) : (
                                el.breachHours.map((h) => (
                                  <span
                                    key={h}
                                    className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-semibold text-white"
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
