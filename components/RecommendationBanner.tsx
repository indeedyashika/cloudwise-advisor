"use client";

/**
 * ============================================================================
 * CloudWise — Recommendation Banner (/components/RecommendationBanner.tsx)
 * ============================================================================
 * Displays the pure rule-based recommendation from `/lib/recommend.ts`:
 *   - Recommended Service Model (IaaS / PaaS / SaaS)
 *   - Recommended Deployment Model (Public / Private / Hybrid / Community)
 *   - Input-specific reasons explaining why each model was chosen
 */

import type { RecommendationResult } from "@/lib/recommend";

interface RecommendationBannerProps {
  recommendation: RecommendationResult;
}

export default function RecommendationBanner({
  recommendation,
}: RecommendationBannerProps) {
  return (
    <section className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-6 text-white shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-100">
            Architecture Recommendation
          </span>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
              <div className="text-[11px] uppercase tracking-wide text-indigo-200">
                Service Model
              </div>
              <div className="text-2xl font-extrabold">
                {recommendation.serviceModel}
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
              <div className="text-[11px] uppercase tracking-wide text-indigo-200">
                Deployment Model
              </div>
              <div className="text-2xl font-extrabold">
                {recommendation.deploymentModel}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Input-Driven Reasons */}
      <div className="mt-4 rounded-xl bg-black/20 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-200">
          Why CloudWise Recommended This
        </h3>
        <ul className="mt-2 space-y-1.5 text-sm text-white/95">
          {recommendation.reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
