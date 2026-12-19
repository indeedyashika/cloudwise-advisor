/**
 * ============================================================================
 * CloudWise — "How We Decide" Page (/app/how-we-decide/page.tsx)
 * ============================================================================
 * Renders:
 *   1. Decision rules as rounded cards with an orange index badge
 *   2. Rate card as a clean table card
 *   3. Capacity sizing & elasticity formulas
 *   4. Modeling assumptions from `config/params.ts`
 */

import AppHeader from "@/components/AppHeader";
import { Card } from "@/components/ui";
import {
  MODEL_ASSUMPTIONS,
  RATE_CARD,
  SCALING_PARAMS,
} from "@/config/params";
import { RECOMMENDATION_RULES } from "@/lib/recommend";

export default function HowWeDecidePage() {
  const vmTiers = Object.values(RATE_CARD.vm);

  const rateRows = [
    ...vmTiers.map((vm) => ({
      name: `${vm.label} (On-Demand IaaS)`,
      rate: `₹${vm.hourlyRateInr}/hour`,
      rule: `${vm.capacityRps} rps (${Math.round(
        vm.capacityRps * SCALING_PARAMS.targetUtilisation
      )} rps @ 70% target)`,
    })),
    {
      name: "Reserved IaaS",
      rate: `${RATE_CARD.reservedIaaS.discountRate * 100}% off On-Demand`,
      rule: `Billed ${RATE_CARD.reservedIaaS.billedHoursPerMonth} h/month at peak hourly instance count`,
    },
    {
      name: "PaaS (Managed App Platform)",
      rate: `₹${RATE_CARD.paas.hourlyRateInr}/hour`,
      rule: `${RATE_CARD.paas.capacityRps} rps (${Math.round(
        RATE_CARD.paas.capacityRps * SCALING_PARAMS.targetUtilisation
      )} rps @ 70%) · scales hourly with ${SCALING_PARAMS.scaleUpDelayHours}h scale-up delay`,
    },
    {
      name: "SaaS (Per-User)",
      rate: `₹${RATE_CARD.saas.monthlyRatePerUserInr}/user/month`,
      rule: "Storage & outbound transfer included (₹0 add-on)",
    },
    {
      name: "On-Premises (VM Large Eq.)",
      rate: `₹${RATE_CARD.onPrem.hardwareCapexInr.toLocaleString(
        RATE_CARD.locale
      )} / ${RATE_CARD.onPrem.amortizationMonths} mo + ₹${RATE_CARD.onPrem.monthlyOpexInr.toLocaleString(
        RATE_CARD.locale
      )}/mo`,
      rule: `${RATE_CARD.onPrem.capacityRps} rps per server, peak-sized`,
    },
    {
      name: "Storage",
      rate: `₹${RATE_CARD.storage.ratePerGbMonthInr}/GB-month`,
      rule: "Applied to IaaS, PaaS, and On-Premises",
    },
    {
      name: "Transfer Out (Egress)",
      rate: `₹${RATE_CARD.transferOut.ratePerGbInr}/GB`,
      rule: "Applied to IaaS, PaaS, and On-Premises",
    },
  ];

  return (
    <div className="pb-10">
      <AppHeader
        title="How We Decide"
        subtitle="Transparent decision rules, rate card, sizing formulas, and assumptions sourced live from config."
      />

      <main className="mx-auto max-w-6xl space-y-6 px-5 pt-6 sm:px-8">
        {/* 1. Rules as Rounded Cards with Orange Index Badge */}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
                Rules Engine
              </span>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
                1. Service &amp; Deployment Decision Rules
              </h2>
            </div>
            <span className="text-xs text-muted">
              Rendered live from{" "}
              <code className="rounded-md bg-surface px-1.5 py-0.5 text-ink-soft">
                RECOMMENDATION_RULES
              </code>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {RECOMMENDATION_RULES.map((rule, index) => (
              <Card key={rule.id} className="flex flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-light text-xs font-extrabold text-surface shadow-accent">
                      {index + 1}
                    </span>
                    <span className="rounded-full bg-peach px-3 py-1 text-[11px] font-bold text-accent">
                      {rule.effect}
                    </span>
                  </div>

                  <h3 className="mt-4 text-sm font-bold leading-snug text-ink">
                    {rule.condition}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {rule.explanation}
                  </p>
                </div>

                <div className="mt-4 border-t border-line pt-2.5 font-mono text-[11px] text-subtle">
                  id: {rule.id}
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* 2. Rate Card as a Clean Table Card */}
        <Card>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
                Rate Card
              </span>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
                2. Cloud &amp; On-Premises Pricing (INR)
              </h2>
            </div>
            <span className="text-xs text-muted">
              Sourced from{" "}
              <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
                config/params.ts
              </code>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-wider text-subtle">
                  <th className="py-3 pr-4 font-semibold">Model / Resource</th>
                  <th className="px-4 py-3 font-semibold">Rate (INR)</th>
                  <th className="pl-4 py-3 font-semibold">
                    Capacity &amp; Billing Rule
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rateRows.map((row) => (
                  <tr
                    key={row.name}
                    className="transition hover:bg-surface-alt"
                  >
                    <td className="py-3.5 pr-4 font-bold text-ink">
                      {row.name}
                    </td>
                    <td className="px-4 py-3.5 font-extrabold tabular-nums text-accent whitespace-nowrap">
                      {row.rate}
                    </td>
                    <td className="pl-4 py-3.5 text-xs text-muted">
                      {row.rule}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* 3. Sizing & Elasticity Formulas */}
        <Card>
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            Math Model
          </span>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
            3. Sizing &amp; Elasticity Formulas
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-inner bg-ink p-4 font-mono text-xs text-surface">
              <div className="font-sans text-[10px] font-semibold uppercase tracking-wider text-subtle">
                Instances Needed (per hour)
              </div>
              <div className="mt-1.5 text-sm font-semibold">
                needed[h] = max({SCALING_PARAMS.minInstances}, ceil(rps /
                (capacity × {SCALING_PARAMS.targetUtilisation})))
              </div>
            </div>

            <div className="rounded-inner bg-ink p-4 font-mono text-xs text-surface">
              <div className="font-sans text-[10px] font-semibold uppercase tracking-wider text-subtle">
                Scale-Up Delay Rule ({SCALING_PARAMS.scaleUpDelayHours}h lag)
              </div>
              <div className="mt-1.5 text-sm font-semibold">
                provisioned[h] = needed[h] &gt; needed[h-1] ? needed[h-1] :
                needed[h]
              </div>
            </div>

            <div className="rounded-inner bg-ink p-4 font-mono text-xs text-surface">
              <div className="font-sans text-[10px] font-semibold uppercase tracking-wider text-subtle">
                Over-Provisioning Waste %
              </div>
              <div className="mt-1.5 text-sm font-semibold">
                wastePct = (fixedInstHours − elasticInstHours) / fixedInstHours
                × 100
              </div>
            </div>

            <div className="rounded-inner bg-ink p-4 font-mono text-xs text-surface">
              <div className="font-sans text-[10px] font-semibold uppercase tracking-wider text-subtle">
                Money Saved (Elastic vs Fixed)
              </div>
              <div className="mt-1.5 text-sm font-semibold">
                moneySaved = (fixedInstHours − elasticInstHours) × price/h
              </div>
            </div>
          </div>
        </Card>

        {/* 4. Modeling Assumptions */}
        <Card>
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            Assumptions
          </span>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
            4. Core Modeling Assumptions
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-soft">
            {MODEL_ASSUMPTIONS.map((assumption, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{assumption}</span>
              </li>
            ))}
          </ul>
        </Card>
      </main>
    </div>
  );
}
