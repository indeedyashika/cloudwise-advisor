"use client";

/**
 * ============================================================================
 * CloudWise — Live Rate Card & Formula Reference (/components/RateCardReference.tsx)
 * ============================================================================
 * Renders all pricing and scaling constants directly from `/config/params.ts`.
 * Serves as an interactive viva proof that no parameters are hardcoded.
 */

import { RATE_CARD, SCALING_PARAMS } from "@/config/params";

export default function RateCardReference() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">
        Rate Card &amp; Sizing Formula
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        Sourced live from <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">/config/params.ts</code>
      </p>

      {/* Formula Box */}
      <div className="mt-3 rounded-xl bg-slate-900 p-3 font-mono text-xs text-indigo-200">
        Instances = max({SCALING_PARAMS.minInstances}, ceil(RPS / (Capacity ×{" "}
        {SCALING_PARAMS.targetUtilisation})))
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-2.5">
          <dt className="font-semibold text-slate-800">IaaS VMs (On-Demand)</dt>
          <dd className="mt-0.5 text-slate-600">
            Small ₹{RATE_CARD.vm.small.hourlyRateInr}/h ({RATE_CARD.vm.small.capacityRps} rps) ·
            Medium ₹{RATE_CARD.vm.medium.hourlyRateInr}/h ({RATE_CARD.vm.medium.capacityRps} rps) ·
            Large ₹{RATE_CARD.vm.large.hourlyRateInr}/h ({RATE_CARD.vm.large.capacityRps} rps)
          </dd>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5">
          <dt className="font-semibold text-slate-800">Reserved IaaS</dt>
          <dd className="mt-0.5 text-slate-600">
            {RATE_CARD.reservedIaaS.discountRate * 100}% off On-Demand, billed{" "}
            {RATE_CARD.reservedIaaS.billedHoursPerMonth} h/month
          </dd>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5">
          <dt className="font-semibold text-slate-800">PaaS</dt>
          <dd className="mt-0.5 text-slate-600">
            ₹{RATE_CARD.paas.hourlyRateInr}/h · {RATE_CARD.paas.capacityRps} rps ·
            scales +{RATE_CARD.paas.scaleStepInstances} instance/hour (delay{" "}
            {SCALING_PARAMS.scaleUpDelayHours}h)
          </dd>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5">
          <dt className="font-semibold text-slate-800">SaaS</dt>
          <dd className="mt-0.5 text-slate-600">
            ₹{RATE_CARD.saas.monthlyRatePerUserInr}/user/month (bundled)
          </dd>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5">
          <dt className="font-semibold text-slate-800">On-Premises</dt>
          <dd className="mt-0.5 text-slate-600">
            VM Large ({RATE_CARD.onPrem.capacityRps} rps) · ₹
            {RATE_CARD.onPrem.hardwareCapexInr.toLocaleString(RATE_CARD.locale)} /{" "}
            {RATE_CARD.onPrem.amortizationMonths} mo + ₹
            {RATE_CARD.onPrem.monthlyOpexInr.toLocaleString(RATE_CARD.locale)}/mo
          </dd>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5">
          <dt className="font-semibold text-slate-800">Storage &amp; Egress</dt>
          <dd className="mt-0.5 text-slate-600">
            Storage ₹{RATE_CARD.storage.ratePerGbMonthInr}/GB-month · Transfer out ₹
            {RATE_CARD.transferOut.ratePerGbInr}/GB
          </dd>
        </div>
      </dl>
    </section>
  );
}
