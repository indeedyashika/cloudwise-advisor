/**
 * ============================================================================
 * CloudWise — Saved Scenarios List Page (/app/scenarios/page.tsx)
 * ============================================================================
 */

import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import {
  isDatabaseConfigured,
  listScenarios,
  type ScenarioRecord,
} from "@/lib/db";
import { formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";

function getCheapestTotal(scenario: ScenarioRecord): number {
  const { costs, mixedIaaS } = scenario.result;
  const totals = [
    costs.onDemandIaaS.total,
    costs.reservedIaaS.total,
    costs.paas.total,
    costs.saas.total,
    costs.onPrem.total,
  ];
  if (mixedIaaS) totals.push(mixedIaaS.total);
  return Math.min(...totals);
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
    <div className="pb-10">
      <AppHeader
        title="CloudWise"
        subtitle="Saved scenarios persisted in Neon Postgres"
      />

      <main className="mx-auto max-w-6xl px-5 pt-4 sm:px-8">
        {!dbConfigured ? (
          <section className="rounded-card bg-peach p-7 shadow-card">
            <h1 className="text-lg font-bold text-ink">
              Neon Postgres Not Configured Yet
            </h1>
            <p className="mt-1.5 text-sm text-ink-soft">
              Set{" "}
              <code className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-xs text-accent">
                DATABASE_URL
              </code>{" "}
              in <code className="font-mono text-xs">.env.local</code> (or
              Vercel Environment Variables) to save and view scenarios.
            </p>
          </section>
        ) : loadError ? (
          <section className="rounded-card bg-danger-tint p-7 text-sm font-semibold text-danger shadow-card">
            {loadError}
          </section>
        ) : scenarios.length === 0 ? (
          <section className="rounded-card bg-surface p-10 text-center shadow-card">
            <h1 className="text-lg font-bold text-ink">
              No saved scenarios yet
            </h1>
            <p className="mt-1.5 text-xs text-muted">
              Run an estimate on the Advisor page and click{" "}
              <strong>Save Scenario</strong> to store it in Neon Postgres.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-full bg-gradient-to-r from-accent to-accent-light px-6 py-2.5 text-xs font-bold text-surface shadow-accent"
            >
              Create First Estimate
            </Link>
          </section>
        ) : (
          <section className="rounded-card bg-surface p-6 shadow-card sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Neon Postgres
                </span>
                <h1 className="mt-2 text-xl font-bold tracking-tight text-ink">
                  Saved Scenarios ({scenarios.length})
                </h1>
              </div>
              <Link
                href="/"
                className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-surface transition hover:bg-ink-soft"
              >
                + New Estimate
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle">
                    <th className="py-3 pr-4 font-semibold">Scenario Name</th>
                    <th className="px-4 py-3 font-semibold">Recommendation</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Cheapest / mo
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Users
                    </th>
                    <th className="px-4 py-3 font-semibold">Saved</th>
                    <th className="pl-4 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {scenarios.map((item) => (
                    <tr
                      key={item.id}
                      className="transition hover:bg-surface-alt"
                    >
                      <td className="py-3.5 pr-4">
                        <Link
                          href={`/scenario/${item.id}`}
                          className="font-bold text-ink hover:text-accent"
                        >
                          {item.name}
                        </Link>
                        <div className="font-mono text-[11px] text-subtle">
                          {item.id}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span className="rounded-full bg-peach px-3 py-1 font-bold text-accent">
                          {item.result.recommendation.serviceModel} ·{" "}
                          {item.result.recommendation.deploymentModel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right text-base font-extrabold tabular-nums text-ink">
                        {formatInr(getCheapestTotal(item))}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-muted">
                        {item.workload.users.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted">
                        {new Date(item.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="pl-4 py-3.5 text-right">
                        <Link
                          href={`/scenario/${item.id}`}
                          className="rounded-full bg-ink px-4 py-1.5 text-xs font-bold text-surface transition hover:bg-accent"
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
