"use client";

/**
 * ============================================================================
 * CloudWise — Elasticity Card (/components/ElasticityChart.tsx)
 * ============================================================================
 * Step-line ComposedChart of needed vs provisioned vs fixed:
 *   - Fixed = grey shaded area (`var(--cw-line)`)
 *   - Needed = black step line (`var(--cw-ink)`)
 *   - Provisioned = orange step line (`var(--cw-accent)`)
 *   - SLA breach hours highlighted with an orange/peach band and a dark
 *     `"SLA breach"` tooltip bubble.
 *   - `<PillTabs>` to switch capacity tier.
 */

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, PillTabs } from "@/components/ui";
import { RATE_CARD, type VmSize } from "@/config/params";
import {
  simulateElasticity,
  type ElasticityResult,
} from "@/lib/elasticity";
import { formatHour } from "@/lib/format";

type ElasticityTierId = VmSize | "paas";

interface ElasticityChartProps {
  hourlyRps: number[];
  defaultTier: VmSize;
  /** Elasticity payload returned by `POST /api/estimate` for `defaultTier`. */
  initialElasticity?: ElasticityResult;
  /** Optional callback so parent KPI pills & WasteGaugeCard stay synced on tier switch. */
  onSimulationChange?: (sim: ElasticityResult) => void;
}

const TIER_OPTIONS: {
  id: ElasticityTierId;
  label: string;
  capacityRps: number;
  hourlyPriceInr: number;
}[] = [
  {
    id: "small",
    label: `Small (${RATE_CARD.vm.small.capacityRps})`,
    capacityRps: RATE_CARD.vm.small.capacityRps,
    hourlyPriceInr: RATE_CARD.vm.small.hourlyRateInr,
  },
  {
    id: "medium",
    label: `Medium (${RATE_CARD.vm.medium.capacityRps})`,
    capacityRps: RATE_CARD.vm.medium.capacityRps,
    hourlyPriceInr: RATE_CARD.vm.medium.hourlyRateInr,
  },
  {
    id: "large",
    label: `Large (${RATE_CARD.vm.large.capacityRps})`,
    capacityRps: RATE_CARD.vm.large.capacityRps,
    hourlyPriceInr: RATE_CARD.vm.large.hourlyRateInr,
  },
  {
    id: "paas",
    label: `PaaS (${RATE_CARD.paas.capacityRps})`,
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
  fixed: number;
  isBreach: boolean;
}

interface ElasticityTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartDatum }>;
}

function DarkElasticityTooltip({ active, payload }: ElasticityTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-2xl bg-ink px-3.5 py-2.5 text-xs text-surface shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <span className="font-bold">Hour {d.hourLabel}</span>
        {d.isBreach && (
          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-surface">
            SLA breach
          </span>
        )}
      </div>
      <div className="mt-1.5 space-y-0.5 tabular-nums text-surface/90">
        <div>Demand: {d.rps} rps</div>
        <div>Needed: {d.needed} instances</div>
        <div>Provisioned: {d.provisioned} instances</div>
        <div className="text-subtle">Fixed peak: {d.fixed} instances</div>
      </div>
    </div>
  );
}

