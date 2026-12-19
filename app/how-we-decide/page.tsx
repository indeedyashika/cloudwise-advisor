/**
 * ============================================================================
 * CloudWise — "How We Decide" Page (/app/how-we-decide/page.tsx)
 * ============================================================================
 * Transparent methodology page rendered directly from:
 *   - `RECOMMENDATION_RULES` (`/lib/recommend.ts`)
 *   - `RATE_CARD`, `SCALING_PARAMS`, `MODEL_ASSUMPTIONS` (`/config/params.ts`)
 *
 * Viva Note:
 *   Because this page imports the exact same rule array and config constants
 *   as the calculation engine, the documentation can never drift out of sync
 *   with the live behavior.
 */

import Link from "next/link";
import {
  MODEL_ASSUMPTIONS,
  RATE_CARD,
  SCALING_PARAMS,
} from "@/config/params";
import { RECOMMENDATION_RULES } from "@/lib/recommend";

export default function HowWeDecidePage() {
  const vmTiers = Object.values(RATE_CARD.vm);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              CloudWise — How We Decide
            </h1>
            <p className="text-xs text-slate-500">
              Decision rules, rate card, sizing formulas, and modeling
              assumptions sourced live from config.
            </p>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              ← Back to Advisor
            </Link>
            <Link
              href="/scenarios"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Saved Scenarios
            </Link>
            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
            >
              /health
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* 1. Decision Rules Array */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            1. Service &amp; Deployment Decision Rules
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Rendered directly from{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              RECOMMENDATION_RULES
            </code>{" "}
            in{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              lib/recommend.ts
            </code>
            .
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Rule ID</th>
                  <th className="px-3 py-2 font-semibold">Condition</th>
                  <th className="px-3 py-2 font-semibold">Effect</th>
                  <th className="pl-3 py-2 font-semibold">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RECOMMENDATION_RULES.map((rule) => (
                  <tr key={rule.id} className="align-top">
                    <td className="py-3 pr-3 font-mono text-xs text-indigo-700">
                      {rule.id}
                    </td>
                    <td className="px-3 py-3 text-xs font-medium text-slate-800">
                      {rule.condition}
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      {rule.effect}
                    </td>
                    <td className="pl-3 py-3 text-xs text-slate-600">
                      {rule.explanation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. Formulas */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            2. Capacity Sizing &amp; Elasticity Formulas
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Parameters loaded from{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              SCALING_PARAMS
            </code>{" "}
            in{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              config/params.ts
            </code>
            .
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl bg-slate-900 p-4 font-mono text-xs text-indigo-200">
              <div className="text-[11px] uppercase tracking-wide text-slate-400">
                Instances Needed (per hour)
              </div>
              <div className="mt-1 text-sm text-white">
                needed[h] = max({SCALING_PARAMS.minInstances}, ceil(rps /
                (capacity × {SCALING_PARAMS.targetUtilisation})))
              </div>
            </div>

            <div className="rounded-xl bg-slate-900 p-4 font-mono text-xs text-indigo-200">
              <div className="text-[11px] uppercase tracking-wide text-slate-400">
                Scale-Up Delay Rule ({SCALING_PARAMS.scaleUpDelayHours}h lag)
              </div>
              <div className="mt-1 text-sm text-white">
                provisioned[h] = needed[h] &gt; needed[h-1] ? needed[h-1] :
                needed[h]
              </div>
            </div>

            <div className="rounded-xl bg-slate-900 p-4 font-mono text-xs text-indigo-200">
              <div className="text-[11px] uppercase tracking-wide text-slate-400">
                Over-Provisioning Waste %
              </div>
              <div className="mt-1 text-sm text-white">
                wastePct = (fixedInstHours − elasticInstHours) / fixedInstHours
                × 100
              </div>
            </div>

            <div className="rounded-xl bg-slate-900 p-4 font-mono text-xs text-indigo-200">
              <div className="text-[11px] uppercase tracking-wide text-slate-400">
                Money Saved (Elastic vs Fixed)
              </div>
              <div className="mt-1 text-sm text-white">
                moneySaved = (fixedInstHours − elasticInstHours) × price/h
              </div>
            </div>
          </div>
        </section>

        {/* 3. Rate Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            3. Rate Card (INR)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Rendered directly from{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              RATE_CARD
            </code>{" "}
            in{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              config/params.ts
            </code>
            .
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {vmTiers.map((vm) => (
              <div
                key={vm.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
              >
                <div className="text-xs font-semibold text-slate-900">
                  {vm.label} (On-Demand)
                </div>
                <div className="mt-1 text-sm font-bold text-indigo-700">
                  ₹{vm.hourlyRateInr}/hour
                </div>
                <div className="text-xs text-slate-500">
                  Capacity: {vm.capacityRps} rps (effective{" "}
                  {Math.round(
                    vm.capacityRps * SCALING_PARAMS.targetUtilisation
                  )}{" "}
                  rps @ 70%)
                </div>
              </div>
            ))}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-900">
                Reserved IaaS
              </div>
              <div className="mt-1 text-sm font-bold text-indigo-700">
                {RATE_CARD.reservedIaaS.discountRate * 100}% off On-Demand
              </div>
              <div className="text-xs text-slate-500">
                Billed {RATE_CARD.reservedIaaS.billedHoursPerMonth} h/month at
                peak instance count
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-900">PaaS</div>
              <div className="mt-1 text-sm font-bold text-indigo-700">
                ₹{RATE_CARD.paas.hourlyRateInr}/hour
              </div>
              <div className="text-xs text-slate-500">
                {RATE_CARD.paas.capacityRps} rps · scales +
                {RATE_CARD.paas.scaleStepInstances} instance at a time
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-900">SaaS</div>
              <div className="mt-1 text-sm font-bold text-indigo-700">
                ₹{RATE_CARD.saas.monthlyRatePerUserInr}/user/month
              </div>
              <div className="text-xs text-slate-500">
                Storage &amp; outbound transfer included
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:col-span-2">
              <div className="text-xs font-semibold text-slate-900">
                On-Premises (VM Large Equivalent)
              </div>
              <div className="mt-1 text-sm font-bold text-indigo-700">
                ₹
                {RATE_CARD.onPrem.hardwareCapexInr.toLocaleString(
                  RATE_CARD.locale
                )}{" "}
                over {RATE_CARD.onPrem.amortizationMonths} months + ₹
                {RATE_CARD.onPrem.monthlyOpexInr.toLocaleString(
                  RATE_CARD.locale
                )}
                /month
              </div>
              <div className="text-xs text-slate-500">
                Capacity: {RATE_CARD.onPrem.capacityRps} rps per server
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-900">
                Storage &amp; Transfer Out
              </div>
              <div className="mt-1 text-sm font-bold text-indigo-700">
                ₹{RATE_CARD.storage.ratePerGbMonthInr}/GB-mo · ₹
                {RATE_CARD.transferOut.ratePerGbInr}/GB out
              </div>
              <div className="text-xs text-slate-500">
                Applied to IaaS, PaaS, and On-Premises
              </div>
            </div>
          </div>
        </section>

        {/* 4. Modeling Assumptions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            4. Modeling Assumptions
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Sourced from{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              MODEL_ASSUMPTIONS
            </code>{" "}
            in{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
              config/params.ts
            </code>
            .
          </p>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {MODEL_ASSUMPTIONS.map((assumption, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span>{assumption}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
