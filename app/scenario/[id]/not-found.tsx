/**
 * ============================================================================
 * CloudWise — Friendly 404 Page (/app/scenario/[id]/not-found.tsx)
 * ============================================================================
 */

import Link from "next/link";
import AppHeader from "@/components/AppHeader";

export default function ScenarioNotFound() {
  return (
    <div className="pb-10">
      <AppHeader />
      <main className="mx-auto max-w-md px-5 pt-16">
        <div className="rounded-card bg-surface p-8 text-center shadow-card">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-peach text-base font-extrabold text-accent">
            404
          </div>
          <h1 className="mt-4 text-xl font-bold text-ink">
            Scenario Not Found
          </h1>
          <p className="mt-2 text-sm text-muted">
            We couldn&apos;t find a saved CloudWise scenario with that ID. It
            may have been removed or the link may be invalid.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/scenarios"
              className="rounded-full bg-canvas px-5 py-2.5 text-xs font-bold text-ink transition hover:bg-peach hover:text-accent"
            >
              View Saved Scenarios
            </Link>
            <Link
              href="/"
              className="rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-surface transition hover:bg-ink-soft"
            >
              Run New Estimate
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
