"use client";

/**
 * ============================================================================
 * CloudWise — 30-Day Cost Comparison Table (/components/CostComparisonTable.tsx)
 * ============================================================================
 * White 28px-radius card displaying all 6 options (including Mixed IaaS) with
 * peach highlight + orange badge on the cheapest row and tabular bold totals.
 */

import { Card } from "@/components/ui";
import { RATE_CARD } from "@/config/params";
import type { AllModelsCost, OptionCost } from "@/lib/cost";
import { formatInr } from "@/lib/format";
import type { MixedIaaSResult } from "@/lib/mixed";

interface CostComparisonTableProps {
  costs: AllModelsCost;
  mixedIaaS?: MixedIaaSResult;
}

interface CostRow {
  id: string;
  label: string;
  detail: string;
  cost: OptionCost;
}

export default function CostComparisonTable({
  costs,
  mixedIaaS,
}: CostComparisonTableProps) {
  const odVmLabel = RATE_CARD.vm[costs.onDemandIaaS.vmSize].label;
  const resVmLabel = RATE_CARD.vm[costs.reservedIaaS.vmSize].label;

  const rows: CostRow[] = [
    {
      id: "onDemandIaaS",
      label: `On-Demand IaaS (${odVmLabel})`,
      detail: "Cheapest VM tier picked automatically",
      cost: costs.onDemandIaaS,
    },
    {
      id: "reservedIaaS",
      label: `Reserved IaaS (${resVmLabel})`,
      detail: "40% off · 720 h/month at peak capacity",
      cost: costs.reservedIaaS,
    },
    {
      id: "paas",
      label: "PaaS",
      detail: `₹${RATE_CARD.paas.hourlyRateInr}/h · ${RATE_CARD.paas.capacityRps} rps per instance`,
      cost: costs.paas,
    },
    {
      id: "saas",
      label: "SaaS",
      detail: `₹${RATE_CARD.saas.monthlyRatePerUserInr}/user/mo · Storage & transfer included`,
      cost: costs.saas,
    },
    {
      id: "onPrem",
      label: "On-Premises",
      detail: `VM Large (${RATE_CARD.onPrem.capacityRps} rps) · 36-mo CapEx + OpEx`,
      cost: costs.onPrem,
    },
  ];

  if (mixedIaaS) {
    const mixedVmLabel = RATE_CARD.vm[mixedIaaS.vmSize].label;
    rows.push({
      id: "mixedIaaS",
      label: `Mixed IaaS (${mixedIaaS.reservedCount} Reserved ${mixedVmLabel} + On-Demand)`,
      detail: mixedIaaS.explanation,
      cost: mixedIaaS,
    });
  }

  const minTotal = Math.min(...rows.map((r) => r.cost.total));
  const cheapestRow = rows.find((r) => r.cost.total === minTotal) ?? rows[0];

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
            30-Day Billing
          </span>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-ink">
            Monthly Cost Comparison
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Compute + storage (₹{RATE_CARD.storage.ratePerGbMonthInr}/GB) +
            outbound transfer (₹{RATE_CARD.transferOut.ratePerGbInr}/GB).
          </p>
        </div>

        {/* Big Bold Lowest Cost Callout */}
        <div className="rounded-inner bg-canvas px-4 py-2.5 text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Lowest Monthly Total
          </div>
          <div className="text-2xl font-extrabold tabular-nums text-accent">
            {formatInr(cheapestRow.cost.total)}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle">
              <th className="py-3 pr-4 font-semibold">Option</th>
              <th className="px-3 py-3 text-right font-semibold">Compute</th>
              <th className="px-3 py-3 text-right font-semibold">Storage</th>
              <th className="px-3 py-3 text-right font-semibold">Transfer</th>
              <th className="pl-3 py-3 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => {
              const isCheapest = row.cost.total === minTotal;
              return (
                <tr
                  key={row.id}
                  className={
                    isCheapest
                      ? "bg-peach/55"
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
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-ink-soft">
                    {formatInr(row.cost.compute)}
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-muted">
                    {formatInr(row.cost.storage)}
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-muted">
                    {formatInr(row.cost.transfer)}
                  </td>
                  <td
                    className={`pl-3 py-3.5 text-right text-base font-extrabold tabular-nums ${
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
    </Card>
  );
}
