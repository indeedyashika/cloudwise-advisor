"use client";

/**
 * ============================================================================
 * CloudWise — Live Rate Card & Formula Reference (/components/RateCardReference.tsx)
 * ============================================================================
 * Renders all pricing and scaling constants directly from `/config/params.ts`.
 */

import { RATE_CARD, SCALING_PARAMS } from "@/config/params";

export default function RateCardReference() {
  return (
    <section className="rounded-card bg-surface p-6 shadow-card sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-ink">
            Rate Card &amp; Sizing Formula
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Sourced live from{" "}
            <code className="rounded-md bg-canvas px-1.5 py-0.5 text-ink-soft">
              /config/params.ts
            </code>
          </p>
        </div>
        <div className="rounded-full bg-ink px-4 py-1.5 font-mono text-xs font-semibold text-surface">
          Instances = max({SCALING_PARAMS.minInstances}, ceil(RPS / (Capacity ×{" "}
          {SCALING_PARAMS.targetUtilisation})))
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-inner bg-canvas p-3.5">
          <dt className="font-bold text-ink">IaaS VMs (On-Demand)</dt>
          <dd className="mt-1 text-muted">
            Small ₹{RATE_CARD.vm.small.hourlyRateInr}/h (
            {RATE_CARD.vm.small.capacityRps} rps) · Medium ₹
            {RATE_CARD.vm.medium.hourlyRateInr}/h (
            {RATE_CARD.vm.medium.capacityRps} rps) · Large ₹
            {RATE_CARD.vm.large.hourlyRateInr}/h (
            {RATE_CARD.vm.large.capacityRps} rps)
          </dd>
        </div>

        <div className="rounded-inner bg-canvas p-3.5">
          <dt className="font-bold text-ink">Reserved IaaS</dt>
          <dd className="mt-1 text-muted">
            {RATE_CARD.reservedIaaS.discountRate * 100}% off On-Demand, billed{" "}
            {RATE_CARD.reservedIaaS.billedHoursPerMonth} h/month
          </dd>
        </div>

        <div className="rounded-inner bg-canvas p-3.5">
          <dt className="font-bold text-ink">PaaS</dt>
          <dd className="mt-1 text-muted">
            ₹{RATE_CARD.paas.hourlyRateInr}/h · {RATE_CARD.paas.capacityRps} rps
            · scales +{RATE_CARD.paas.scaleStepInstances} instance/h (delay{" "}
            {SCALING_PARAMS.scaleUpDelayHours}h)
          </dd>
        </div>

        <div className="rounded-inner bg-canvas p-3.5">
          <dt className="font-bold text-ink">SaaS</dt>
          <dd className="mt-1 text-muted">
            ₹{RATE_CARD.saas.monthlyRatePerUserInr}/user/month (storage &amp;
            transfer bundled)
          </dd>
        </div>

        <div className="rounded-inner bg-canvas p-3.5">
          <dt className="font-bold text-ink">On-Premises</dt>
          <dd className="mt-1 text-muted">
            VM Large ({RATE_CARD.onPrem.capacityRps} rps) · ₹
            {RATE_CARD.onPrem.hardwareCapexInr.toLocaleString(RATE_CARD.locale)}{" "}
            / {RATE_CARD.onPrem.amortizationMonths} mo + ₹
            {RATE_CARD.onPrem.monthlyOpexInr.toLocaleString(RATE_CARD.locale)}
            /mo
          </dd>
        </div>

        <div className="rounded-inner bg-canvas p-3.5">
          <dt className="font-bold text-ink">Storage &amp; Egress</dt>
          <dd className="mt-1 text-muted">
            Storage ₹{RATE_CARD.storage.ratePerGbMonthInr}/GB-month · Transfer
            out ₹{RATE_CARD.transferOut.ratePerGbInr}/GB
          </dd>
        </div>
      </dl>
    </section>
  );
}
