/**
 * ============================================================================
 * CloudWise — Friendly 404 Page (/app/scenario/[id]/not-found.tsx)
 * ============================================================================
 * Shown whenever `/scenario/[id]` receives an unknown or invalid UUID.
 */

import Link from "next/link";

export default function ScenarioNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-lg font-bold text-rose-600">
          404
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Scenario Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          We couldn&apos;t find a saved CloudWise scenario with that ID. It may
          have been removed or the link may be invalid.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/scenarios"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            View Saved Scenarios
          </Link>
          <Link
            href="/"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Run New Estimate
          </Link>
        </div>
      </div>
    </div>
  );
}