export default function ElasticityChart({
  hourlyRps,
  defaultTier,
  initialElasticity,
  onSimulationChange,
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

  useEffect(() => {
    onSimulationChange?.(sim);
  }, [sim, onSimulationChange]);

  const breachSet = useMemo(() => new Set(sim.breachHours), [sim.breachHours]);

  const data: ChartDatum[] = useMemo(
    () =>
      sim.needed.map((neededCount, h) => ({
        hourLabel: formatHour(h),
        hour: h,
        rps: hourlyRps[h] ?? 0,
        needed: neededCount,
        provisioned: sim.provisioned[h],
        fixed: sim.fixed,
        isBreach: breachSet.has(h),
      })),
    [sim, hourlyRps, breachSet]
  );

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            Elasticity
          </span>
          <h2 className="mt-2 text-lg font-extrabold tracking-tight text-ink">
            24-Hour Scaling &amp; SLA Breaches
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Fixed grey area vs. needed (black) &amp; provisioned (orange).
            Orange bands mark 1-hour scale-up SLA breaches.
          </p>
        </div>

        <PillTabs
          ariaLabel="Capacity size"
          options={TIER_OPTIONS.map((opt) => ({
            id: opt.id,
            label: opt.label,
          }))}
          value={selectedTier}
          onChange={setSelectedTier}
        />
      </div>

      {/* Recharts ComposedChart */}
      <div
        role="figure"
        aria-label={`24-hour elasticity chart for ${tier.label} showing fixed peak capacity, needed instances, provisioned instances with 1-hour scale-up delay, and ${sim.breachHours.length} SLA breach hours`}
        title={`24-hour elasticity and SLA breach simulation (${tier.label})`}
        className="h-64 w-full min-w-0"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart
            data={data}
            margin={{ top: 10, right: 16, left: -10, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--cw-line)"
              vertical={false}
            />
            <XAxis
              dataKey="hourLabel"
              tick={{ fontSize: 11, fill: "var(--cw-muted)" }}
              axisLine={{ stroke: "var(--cw-line)" }}
              tickLine={false}
              interval={2}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "var(--cw-muted)" }}
              axisLine={false}
              tickLine={false}
              domain={[0, Math.max(sim.fixed + 1, 2)]}
            />
            <Tooltip content={<DarkElasticityTooltip />} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />

            {/* Breach Hours Highlighted with an Orange/Peach Band */}
            {sim.breachHours.map((h) => {
              const startLabel = formatHour(h);
              const endLabel =
                h < data.length - 1 ? formatHour(h + 1) : startLabel;
              return (
                <ReferenceArea
                  key={h}
                  x1={startLabel}
                  x2={endLabel}
                  fill="var(--cw-accent-light)"
                  fillOpacity={0.28}
                />
              );
            })}

            {/* Fixed = Grey Area */}
            <Area
              type="stepAfter"
              dataKey="fixed"
              name="Fixed Peak"
              fill="var(--cw-line)"
              fillOpacity={0.55}
              stroke="var(--cw-subtle)"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />

            {/* Needed = Black Line */}
            <Line
              type="stepAfter"
              dataKey="needed"
              name="Needed"
              stroke="var(--cw-ink)"
              strokeWidth={2.5}
              dot={false}
            />

            {/* Provisioned = Orange Line (dot on SLA breach hours) */}
            <Line
              type="stepAfter"
              dataKey="provisioned"
              name="Provisioned (1h lag)"
              stroke="var(--cw-accent)"
              strokeWidth={2.5}
              dot={(props: {
                cx?: number;
                cy?: number;
                payload?: ChartDatum;
              }) => {
                if (
                  !props.payload?.isBreach ||
                  props.cx == null ||
                  props.cy == null
                ) {
                  return <g key={`empty-${props.payload?.hour ?? 0}`} />;
                }
                return (
                  <circle
                    key={`breach-${props.payload.hour}`}
                    cx={props.cx}
                    cy={props.cy}
                    r={5}
                    fill="var(--cw-accent)"
                    stroke="var(--cw-surface)"
                    strokeWidth={2}
                  />
                );
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Compact Breach Hour Pill List */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-muted">Breach hours:</span>
        {sim.breachHours.length === 0 ? (
          <span className="rounded-full bg-success-tint px-2.5 py-0.5 text-[11px] font-bold text-success">
            None (0 breaches)
          </span>
        ) : (
          sim.breachHours.map((h) => (
            <span
              key={h}
              className="rounded-full bg-peach px-2.5 py-0.5 text-[11px] font-bold text-accent"
            >
              {formatHour(h)}
            </span>
          ))
        )}
      </div>
    </Card>
  );
}
