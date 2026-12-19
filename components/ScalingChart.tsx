"use client";

/**
 * ============================================================================
 * CloudWise — 24-Hour Scaling Visualizer (/components/ScalingChart.tsx)
 * ============================================================================
 * Pure CSS/HTML bar chart (zero heavy chart library dependencies) showing
 * hourly RPS demand vs. active effective capacity (at 70% target utilisation).
 * Makes the 1-hour scale-up delay and PaaS's +1 instance/hour rule immediately
 * visible during a live viva demonstration.
 */

import { useState } from "react";
import { formatHour } from "@/lib/format";
import type { ModelEvaluation, ServiceModelId } from "@/lib/types";

interface ScalingChartProps {
  models: ModelEvaluation[];
}

const CHARTABLE_IDS: ServiceModelId[] = [
  "paas",
  "iaas-ondemand",
  "iaas-reserved",
  "on-prem",
];

export default function ScalingChart({ models }: ScalingChartProps) {
  const [selectedId, setSelectedId] = useState<ServiceModelId>("paas");

  const chartableModels = CHARTABLE_IDS.map((id) =>
    models.find((m) => m.id === id)
  ).filter((m): m is ModelEvaluation => Boolean(m));

  const activeModel =
    chartableModels.find((m) => m.id === selectedId) ?? chartableModels[0];

  if (!activeModel) return null;

  const maxRps = Math.max(
    ...activeModel.hourlyProfile.map((p) =>
      Math.max(p.demandRps, p.effectiveCapacityRps)
    ),
    1
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            24-Hour Elastic Scaling Simulation
          </h2>
          <p className="text-xs text-slate-500">
            Compare hourly demand against effective capacity (70% utilisation
            target). Amber bars highlight 1-hour scale-up lag.
          </p>
        </div>

        {/* Model Selector Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {chartableModels.map((model) => {
            const isSelected = model.id === activeModel.id;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => setSelectedId(model.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  isSelected
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {model.id === "iaas-ondemand"
                  ? "IaaS On-Demand"
                  : model.id === "iaas-reserved"
                  ? "IaaS Reserved"
                  : model.id === "paas"
                  ? "PaaS (+1/h)"
                  : "On-Prem"}
              </button>
            );
          })}
        </div>
      </div>

      {/* 24-Hour Vertical Bar Chart */}
      <div className="grid grid-cols-12 sm:grid-cols-[repeat(24,minmax(0,1fr))] gap-1 items-end h-44 pt-4 pb-1 border-b border-slate-200">
        {activeModel.hourlyProfile.map((point) => {
          const capHeight = Math.max(
            6,
            Math.round((point.effectiveCapacityRps / maxRps) * 100)
          );
          const demandHeight = Math.max(
            6,
            Math.round((point.demandRps / maxRps) * 100)
          );

          return (
            <div
              key={point.hour}
              className="group relative flex h-full flex-col items-center justify-end"
              title={`${formatHour(point.hour)} | Demand: ${
                point.demandRps
              } rps | Active: ${point.activeInstances} inst (${Math.round(
                point.effectiveCapacityRps
              )} rps @ 70%) | Needed: ${point.requiredInstances} inst`}
            >
              <div className="relative flex h-full w-full items-end justify-center gap-[2px]">
                {/* Effective Capacity Bar */}
                <div
                  className={`w-1/2 rounded-t transition-all ${
                    point.isUnderProvisioned ? "bg-amber-400" : "bg-indigo-200"
                  }`}
                  style={{ height: `${capHeight}%` }}
                />
                {/* Demand Bar */}
                <div
                  className={`w-1/2 rounded-t transition-all ${
                    point.isUnderProvisioned ? "bg-rose-500" : "bg-indigo-600"
                  }`}
                  style={{ height: `${demandHeight}%` }}
                />
              </div>
              <span className="mt-1 text-[9px] text-slate-400">
                {point.hour % 3 === 0 ? `${point.hour}h` : ""}
              </span>
            </div>
          );
        })}
      </div>

      {/* Legend & Stats */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
            Demand (RPS)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-200" />
            Effective Capacity (70%)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Scale-Up Lag ({activeModel.underProvisionedHoursPerDay}h/day)
          </span>
        </div>
        <div className="font-medium text-slate-700">
          Instances: {activeModel.minActiveInstances} min ·{" "}
          {activeModel.peakActiveInstances} peak ·{" "}
          {activeModel.avgActiveInstances.toFixed(1)} avg
        </div>
      </div>
    </section>
  );
}
