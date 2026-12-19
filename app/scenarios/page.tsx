/**
 * ============================================================================
 * CloudWise — Saved Scenarios List Page (/app/scenarios/page.tsx)
 * ============================================================================
 * Server Component that reads saved scenarios from Neon Postgres via `/lib/db.ts`
 * and links each entry to `/scenario/[id]`. Nothing is stored on disk.
 */

import Link from "next/link";
import {
  isDatabaseConfigured,
  listScenarios,
  type ScenarioRecord,
} from "@/lib/db";
import { formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";

function getCheapestTotal(scenario: ScenarioRecord): number {
  const { costs } = scenario.result;
  return Math.min(
    costs.onDemandIaaS.total,
    costs.reservedIaaS.total,
    costs.paas.total,
    costs.saas.total,
    costs.onPrem.total
  );
}

export default async function ScenariosListPage() {
  const dbConfigured = isDatabaseConfigured();
  let scenarios: ScenarioRecord[] = [];
  let loadError: string | null = null;

  if (dbConfigured) {
    try {
      scenarios = await listScenarios();
    } catch {
      loadError = "Could not connect to Neon Postgres. Check DATABASE_URL.";
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Saved Scenarios
            </h1>
            <p className="text-xs text-slate-500">
              Persisted in Neon Postgres (stateless, zero local disk storage).
            </p>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              ← New Estimate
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
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {!dbConfigured ? (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-base font-semibold text-amber-900">
              Neon Postgres Not Configured Yet
            </h2>
            <p className="mt-1 text-sm text-amber-800">
              Set{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                DATABASE_URL
              </code>{" "}
              in <code className="font-mono text-xs">.env.local</code> (or
              Vercel Environment Variables) to save and view scenarios.
            </p>
          </section>
        ) : loadError ? (
          <section className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
            {loadError}
          </section>
        ) : scenarios.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-slate-800">
              No saved scenarios yet
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Run an estimate on the home page and click{" "}
              <strong>Save Scenario</strong> to store it in Neon Postgres.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Create First Estimate
            </Link>
          </section>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3 font-semibold">Scenario Name</th>
                    <th className="px-4 py-3 font-semibold">Recommendation</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Cheapest / mo
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Users
                    </th>
                    <th className="px-4 py-3 font-semibold">Saved</th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scenarios.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/scenario/${item.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {item.name}
                        </Link>
                        <div className="font-mono text-[11px] text-slate-400">
                          {item.id}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
                          {item.result.recommendation.serviceModel} ·{" "}
                          {item.result.recommendation.deploymentModel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-emerald-700">
                        {formatInr(getCheapestTotal(item))}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600">
                        {item.workload.users.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {new Date(item.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/scenario/${item.id}`}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
