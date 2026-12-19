/**
 * ============================================================================
 * CloudWise — Saved Scenarios Card Grid (/app/scenarios/page.tsx)
 * ============================================================================
 * Renders saved Neon Postgres scenarios as a responsive card grid (each with
 * name, date, and cheapest option pill), plus a geometric SVG empty state.
 */

import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import DeleteScenarioButton from "@/components/DeleteScenarioButton";
import { Card, EmptyIllustration } from "@/components/ui";
import { RATE_CARD } from "@/config/params";
import {
  isDatabaseConfigured,
  isMissingScenariosTableError,
  listScenarios,
  MISSING_TABLE_ERROR_MESSAGE,
  type ScenarioRecord,
} from "@/lib/db";
import { formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getCheapestSummary(scenario: ScenarioRecord): {
  label: string;
  total: number;
} {
  const { costs, mixedIaaS } = scenario.result;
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
  ];
  if (mixedIaaS) {
    candidates.push({
      label: `Mixed IaaS (${mixedIaaS.reservedCount} Res)`,
      total: mixedIaaS.total,
    });
  }
  return candidates.reduce((best, curr) =>
    curr.total < best.total ? curr : best
  );
}

export default async function ScenariosListPage() {
  noStore();
  const dbConfigured = isDatabaseConfigured();
  let scenarios: ScenarioRecord[] = [];
  let loadError: string | null = null;

  if (dbConfigured) {
    try {
      scenarios = await listScenarios();
    } catch (error) {
      loadError = isMissingScenariosTableError(error)
        ? MISSING_TABLE_ERROR_MESSAGE
        : "Could not connect to Neon Postgres. Check DATABASE_URL.";
    }
  }

  return (
    <div className="pb-10">
      <AppHeader
        title="Saved Scenarios"
        subtitle="Persisted workload estimates in Neon Postgres with shareable report links."
      />

      <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-8">
        {!dbConfigured ? (
          <Card className="mx-auto max-w-lg text-center">
            <EmptyIllustration variant="empty" />
            <h2 className="mt-4 text-lg font-extrabold text-ink">
              Neon Postgres Not Configured Yet
            </h2>
            <p className="mt-2 text-sm text-muted">
              Set{" "}
              <code className="rounded-md bg-canvas px-1.5 py-0.5 font-mono text-xs text-accent">
                DATABASE_URL
              </code>{" "}
              in <code className="font-mono text-xs">.env.local</code> (or
              Vercel Environment Variables) to save and browse scenarios.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-surface"
            >
              Back to Advisor
            </Link>
          </Card>
        ) : loadError ? (
          <Card className="bg-danger-tint text-center">
            <p className="text-sm font-bold text-danger">{loadError}</p>
          </Card>
        ) : scenarios.length === 0 ? (
          <Card className="mx-auto max-w-lg text-center">
            <EmptyIllustration variant="empty" />
            <h2 className="mt-4 text-lg font-extrabold text-ink">
              No saved scenarios yet
            </h2>
            <p className="mt-2 text-sm text-muted">
              Run an estimate on the Advisor page and click{" "}
              <strong>Save scenario</strong> to store it here for sharing and
              side-by-side comparison.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex rounded-full bg-gradient-to-r from-accent to-accent-light px-6 py-2.5 text-xs font-bold text-surface shadow-accent transition hover:opacity-95"
            >
              Create First Estimate
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {scenarios.map((item) => {
              const cheapest = getCheapestSummary(item);
              const peakRps = Math.max(...item.workload.hourlyRps, 0);

              return (
                <Card
                  key={item.id}
                  className="flex flex-col justify-between p-6 transition hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full bg-peach px-3 py-1 text-[11px] font-bold text-accent">
                        {cheapest.label}
                      </span>
                      <span className="text-[11px] font-medium text-subtle">
                        {new Date(item.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <Link
                      href={`/scenario/${item.id}`}
                      className="mt-4 block text-lg font-extrabold tracking-tight text-ink hover:text-accent"
                    >
                      {item.name}
                    </Link>

                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="text-3xl font-extrabold tabular-nums text-ink">
                        {formatInr(cheapest.total)}
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        /month
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="rounded-full bg-canvas px-2.5 py-0.5 font-semibold text-ink-soft">
                        {item.result.recommendation.serviceModel} ·{" "}
                        {item.result.recommendation.deploymentModel}
                      </span>
                      <span className="rounded-full bg-canvas px-2.5 py-0.5 font-semibold tabular-nums text-muted">
                        {item.workload.users.toLocaleString("en-IN")} users
                      </span>
                      <span className="rounded-full bg-canvas px-2.5 py-0.5 font-semibold tabular-nums text-muted">
                        {peakRps} peak rps
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                    <DeleteScenarioButton id={item.id} name={item.name} />
                    <Link
                      href={`/scenario/${item.id}`}
                      className="rounded-full bg-ink px-4 py-1.5 text-xs font-bold text-surface transition hover:bg-accent"
                    >
                      Open report →
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
