"use client";

/**
 * ============================================================================
 * CloudWise — Circular Waste Gauge Card (/components/WasteGaugeCard.tsx)
 * ============================================================================
 * Pure SVG donut gauge displaying `overProvisioningWastePct%` with money
 * saved per day and per month below. Uses `var(--cw-*)` tokens only.
 */

import { Card } from "@/components/ui";
import { SCALING_PARAMS } from "@/config/params";
import type { ElasticityResult } from "@/lib/elasticity";
import { formatInr } from "@/lib/format";

interface WasteGaugeCardProps {
  elasticity: ElasticityResult;
}

export default function WasteGaugeCard({ elasticity }: WasteGaugeCardProps) {
  const pct = Math.max(0, Math.min(100, elasticity.overProvisioningWastePct));
  const radius = 56;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);
  const monthlySaved = elasticity.moneySaved * SCALING_PARAMS.daysPerMonth;

  return (
    <Card className="flex flex-col items-center justify-between text-center">
      <div className="w-full text-left">
        <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
          Waste Gauge
        </span>
        <h2 className="mt-2 text-lg font-extrabold tracking-tight text-ink">
          Over-Provisioning Waste
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          Fixed peak capacity wasted vs. elastic scaling
        </p>
      </div>

      {/* Circular SVG Donut Gauge */}
      <div className="relative my-5 flex h-40 w-40 items-center justify-center">
        <svg
          viewBox="0 0 140 140"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label={`Over-provisioning waste ${pct}%`}
        >
          {/* Peach Track */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="var(--cw-peach)"
            strokeWidth={strokeWidth}
          />
          {/* Orange Progress Arc */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="var(--cw-accent)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tabular-nums text-ink">
            {pct}%
          </span>
          <span className="text-[11px] font-semibold text-muted">
            idle fixed
          </span>
        </div>
      </div>

      {/* Money Saved Below */}
      <div className="w-full rounded-inner bg-peach/75 px-4 py-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
          Money Saved (Elastic)
        </div>
        <div className="mt-0.5 text-2xl font-extrabold tabular-nums text-ink">
          {formatInr(elasticity.moneySaved)}
          <span className="text-xs font-semibold text-muted"> /day</span>
        </div>
        <div className="mt-0.5 text-xs font-semibold text-accent">
          {formatInr(monthlySaved)} / 30-day month
        </div>
      </div>
    </Card>
  );
}
