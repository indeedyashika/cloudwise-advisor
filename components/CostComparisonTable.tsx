"use client";

/**
 * ============================================================================
 * CloudWise — Cost Comparison Card (/components/CostComparisonTable.tsx)
 * ============================================================================
 * 1. Top: Recharts BarChart of total monthly cost per option — cheapest bar
 *    solid orange (`var(--cw-accent)`), all others peach (`var(--cw-peach)`),
 *    with a dark tooltip bubble.
 * 2. Bottom: Restyled 6-row breakdown table showing Compute, Storage, and
 *    Transfer as thin stacked progress bars per row.
 */

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui";
import { RATE_CARD } from "@/config/params";
import type { AllModelsCost, OptionCost } from "@/lib/cost";
import { formatInr } from "@/lib/format";
import type { MixedIaaSResult } from "@/lib/mixed";

interface CostComparisonTableProps {
  costs: AllModelsCost;
  mixedIaaS?: MixedIaaSResult;
  dataOnCampus?: boolean;
}

interface CostRow {
  id: string;
  shortLabel: string;
  label: string;
  detail: string;
  cost: OptionCost;
}

function formatAxisInr(value: number): string {
  if (value >= 100_000) return `₹${(value / 100_000).toFixed(1)}L`;
  if (value >= 1_000) return `₹${Math.round(value / 1_000)}k`;
  return `₹${value}`;
}

interface CustomBarTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      label: string;
      total: number;
      isCheapest: boolean;
    };
  }>;
}

function DarkCostTooltip({ active, payload }: CustomBarTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-2xl bg-ink px-3.5 py-2.5 text-xs text-surface shadow-lg">
      <div className="flex items-center gap-2">
        <span className="font-bold">{item.label}</span>
        {item.isCheapest && (
          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-surface">
            Cheapest
          </span>
        )}
      </div>
      <div className="mt-1 text-base font-extrabold tabular-nums">
        {formatInr(item.total)}
        <span className="text-[11px] font-normal text-subtle"> /month</span>
      </div>
    </div>
  );
}

