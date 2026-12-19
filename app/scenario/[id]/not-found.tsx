/**
 * ============================================================================
 * CloudWise — Friendly 404 Page (/app/scenario/[id]/not-found.tsx)
 * ============================================================================
 * Uses the geometric SVG `<EmptyIllustration variant="not-found" />`.
 */

import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import { Card, EmptyIllustration } from "@/components/ui";

export default function ScenarioNotFound() {
  return (
    <div className="pb-10">
      <AppHeader
        title="Scenario Not Found"
        subtitle="The requested CloudWise scenario ID does not exist."
      />
      <main className="mx-auto max-w-md px-5 pt-10">
        <Card className="text-center">
          <EmptyIllustration variant="not-found" />
          <span className="mt-4 inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            Error 404
          </span>
          <h2 className="mt-3 text-xl font-extrabold text-ink">
            We couldn&apos;t find that scenario
          </h2>
          <p className="mt-2 text-sm text-muted">
            It may have been removed or the shareable UUID link may be
            incorrect.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/scenarios"
              className="rounded-full bg-canvas px-5 py-2.5 text-xs font-bold text-ink transition hover:bg-peach hover:text-accent"
            >
              Saved Scenarios
            </Link>
            <Link
              href="/"
              className="rounded-full bg-gradient-to-r from-accent to-accent-light px-5 py-2.5 text-xs font-bold text-surface shadow-accent transition hover:opacity-95"
            >
              Run New Estimate
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
