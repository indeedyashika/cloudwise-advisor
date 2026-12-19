"use client";

/**
 * ============================================================================
 * CloudWise — Recommendation Insights Card (/components/RecommendationBanner.tsx)
 * ============================================================================
 * Orange gradient `<GradientCard>` ("Optimization Insights" style) displaying
 * the Service Model, Deployment Model, and input-driven reasons as rounded
 * white sub-cards.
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
            Optimization Insights
          </span>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-surface">
            Recommended Cloud Architecture
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-full bg-surface px-4 py-1.5 text-xs font-extrabold text-ink shadow-sm">
            Service: {recommendation.serviceModel}
          </div>
          <div className="rounded-full bg-ink px-4 py-1.5 text-xs font-extrabold text-surface shadow-sm">
            Deployment: {recommendation.deploymentModel}
          </div>
        </div>
      </div>

      {/* Reasons as Rounded White Sub-Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {recommendation.reasons.map((reason, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 rounded-inner bg-surface p-4 text-ink shadow-sm"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-peach text-xs font-extrabold text-accent">
              {idx + 1}
            </span>
            <p className="text-xs font-medium leading-relaxed text-ink-soft">
              {reason}
            </p>
          </div>
        ))}
      </div>
    </GradientCard>
  );
}
