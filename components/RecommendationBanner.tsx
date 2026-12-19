"use client";

/**
 * ============================================================================
 * CloudWise — Recommendation Hero Banner (/components/RecommendationBanner.tsx)
 * ============================================================================
 * Highlights the #1 most cost-effective service model, key savings metrics,
 * and any 1-hour scale-up delay advisory.
 */

import { formatInr } from "@/lib/format";
import type { AdvisorReport } from "@/lib/types";

interface RecommendationBannerProps {
  report: AdvisorReport;
}

export default function RecommendationBanner({
  report,
}: RecommendationBannerProps) {
  const { recommended, runnerUp } = report;

  return (
    <section className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-6 text-white shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-100">
            Recommended Service Model
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight">
            {recommended.name}
          </h2>
          <p className="mt-1 text-sm text-indigo-100">{recommended.tagline}</p>
          <p className="mt-3 text-sm leading-relaxed text-white/95">
            {report.summaryReason}
          </p>
        </div>

        <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm min-w-[200px]">
          <div className="text-xs uppercase tracking-wide text-indigo-200">
            Estimated Monthly Cost
          </div>
          <div className="mt-1 text-3xl font-extrabold">
            {formatInr(recommended.costs.monthlyTotalInr)}
          </div>
          <div className="mt-2 space-y-1 text-xs text-indigo-100">
            <div>3-Year TCO: {formatInr(recommended.costs.threeYearTcoInr)}</div>
            <div>
              Saves {formatInr(report.monthlySavingsVsRunnerUpInr)}/mo vs{" "}
              {runnerUp.name}
            </div>
          </div>
        </div>
      </div>

      {/* Scaling Advisory Strip */}
      <div className="mt-4 rounded-xl bg-black/20 px-4 py-2.5 text-xs text-indigo-100">
        <strong className="font-semibold text-white">Scaling Advisory: </strong>
        {report.scalingAdvisory}
      </div>
    </section>
  );
}
