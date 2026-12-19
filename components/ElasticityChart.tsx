"use client";

/**
 * ============================================================================
 * CloudWise — Recharts Elasticity Chart (/components/ElasticityChart.tsx)
 * ============================================================================
 * Visualizes 24-hour elasticity from `/lib/elasticity.ts` using Recharts:
 *   - `needed` instances (indigo line)
 *   - `provisioned` instances after 1-hour scale-up delay (emerald line)
 *   - `fixed` peak provisioning reference line (slate dashed)
 *   - SLA breach hours highlighted in red (red shaded bands + red dots)
 *
 * Also displays Over-Provisioning Waste %, Money Saved, and Breach Hour list.
 */

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RATE_CARD, SCALING_PARAMS, type VmSize } from "@/config/params";
import {
  simulateElasticity,
  type ElasticityResult,
} from "@/lib/elasticity";
import { formatHour, formatInr } from "@/lib/format";

type ElasticityTierId = VmSize | "paas";

interface ElasticityChartProps {
  hourlyRps: number[];
  defaultTier: VmSize;
  /** Elasticity payload returned by `POST /api/estimate` for `defaultTier`. */
  initialElasticity?: ElasticityResult;
}

const TIER_OPTIONS: {
  id: ElasticityTierId;
  label: string;
  capacityRps: number;
  hourlyPriceInr: number;
}[] = [
  {
    id: "small",
    label: `${RATE_CARD.vm.small.label} (${RATE_CARD.vm.small.capacityRps} rps)`,
    capacityRps: RATE_CARD.vm.small.capacityRps,
    hourlyPriceInr: RATE_CARD.vm.small.hourlyRateInr,
  },
  {
    id: "medium",
    label: `${RATE_CARD.vm.medium.label} (${RATE_CARD.vm.medium.capacityRps} rps)`,
    capacityRps: RATE_CARD.vm.medium.capacityRps,
    hourlyPriceInr: RATE_CARD.vm.medium.hourlyRateInr,
  },
  {
    id: "large",
    label: `${RATE_CARD.vm.large.label} (${RATE_CARD.vm.large.capacityRps} rps)`,
    capacityRps: RATE_CARD.vm.large.capacityRps,
    hourlyPriceInr: RATE_CARD.vm.large.hourlyRateInr,
  },
  {
    id: "paas",
    label: `PaaS (${RATE_CARD.paas.capacityRps} rps)`,
    capacityRps: RATE_CARD.paas.capacityRps,
    hourlyPriceInr: RATE_CARD.paas.hourlyRateInr,
  },
];

interface ChartDatum {
  hourLabel: string;
  hour: number;
  rps: number;
  needed: number;
  provisioned: number;
  isBreach: boolean;
}