export default function CostComparisonTable({
  costs,
  mixedIaaS,
  dataOnCampus = false,
}: CostComparisonTableProps) {
  const odVmLabel = RATE_CARD.vm[costs.onDemandIaaS.vmSize].label;
  const resVmLabel = RATE_CARD.vm[costs.reservedIaaS.vmSize].label;

  const rows: CostRow[] = [
    {
      id: "onDemandIaaS",
      shortLabel: "On-Demand",
      label: `On-Demand IaaS (${odVmLabel})`,
      detail: "Cheapest VM tier picked automatically",
      cost: costs.onDemandIaaS,
    },
    {
      id: "reservedIaaS",
      shortLabel: "Reserved",
      label: `Reserved IaaS (${resVmLabel})`,
      detail: "40% off · 720 h/month at peak capacity",
      cost: costs.reservedIaaS,
    },
    {
      id: "paas",
      shortLabel: "PaaS",
      label: "PaaS",
      detail: `₹${RATE_CARD.paas.hourlyRateInr}/h · ${RATE_CARD.paas.capacityRps} rps per instance`,
      cost: costs.paas,
    },
    {
      id: "saas",
      shortLabel: "SaaS",
      label: "SaaS",
      detail: `₹${RATE_CARD.saas.monthlyRatePerUserInr}/user/mo · Storage & transfer included`,
      cost: costs.saas,
    },
    {
      id: "onPrem",
      shortLabel: "On-Prem",
      label: "On-Premises",
      detail: `VM Large (${RATE_CARD.onPrem.capacityRps} rps) · 36-mo CapEx + OpEx`,
      cost: costs.onPrem,
    },
  ];

  if (mixedIaaS) {
    const mixedVmLabel = RATE_CARD.vm[mixedIaaS.vmSize].label;
    rows.push({
      id: "mixedIaaS",
      shortLabel: "Mixed",
      label: `Mixed IaaS (${mixedIaaS.reservedCount} Res ${mixedVmLabel} + On-Demand)`,
      detail: mixedIaaS.explanation,
      cost: mixedIaaS,
    });
  }

  const minTotal = Math.min(...rows.map((r) => r.cost.total));
  const chartData = rows.map((r) => ({
    shortLabel: r.shortLabel,
    label: r.label,
    total: r.cost.total,
    isCheapest: r.cost.total === minTotal,
  }));

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            30-Day Billing
          </span>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
            Monthly Cost Comparison
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Cheapest option highlighted in solid orange; stacked bars break down
            compute, storage, and transfer.
          </p>
        </div>

        {/* Stacked Bar Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Compute
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink" />
            Storage
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-subtle" />
            Transfer
          </span>
        </div>
      </div>

      {/* Recharts Total Monthly Cost Bar Chart */}
      <div
        role="figure"
        aria-label="Bar chart comparing 30-day total monthly cost in INR across On-Demand IaaS, Reserved IaaS, PaaS, SaaS, On-Premises, and Mixed IaaS"
        title="Monthly cost comparison across cloud and on-premises options"
        className="mb-6 h-56 w-full min-w-0"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--cw-line)"
              vertical={false}
            />
            <XAxis
              dataKey="shortLabel"
              tick={{ fontSize: 11, fill: "var(--cw-muted)" }}
              axisLine={{ stroke: "var(--cw-line)" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--cw-muted)" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={formatAxisInr}
              width={58}
            />
            <Tooltip
              cursor={{ fill: "var(--cw-canvas)" }}
              content={<DarkCostTooltip />}
            />
            <Bar dataKey="total" radius={[12, 12, 4, 4]} maxBarSize={52}>
              {chartData.map((entry, idx) => (
                <Cell
                  key={`cell-${idx}`}
                  fill={
                    entry.isCheapest ? "var(--cw-accent)" : "var(--cw-peach)"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Restyled Breakdown Table with Thin Stacked Progress Bars */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle">
              <th className="py-2.5 pr-4 font-semibold">Option</th>
              <th className="px-2.5 py-2.5 text-right font-semibold">
                Compute
              </th>
              <th className="px-2.5 py-2.5 text-right font-semibold">
                Storage
              </th>
              <th className="px-2.5 py-2.5 text-right font-semibold">
                Transfer
              </th>
              <th className="pl-2.5 py-2.5 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => {
              const isCheapest = row.cost.total === minTotal;
              const denom = row.cost.total > 0 ? row.cost.total : 1;
              const computePct = Math.round((row.cost.compute / denom) * 100);
              const storagePct = Math.round((row.cost.storage / denom) * 100);
              const transferPct = Math.max(0, 100 - computePct - storagePct);

              return (
                <tr
                  key={row.id}
                  className={
                    isCheapest
                      ? "bg-peach/45"
                      : "transition hover:bg-surface-alt"
                  }
                >
                  <td className="py-3.5 pr-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink">{row.label}</span>
                      {isCheapest && (
                        <span className="rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-surface">
                          Cheapest
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {row.detail}
                    </div>
                    {/* Thin Compute / Storage / Transfer Progress Bar */}
                    <div className="mt-2 flex h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-canvas">
                      {computePct > 0 && (
                        <div
                          className="h-full bg-accent"
                          style={{ width: `${computePct}%` }}
                          title={`Compute: ${computePct}%`}
                        />
                      )}
                      {storagePct > 0 && (
                        <div
                          className="h-full bg-ink"
                          style={{ width: `${storagePct}%` }}
                          title={`Storage: ${storagePct}%`}
                        />
                      )}
                      {transferPct > 0 && row.cost.transfer > 0 && (
                        <div
                          className="h-full bg-subtle"
                          style={{ width: `${transferPct}%` }}
                          title={`Transfer: ${transferPct}%`}
                        />
                      )}
                    </div>
                  </td>
                  <td className="px-2.5 py-3.5 text-right text-xs font-semibold tabular-nums text-ink-soft">
                    {formatInr(row.cost.compute)}
                  </td>
                  <td className="px-2.5 py-3.5 text-right text-xs tabular-nums text-muted">
                    {formatInr(row.cost.storage)}
                  </td>
                  <td className="px-2.5 py-3.5 text-right text-xs tabular-nums text-muted">
                    {formatInr(row.cost.transfer)}
                  </td>
                  <td
                    className={`pl-2.5 py-3.5 text-right text-base font-extrabold tabular-nums ${
                      isCheapest ? "text-accent" : "text-ink"
                    }`}
                  >
                    {formatInr(row.cost.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {dataOnCampus && (
        <p className="mt-4 rounded-inner bg-peach/70 px-4 py-2.5 text-xs font-semibold text-ink-soft">
          <span className="mr-2 inline-block rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-surface">
            Residency
          </span>
          Data must stay on campus: public-cloud options need a private or
          hybrid deployment. On-Premises is the only fully compliant option.
        </p>
      )}
    </Card>
  );
}
