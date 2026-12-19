"use client";

/**
 * ============================================================================
 * CloudWise — Service-Model Cost Comparison (/components/CostComparisonTable.tsx)
 * ============================================================================
 * Displays all 5 service models ranked by monthly total cost, with a relative
 * cost bar and itemized breakdown (Compute, Storage, Egress, 3-Year TCO,
 * Instances, Utilisation, and Scale-Up Lag).
 */

import { formatInr, formatPercent } from "@/lib/format";
import type { ModelEvaluation } from "@/lib/types";

interface CostComparisonTableProps {
  models: ModelEvaluation[];
}

export default function CostComparisonTable({
  models,
}: CostComparisonTableProps) {
  const maxMonthly = Math.max(
    ...models.map((m) => m.costs.monthlyTotalInr),
    1
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">
          5-Model Cost &amp; Capacity Comparison
        </h2>
        <p className="text-xs text-slate-500">
          Ranked from lowest to highest monthly total cost (INR).
        </p>
      </div>

      {/* Relative Monthly Cost Bars */}
      <div className="mb-6 space-y-3">
        {models.map((model, index) => {
          const widthPct = Math.max(
            4,
            Math.round((model.costs.monthlyTotalInr / maxMonthly) * 100)
          );
          const isBest = index === 0;

          return (
            <div key={model.id}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      isBest
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {model.name}
                  </span>
                  {isBest && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Best Value
                    </span>
                  )}
                </div>
                <span className="font-bold text-slate-900">
                  {formatInr(model.costs.monthlyTotalInr)}/mo
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isBest ? "bg-emerald-500" : "bg-indigo-500/80"
                  }`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Breakdown Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3 font-medium">Service Model</th>
              <th className="px-2 py-2 text-right font-medium">Compute</th>
              <th className="px-2 py-2 text-right font-medium">Storage</th>
              <th className="px-2 py-2 text-right font-medium">Egress</th>
              <th className="px-2 py-2 text-right font-medium">Monthly</th>
              <th className="px-2 py-2 text-right font-medium">3-Yr TCO</th>
              <th className="px-2 py-2 text-right font-medium">Instances</th>
              <th className="pl-2 py-2 text-right font-medium">Avg Util.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {models.map((model, index) => (
              <tr
                key={model.id}
                className={index === 0 ? "bg-emerald-50/40" : ""}
              >
                <td className="py-2.5 pr-3">
                  <div className="font-semibold text-slate-900">
                    {model.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {model.underProvisionedHoursPerDay > 0
                      ? `⚠ ${model.underProvisionedHoursPerDay}h/day scale-up lag`
                      : "No scale-up lag"}
                  </div>
                </td>
                <td className="px-2 py-2.5 text-right text-slate-700">
                  {formatInr(model.costs.computeInr)}
                </td>
                <td className="px-2 py-2.5 text-right text-slate-700">
                  {formatInr(model.costs.storageInr)}
                </td>
                <td className="px-2 py-2.5 text-right text-slate-700">
                  {formatInr(model.costs.transferOutInr)}
                </td>
                <td className="px-2 py-2.5 text-right font-bold text-slate-900">
                  {formatInr(model.costs.monthlyTotalInr)}
                </td>
                <td className="px-2 py-2.5 text-right text-slate-600">
                  {formatInr(model.costs.threeYearTcoInr)}
                </td>
                <td className="px-2 py-2.5 text-right text-slate-700">
                  {model.instanceCapacityRps === null
                    ? "N/A (SaaS)"
                    : model.minActiveInstances === model.peakActiveInstances
                    ? `${model.peakActiveInstances}`
                    : `${model.minActiveInstances}–${model.peakActiveInstances}`}
                </td>
                <td className="pl-2 py-2.5 text-right text-slate-700">
                  {model.instanceCapacityRps === null
                    ? "Managed"
                    : formatPercent(model.averageUtilisation)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
