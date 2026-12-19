"use client";

/**
 * ============================================================================
 * CloudWise — Recharts Elasticity Chart (/components/ElasticityChart.tsx)
 * ============================================================================
 * Uses CSS variables defined in `tailwind.config.ts` (`var(--cw-*)`) so zero
 * hex codes are hard-coded in this component.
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
import { Card, PillTabs, StatPill } from "@/components/ui";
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
    <Card>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
            Elasticity
          </span>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-ink">
            24-Hour Scaling &amp; SLA Breach Simulation
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Needed vs. provisioned instances (1-hour scale-up delay) against
            fixed peak provisioning. Red zones highlight SLA breach hours.
          </p>
        </div>

        {/* Reusable PillTabs Tier Switcher */}
        <PillTabs
          ariaLabel="Elasticity capacity tier"
          options={TIER_OPTIONS.map((opt) => ({
            id: opt.id,
            label: opt.label,
          }))}
          value={selectedTier}
          onChange={setSelectedTier}
        />
      </div>

      {/* Big Bold StatPill KPI Row */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatPill
          label="Over-Provisioning Waste"
          value={`${sim.overProvisioningWastePct}%`}
          sublabel={`${sim.elasticInstanceHours} elastic vs ${sim.fixedInstanceHours} fixed inst-h/day`}
        />

        <StatPill
          tone="peach"
          label="Money Saved (Elastic vs Fixed)"
          value={`${formatInr(sim.moneySaved)}/day`}
          sublabel={`${formatInr(
            sim.moneySaved * SCALING_PARAMS.daysPerMonth
          )}/month @ ₹${tier.hourlyPriceInr}/h`}
        />

        <StatPill
          tone={sim.breachHours.length > 0 ? "danger" : "default"}
          label={`SLA Breach Hours (${sim.breachHours.length})`}
          value={
            sim.breachHours.length === 0 ? (
              <span className="text-lg">None (0 breaches)</span>
            ) : (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {sim.breachHours.map((h) => (
                  <span
                    key={h}
                    className="rounded-full bg-danger px-2.5 py-0.5 text-xs font-bold text-surface"
                  >
                    {formatHour(h)}
                  </span>
                ))}
              </div>
            )
          }
        />
      </div>

      {/* Recharts Line Chart */}
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 12, right: 20, left: 0, bottom: 4 }}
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
              label={{
                value: "Instances",
                angle: -90,
                position: "insideLeft",
                style: { fontSize: 11, fill: "var(--cw-subtle)" },
              }}
            />
            <Tooltip
              formatter={(value, name) => [
                `${value ?? 0} instances`,
                String(name ?? ""),
              ]}
              labelFormatter={(label) => `Hour ${label}`}
              contentStyle={{
                borderRadius: "16px",
                borderColor: "var(--cw-line)",
                backgroundColor: "var(--cw-surface)",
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
                  fill="var(--cw-danger-tint)"
                  fillOpacity={0.75}
                />
              );
            })}

            {/* Fixed Peak Provisioning Reference Line */}
            <ReferenceLine
              y={sim.fixed}
              stroke="var(--cw-subtle)"
              strokeDasharray="6 4"
              strokeWidth={2}
              label={{
                value: `Fixed (${sim.fixed})`,
                position: "insideTopRight",
                fill: "var(--cw-muted)",
                fontSize: 11,
              }}
            />

            {/* Needed Instances (Orange Accent) */}
            <Line
              type="stepAfter"
              dataKey="needed"
              name="Needed"
              stroke="var(--cw-accent)"
              strokeWidth={2.5}
              dot={false}
            />

            {/* Provisioned Instances (Black, with red dots on SLA breach hours) */}
            <Line
              type="stepAfter"
              dataKey="provisioned"
              name="Provisioned (1h delay)"
              stroke="var(--cw-ink)"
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
                    fill="var(--cw-danger)"
                    stroke="var(--cw-surface)"
                    strokeWidth={1.5}
                  />
                );
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
