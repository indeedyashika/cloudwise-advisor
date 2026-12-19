"use client";

/**
 * ============================================================================
 * CloudWise — 30-Day Cost Comparison Table (/components/CostComparisonTable.tsx)
 * ============================================================================
 * Renders compute, storage, transfer, and total monthly cost (INR) for all 5
 * options returned by `/lib/cost.ts`, highlighting the cheapest option.
 */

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
      detail: `Cheapest VM tier picked automatically`,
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

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">
          30-Day Monthly Cost Comparison
        </h2>
        <p className="text-xs text-slate-500">
          Itemized compute, storage (₹{RATE_CARD.storage.ratePerGbMonthInr}/GB),
          and outbound transfer (₹{RATE_CARD.transferOut.ratePerGbInr}/GB) in INR.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th className="py-2.5 pr-4 font-semibold">Option</th>
              <th className="px-3 py-2.5 text-right font-semibold">Compute</th>
              <th className="px-3 py-2.5 text-right font-semibold">Storage</th>
              <th className="px-3 py-2.5 text-right font-semibold">Transfer</th>
              <th className="pl-3 py-2.5 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => {
              const isCheapest = row.cost.total === minTotal;
              return (
                <tr
                  key={row.id}
                  className={
                    isCheapest
                      ? "bg-emerald-50/70 font-medium"
                      : "hover:bg-slate-50/60"
                  }
                >
                  <td className="py-3 pr-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {row.label}
                      </span>
                      {isCheapest && (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Cheapest
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">{row.detail}</div>
                  </td>
                  <td className="px-3 py-3 text-right text-slate-700">
                    {formatInr(row.cost.compute)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-700">
                    {formatInr(row.cost.storage)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-700">
                    {formatInr(row.cost.transfer)}
                  </td>
                  <td
                    className={`pl-3 py-3 text-right font-bold ${
                      isCheapest ? "text-emerald-700" : "text-slate-900"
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
    </section>
  );
}
