"use client";

/**
 * ============================================================================
 * CloudWise — Recommendation Hero Card (/components/RecommendationBanner.tsx)
 * ============================================================================
 * Built with the reusable `<GradientCard>` primitive.
 */

import { GradientCard } from "@/components/ui";
import type { RecommendationResult } from "@/lib/recommend";

interface RecommendationBannerProps {
  recommendation: RecommendationResult;
}

export default function RecommendationBanner({
  recommendation,
}: RecommendationBannerProps) {
  return (
    <GradientCard>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-surface/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-surface">
            Recommended Architecture
          </span>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div className="rounded-inner bg-surface/15 px-5 py-3 backdrop-blur-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-surface/80">
                Service Model
              </div>
              <div className="mt-0.5 text-3xl font-extrabold tracking-tight">
                {recommendation.serviceModel}
              </div>
            </div>

            <div className="rounded-inner bg-surface/15 px-5 py-3 backdrop-blur-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-surface/80">
                Deployment Model
              </div>
              <div className="mt-0.5 text-3xl font-extrabold tracking-tight">
                {recommendation.deploymentModel}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Input-Driven Reasons */}
      <div className="mt-5 rounded-inner bg-ink/15 p-4 backdrop-blur-sm">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-surface/85">
          Why CloudWise Recommended This
        </h3>
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-surface">
          {recommendation.reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-surface" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>
    </GradientCard>
  );
}
