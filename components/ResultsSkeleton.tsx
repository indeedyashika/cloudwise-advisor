"use client";

/**
 * ============================================================================
 * CloudWise — Results Skeleton Loader (/components/ResultsSkeleton.tsx)
 * ============================================================================
 * Animated placeholder cards shown while `POST /api/estimate` is in flight.
 */

import { Card } from "@/components/ui";

export default function ResultsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading estimate">
      {/* Row 1: 3 KPI Stat Pills */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-card bg-surface p-5 shadow-card">
            <div className="h-3 w-24 rounded-full bg-canvas" />
            <div className="mt-3 h-8 w-28 rounded-full bg-peach/70" />
            <div className="mt-2 h-3 w-36 rounded-full bg-canvas" />
          </div>
        ))}
      </div>

      {/* Cost Comparison Skeleton */}
      <Card>
        <div className="h-4 w-32 rounded-full bg-peach/70" />
        <div className="mt-3 h-6 w-56 rounded-full bg-canvas" />
        <div className="mt-5 flex h-44 items-end gap-3 px-4">
          {[45, 65, 55, 90, 75, 40].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-2xl bg-peach/70"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
        <div className="mt-6 space-y-3">
          {[0, 1, 2, 3].map((r) => (
            <div key={r} className="h-10 w-full rounded-inner bg-canvas" />
          ))}
        </div>
      </Card>

      {/* Elasticity + Waste Gauge Skeleton */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <div className="h-5 w-48 rounded-full bg-canvas" />
          <div className="mt-5 h-56 w-full rounded-inner bg-canvas" />
        </Card>
        <Card className="flex flex-col items-center justify-center xl:col-span-4">
          <div className="h-36 w-36 rounded-full border-[14px] border-peach" />
          <div className="mt-5 h-16 w-full rounded-inner bg-canvas" />
        </Card>
      </div>
    </div>
  );
}
