"use client";

/**
 * ============================================================================
 * CloudWise — 48-Month Break-Even Line Chart (/components/BreakEvenChart.tsx)
 * ============================================================================
 * Plots cumulative 1..48 month spend for On-Premises (up-front hardware CapEx +
 * monthly OpEx + storage + transfer) against the cheapest cloud option, with
 * a clear break-even sentence and reference line.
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
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            48-Month On-Prem vs. Cheapest Cloud Break-Even
          </h2>
          <p className="text-xs text-slate-500">
            Cumulative spend comparing On-Premises ({breakEven.onPremServers}{" "}
            server{breakEven.onPremServers === 1 ? "" : "s"}:{" "}
            {formatInr(breakEven.onPremUpfrontInr)} up-front +{" "}
            {formatInr(breakEven.onPremMonthlyRecurringInr)}/mo) vs.{" "}
            {breakEven.cheapestCloudLabel} (
            {formatInr(breakEven.cheapestCloudMonthlyInr)}/mo).
          </p>
        </div>
      </div>

      {/* Break-Even Outcome Sentence */}
      <div
        className={`mb-5 rounded-xl border px-4 py-3 text-sm font-semibold ${
          breaksEven
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : "border-amber-200 bg-amber-50 text-amber-900"
        }`}
      >
        {breakEven.summarySentence}
      </div>

      {/* Recharts 48-Month Cumulative Line Chart */}
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={breakEven.points}
            margin={{ top: 12, right: 20, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickFormatter={(m) => `M${m}`}
              interval={5}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#64748b" }}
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
                borderRadius: "10px",
                borderColor: "#cbd5e1",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />

            {breakEven.breakEvenMonth !== null && (
              <ReferenceLine
                x={breakEven.breakEvenMonth}
                stroke="#059669"
                strokeDasharray="5 5"
                strokeWidth={2}
                label={{
                  value: `Break-even (M${breakEven.breakEvenMonth})`,
                  position: "insideTopRight",
                  fill: "#047857",
                  fontSize: 11,
                }}
              />
            )}

            <Line
              type="monotone"
              dataKey="onPremCumulative"
              name="On-Premises Cumulative"
              stroke="#0f172a"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="cloudCumulative"
              name={`${breakEven.cheapestCloudLabel} Cumulative`}
              stroke="#4f46e5"
              strokeWidth={2.5}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
