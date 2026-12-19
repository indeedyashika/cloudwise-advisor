/**
 * ============================================================================
 * CloudWise — "How We Decide" Page (/app/how-we-decide/page.tsx)
 * ============================================================================
 * Renders RECOMMENDATION_RULES, RATE_CARD, SCALING_PARAMS, and MODEL_ASSUMPTIONS
 * using the unified CloudWise design tokens (zero hard-coded hex).
 */

import AppHeader from "@/components/AppHeader";
import {
  MODEL_ASSUMPTIONS,
  RATE_CARD,
  SCALING_PARAMS,
} from "@/config/params";
import { RECOMMENDATION_RULES } from "@/lib/recommend";

export default function HowWeDecidePage() {
  const vmTiers = Object.values(RATE_CARD.vm);

  return (
    <div className="pb-10">
      <AppHeader
        title="CloudWise"
        subtitle="Decision rules, rate card, formulas & assumptions"
      />

      <main className="mx-auto max-w-6xl space-y-6 px-5 pt-4 sm:px-8">
        {/* 1. Decision Rules Array */}
        <section className="rounded-card bg-surface p-6 shadow-card sm:p-7">
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
            Rules Engine
          </span>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-ink">
            1. Service &amp; Deployment Decision Rules
          </h1>
          <p className="mt-1 text-xs text-muted">
            Rendered directly from{" "}
            <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
              RECOMMENDATION_RULES
            </code>{" "}
            in{" "}
            <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
              lib/recommend.ts
            </code>
            .
          </p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle">
                  <th className="py-2.5 pr-3 font-semibold">Rule ID</th>
                  <th className="px-3 py-2.5 font-semibold">Condition</th>
                  <th className="px-3 py-2.5 font-semibold">Effect</th>
                  <th className="pl-3 py-2.5 font-semibold">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {RECOMMENDATION_RULES.map((rule) => (
                  <tr key={rule.id} className="align-top">
                    <td className="py-3.5 pr-3 font-mono text-xs font-semibold text-accent">
                      {rule.id}
                    </td>
                    <td className="px-3 py-3.5 text-xs font-semibold text-ink">
                      {rule.condition}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className="rounded-full bg-peach px-2.5 py-1 text-[11px] font-bold text-accent">
                        {rule.effect}
                      </span>
                    </td>
                    <td className="pl-3 py-3.5 text-xs text-muted">
                      {rule.explanation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. Formulas */}
        <section className="rounded-card bg-surface p-6 shadow-card sm:p-7">
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
            Math Model
          </span>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-ink">
            2. Capacity Sizing &amp; Elasticity Formulas
          </h2>
          <p className="mt-1 text-xs text-muted">
            Parameters loaded from{" "}
            <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
              SCALING_PARAMS
            </code>{" "}
            in{" "}
            <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
              config/params.ts
            </code>
            .
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-inner bg-ink p-4 font-mono text-xs text-surface">
              <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-subtle">
                Instances Needed (per hour)
              </div>
              <div className="mt-1.5 text-sm font-semibold">
                needed[h] = max({SCALING_PARAMS.minInstances}, ceil(rps /
                (capacity × {SCALING_PARAMS.targetUtilisation})))
              </div>
            </div>

            <div className="rounded-inner bg-ink p-4 font-mono text-xs text-surface">
              <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-subtle">
                Scale-Up Delay Rule ({SCALING_PARAMS.scaleUpDelayHours}h lag)
              </div>
              <div className="mt-1.5 text-sm font-semibold">
                provisioned[h] = needed[h] &gt; needed[h-1] ? needed[h-1] :
                needed[h]
              </div>
            </div>

            <div className="rounded-inner bg-ink p-4 font-mono text-xs text-surface">
              <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-subtle">
                Over-Provisioning Waste %
              </div>
              <div className="mt-1.5 text-sm font-semibold">
                wastePct = (fixedInstHours − elasticInstHours) / fixedInstHours
                × 100
              </div>
            </div>

            <div className="rounded-inner bg-ink p-4 font-mono text-xs text-surface">
              <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-subtle">
                Money Saved (Elastic vs Fixed)
              </div>
              <div className="mt-1.5 text-sm font-semibold">
                moneySaved = (fixedInstHours − elasticInstHours) × price/h
              </div>
            </div>
          </div>
        </section>

        {/* 3. Rate Card */}
        <section className="rounded-card bg-surface p-6 shadow-card sm:p-7">
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
            Pricing
          </span>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-ink">
            3. Rate Card (INR)
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {vmTiers.map((vm) => (
              <div key={vm.id} className="rounded-inner bg-canvas p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {vm.label} (On-Demand)
                </div>
                <div className="mt-1 text-2xl font-extrabold tabular-nums text-accent">
                  ₹{vm.hourlyRateInr}/h
                </div>
                <div className="mt-1 text-xs text-muted">
                  {vm.capacityRps} rps (effective{" "}
                  {Math.round(
                    vm.capacityRps * SCALING_PARAMS.targetUtilisation
                  )}{" "}
                  rps @ 70%)
                </div>
              </div>
            ))}

            <div className="rounded-inner bg-canvas p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Reserved IaaS
              </div>
              <div className="mt-1 text-2xl font-extrabold text-ink">
                {RATE_CARD.reservedIaaS.discountRate * 100}% off
              </div>
              <div className="mt-1 text-xs text-muted">
                Billed {RATE_CARD.reservedIaaS.billedHoursPerMonth} h/month at
                peak instance count
              </div>
            </div>

            <div className="rounded-inner bg-canvas p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                PaaS
              </div>
              <div className="mt-1 text-2xl font-extrabold tabular-nums text-accent">
                ₹{RATE_CARD.paas.hourlyRateInr}/h
              </div>
              <div className="mt-1 text-xs text-muted">
                {RATE_CARD.paas.capacityRps} rps · scales +
                {RATE_CARD.paas.scaleStepInstances} instance at a time
              </div>
            </div>

            <div className="rounded-inner bg-canvas p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                SaaS
              </div>
              <div className="mt-1 text-2xl font-extrabold tabular-nums text-ink">
                ₹{RATE_CARD.saas.monthlyRatePerUserInr}/user
              </div>
              <div className="mt-1 text-xs text-muted">
                Per month · Storage &amp; outbound transfer included
              </div>
            </div>

            <div className="rounded-inner bg-canvas p-4 sm:col-span-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                On-Premises (VM Large Equivalent)
              </div>
              <div className="mt-1 text-2xl font-extrabold tabular-nums text-ink">
                ₹
                {RATE_CARD.onPrem.hardwareCapexInr.toLocaleString(
                  RATE_CARD.locale
                )}{" "}
                / {RATE_CARD.onPrem.amortizationMonths} mo + ₹
                {RATE_CARD.onPrem.monthlyOpexInr.toLocaleString(
                  RATE_CARD.locale
                )}
                /mo
              </div>
              <div className="mt-1 text-xs text-muted">
                Capacity: {RATE_CARD.onPrem.capacityRps} rps per server
              </div>
            </div>

            <div className="rounded-inner bg-peach/60 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                Storage &amp; Transfer Out
              </div>
              <div className="mt-1 text-2xl font-extrabold tabular-nums text-accent">
                ₹{RATE_CARD.storage.ratePerGbMonthInr} · ₹
                {RATE_CARD.transferOut.ratePerGbInr}
              </div>
              <div className="mt-1 text-xs text-ink-soft">
                ₹{RATE_CARD.storage.ratePerGbMonthInr}/GB-mo storage · ₹
                {RATE_CARD.transferOut.ratePerGbInr}/GB transfer out
              </div>
            </div>
          </div>
        </section>

        {/* 4. Modeling Assumptions */}
        <section className="rounded-card bg-surface p-6 shadow-card sm:p-7">
          <h2 className="text-xl font-bold tracking-tight text-ink">
            4. Modeling Assumptions
          </h2>
          <p className="mt-1 text-xs text-muted">
            Sourced from{" "}
            <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
              MODEL_ASSUMPTIONS
            </code>{" "}
            in{" "}
            <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
              config/params.ts
            </code>
            .
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-soft">
            {MODEL_ASSUMPTIONS.map((assumption, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{assumption}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