export default function ElasticityChart({
  hourlyRps,
  defaultTier,
  initialElasticity,
}: ElasticityChartProps) {
  const [selectedTier, setSelectedTier] =
    useState<ElasticityTierId>(defaultTier);

  const tier =
    TIER_OPTIONS.find((t) => t.id === selectedTier) ?? TIER_OPTIONS[0];

  const sim = useMemo(() => {
    if (initialElasticity && selectedTier === defaultTier) {
      return initialElasticity;
    }
    return simulateElasticity(hourlyRps, tier.capacityRps, tier.hourlyPriceInr);
  }, [
    initialElasticity,
    selectedTier,
    defaultTier,
    hourlyRps,
    tier.capacityRps,
    tier.hourlyPriceInr,
  ]);

  const breachSet = useMemo(() => new Set(sim.breachHours), [sim.breachHours]);

  const data: ChartDatum[] = useMemo(
    () =>
      sim.needed.map((neededCount, h) => ({
        hourLabel: formatHour(h),
        hour: h,
        rps: hourlyRps[h] ?? 0,
        needed: neededCount,
        provisioned: sim.provisioned[h],
        isBreach: breachSet.has(h),
      })),
    [sim, hourlyRps, breachSet]
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            24-Hour Elasticity &amp; SLA Breach Simulation
          </h2>
          <p className="text-xs text-slate-500">
            Needed vs. provisioned instances (1-hour scale-up delay) against
            fixed peak provisioning. Red zones mark SLA breach hours.
          </p>
        </div>

        {/* Tier Selector */}
        <div className="flex flex-wrap gap-1.5">
          {TIER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedTier(opt.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                opt.id === selectedTier
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-xs font-medium text-slate-500">
            Over-Provisioning Waste
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {sim.overProvisioningWastePct}%
          </div>
          <div className="text-[11px] text-slate-500">
            {sim.elasticInstanceHours} elastic vs {sim.fixedInstanceHours} fixed
            inst-h/day
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
          <div className="text-xs font-medium text-emerald-700">
            Money Saved (Elastic vs Fixed)
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-800">
            {formatInr(sim.moneySaved)}/day
          </div>
          <div className="text-[11px] text-emerald-700">
            {formatInr(sim.moneySaved * SCALING_PARAMS.daysPerMonth)}/month @ ₹
            {tier.hourlyPriceInr}/h
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 ${
            sim.breachHours.length > 0
              ? "border-rose-200 bg-rose-50/70"
              : "border-emerald-200 bg-emerald-50/60"
          }`}
        >
          <div
            className={`text-xs font-medium ${
              sim.breachHours.length > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            SLA Breach Hours ({sim.breachHours.length})
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {sim.breachHours.length === 0 ? (
              <span className="text-sm font-semibold text-emerald-800">
                None (0 breaches)
              </span>
            ) : (
              sim.breachHours.map((h) => (
                <span
                  key={h}
                  className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white"
                >
                  {formatHour(h)}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recharts Line Chart */}
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 12, right: 20, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="hourLabel"
              tick={{ fontSize: 11, fill: "#64748b" }}
              interval={2}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#64748b" }}
              domain={[0, Math.max(sim.fixed + 1, 2)]}
              label={{
                value: "Instances",
                angle: -90,
                position: "insideLeft",
                style: { fontSize: 11, fill: "#64748b" },
              }}
            />
            <Tooltip
              formatter={(value, name) => [
                `${value ?? 0} instances`,
                String(name ?? ""),
              ]}
              labelFormatter={(label) => `Hour ${label}`}
              contentStyle={{
                borderRadius: "10px",
                borderColor: "#cbd5e1",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />

            {/* Highlight SLA Breach Hours in Red */}
            {sim.breachHours.map((h) => {
              const startLabel = formatHour(h);
              const endLabel =
                h < data.length - 1 ? formatHour(h + 1) : startLabel;
              return (
                <ReferenceArea
                  key={h}
                  x1={startLabel}
                  x2={endLabel}
                  fill="#fecdd3"
                  fillOpacity={0.55}
                />
              );
            })}

            {/* Fixed Peak Provisioning Reference Line */}
            <ReferenceLine
              y={sim.fixed}
              stroke="#475569"
              strokeDasharray="6 4"
              strokeWidth={2}
              label={{
                value: `Fixed (${sim.fixed})`,
                position: "insideTopRight",
                fill: "#334155",
                fontSize: 11,
              }}
            />

            {/* Needed Instances */}
            <Line
              type="stepAfter"
              dataKey="needed"
              name="Needed"
              stroke="#4f46e5"
              strokeWidth={2.5}
              dot={false}
            />

            {/* Provisioned Instances (red dot on SLA breach hours) */}
            <Line
              type="stepAfter"
              dataKey="provisioned"
              name="Provisioned (1h delay)"
              stroke="#059669"
              strokeWidth={2.5}
              dot={(props: {
                cx?: number;
                cy?: number;
                payload?: ChartDatum;
              }) => {
                if (!props.payload?.isBreach || props.cx == null || props.cy == null) {
                  return <g key={`empty-${props.payload?.hour ?? 0}`} />;
                }
                return (
                  <circle
                    key={`breach-${props.payload.hour}`}
                    cx={props.cx}
                    cy={props.cy}
                    r={5}
                    fill="#e11d48"
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                );
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
