"use client";

/**
 * ============================================================================
 * CloudWise — Saved Scenarios Panel (/components/SavedScenariosPanel.tsx)
 * ============================================================================
 * Displays scenarios persisted in Neon Postgres via `/api/scenarios`.
 * Lets the user reload any saved scenario back into the form or delete it.
 */

import { formatInr } from "@/lib/format";
import type { SavedScenario, WorkloadInput } from "@/lib/types";

interface SavedScenariosPanelProps {
  scenarios: SavedScenario[];
  dbConfigured: boolean;
  isLoading: boolean;
  onLoad: (input: WorkloadInput) => void;
  onDelete: (id: number) => void;
}

export default function SavedScenariosPanel({
  scenarios,
  dbConfigured,
  isLoading,
  onLoad,
  onDelete,
}: SavedScenariosPanelProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          Saved Scenarios (Neon Postgres)
        </h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            dbConfigured
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          {dbConfigured ? "DB Connected" : "Stateless Mode"}
        </span>
      </div>

      {!dbConfigured ? (
        <p className="text-xs leading-relaxed text-slate-500">
          CloudWise is running statelessly. To persist and compare scenarios,
          add your free Neon Postgres <code className="rounded bg-slate-100 px-1">DATABASE_URL</code>{" "}
          to <code className="rounded bg-slate-100 px-1">.env.local</code> (or Vercel Environment Variables).
        </p>
      ) : isLoading ? (
        <p className="text-xs text-slate-500">Loading saved scenarios...</p>
      ) : scenarios.length === 0 ? (
        <p className="text-xs text-slate-500">
          No scenarios saved yet. Click &ldquo;Save Scenario to Neon Postgres&rdquo; to
          store the current workload.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {scenarios.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 py-2.5"
            >
              <button
                type="button"
                onClick={() => onLoad(item.input)}
                className="text-left hover:text-indigo-600"
              >
                <div className="text-xs font-semibold text-slate-800">
                  {item.scenarioName}
                </div>
                <div className="text-[11px] text-slate-500">
                  Best: {item.recommendedModel} ·{" "}
                  {formatInr(item.recommendedMonthlyInr)}/mo ·{" "}
                  {item.input.baseRps}–{item.input.peakRps} rps
                </div>
              </button>

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="rounded-md px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
