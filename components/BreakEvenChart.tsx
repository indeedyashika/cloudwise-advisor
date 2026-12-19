"use client";

/**
 * ============================================================================
 * CloudWise — 48-Month Break-Even Line Chart (/components/BreakEvenChart.tsx)
 * ============================================================================
 * Restyled with 28px white cards, peach/orange accents, and `var(--cw-*)`
 * CSS variables for all Recharts SVG strokes and labels.
 */

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui";
import type { BreakEvenResult } from "@/lib/breakeven";
import { formatInr } from "@/lib/format";

interface BreakEvenChartProps {
  breakEven: BreakEvenResult;
}

/** Compact INR axis formatter (e.g. ₹2.4L, ₹12L, ₹50k). */
function formatAxisInr(value: number): string {
  if (value >= 100_000) {
    return `₹${(value / 100_000).toFixed(1)}L`;
  }
  if (value >= 1_000) {
    return `₹${Math.round(value / 1_000)}k`;
  }
  return `₹${value}`;
}

export default function BreakEvenChart({ breakEven }: BreakEvenChartProps) {
  const breaksEven = breakEven.breakEvenMonth !== null;

  return (
    <Card>
      <div className="mb-4">
        <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
          48-Month TCO
        </span>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-ink">
          On-Prem vs. Cheapest Cloud Break-Even
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          Cumulative spend comparing On-Premises ({breakEven.onPremServers}{" "}
          server{breakEven.onPremServers === 1 ? "" : "s"}:{" "}
          {formatInr(breakEven.onPremUpfrontInr)} up-front +{" "}
          {formatInr(breakEven.onPremMonthlyRecurringInr)}/mo) vs.{" "}
          {breakEven.cheapestCloudLabel} (
          {formatInr(breakEven.cheapestCloudMonthlyInr)}/mo).
        </p>
      </div>

      {/* Break-Even Outcome Callout */}
      <div
        className={`mb-5 rounded-inner px-4 py-3 text-sm font-bold ${
          breaksEven
            ? "bg-success-tint text-success"
            : "bg-peach text-accent"
        }`}
      >
        {breakEven.summarySentence}
      </div>

      {/* Recharts 48-Month Cumulative Line Chart */}
      <div
        role="figure"
        aria-label={`48-month cumulative break-even line chart comparing On-Premises against ${breakEven.cheapestCloudLabel}. ${breakEven.summarySentence}`}
        title="48-month On-Premises vs cheapest cloud cumulative cost break-even"
        className="h-72 w-full min-w-0"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart
            data={breakEven.points}
            margin={{ top: 12, right: 20, left: 8, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--cw-line)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: "var(--cw-muted)" }}
              axisLine={{ stroke: "var(--cw-line)" }}
              tickLine={false}
              tickFormatter={(m) => `M${m}`}
              interval={5}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--cw-muted)" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={formatAxisInr}
              width={64}
            />
            <Tooltip
              formatter={(value, name) => [
                formatInr(Number(value ?? 0)),
                String(name ?? ""),
              ]}
              labelFormatter={(m) => `Month ${m}`}
              contentStyle={{
                borderRadius: "16px",
                borderColor: "var(--cw-line)",
                backgroundColor: "var(--cw-surface)",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />

            {breakEven.breakEvenMonth !== null && (
              <ReferenceLine
                x={breakEven.breakEvenMonth}
                stroke="var(--cw-success)"
                strokeDasharray="5 5"
                strokeWidth={2}
                label={{
                  value: `Break-even (M${breakEven.breakEvenMonth})`,
                  position: "insideTopRight",
                  fill: "var(--cw-success)",
                  fontSize: 11,
                }}
              />
            )}

            <Line
              type="monotone"
              dataKey="onPremCumulative"
              name="On-Premises Cumulative"
              stroke="var(--cw-ink)"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="cloudCumulative"
              name={`${breakEven.cheapestCloudLabel} Cumulative`}
              stroke="var(--cw-accent)"
              strokeWidth={2.5}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
