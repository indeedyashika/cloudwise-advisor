"use client";

/**
 * ============================================================================
 * CloudWise — Dashboard Results Grid (/components/ResultsGrid.tsx)
 * ============================================================================
 * Shared results layout used on both the Home Advisor and `/scenario/[id]`:
 *   - Row 1: Three KPI StatPills (Cheapest Option + Cost, Waste %, SLA Breaches)
 *   - Row 2: Cost Comparison Card (Recharts bar chart + progress-bar table)
 *   - Row 3: Elasticity Card (step chart + PillTabs) + Circular Waste Gauge Card
 *   - Row 4: Recommendation Card (orange gradient + white insight sub-cards)
 *   - Row 5: 48-Month Break-Even Chart
 */

import { useEffect, useState } from "react";
import { StatPill } from "@/components/ui";
import { RATE_CARD } from "@/config/params";
import type { BreakEvenResult } from "@/lib/breakeven";
import type { AllModelsCost } from "@/lib/cost";
import type { ElasticityResult } from "@/lib/elasticity";
import { formatInr } from "@/lib/format";
import type { MixedIaaSResult } from "@/lib/mixed";
import type { RecommendationResult } from "@/lib/recommend";
import BreakEvenChart from "./BreakEvenChart";
import CostComparisonTable from "./CostComparisonTable";
import ElasticityChart from "./ElasticityChart";
import RecommendationBanner from "./RecommendationBanner";
import WasteGaugeCard from "./WasteGaugeCard";

interface ResultsGridProps {
  hourlyRps: number[];
  recommendation: RecommendationResult;
  costs: AllModelsCost;
  elasticity: ElasticityResult;
  breakEven: BreakEvenResult;
  mixedIaaS: MixedIaaSResult;
  dataOnCampus?: boolean;
}

function findCheapestOption(costs: AllModelsCost, mixedIaaS: MixedIaaSResult) {
  const candidates = [
    {
      label: `On-Demand (${RATE_CARD.vm[costs.onDemandIaaS.vmSize].label})`,
      total: costs.onDemandIaaS.total,
    },
    {
      label: `Reserved (${RATE_CARD.vm[costs.reservedIaaS.vmSize].label})`,
      total: costs.reservedIaaS.total,
    },
    { label: "PaaS", total: costs.paas.total },
    { label: "SaaS", total: costs.saas.total },
    { label: "On-Premises", total: costs.onPrem.total },
    {
      label: `Mixed IaaS (${mixedIaaS.reservedCount} Res)`,
      total: mixedIaaS.total,
    },
  ];

  return candidates.reduce((best, curr) =>
    curr.total < best.total ? curr : best
  );
}

export default function ResultsGrid({
  hourlyRps,
  recommendation,
  costs,
  elasticity,
  breakEven,
  mixedIaaS,
  dataOnCampus = false,
}: ResultsGridProps) {
  // Keeps Row 1 KPI pills & WasteGaugeCard synced if the user switches capacity tier.
  const [activeElasticity, setActiveElasticity] =
    useState<ElasticityResult>(elasticity);

  useEffect(() => {
    setActiveElasticity(elasticity);
  }, [elasticity]);

  const cheapest = findCheapestOption(costs, mixedIaaS);
  const breachCount = activeElasticity.breachHours.length;

  return (
    <div className="space-y-6">
      {/* Row 1: Three KPI Stat Pills */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatPill
          tone="peach"
          label="Cheapest Monthly Option"
          value={formatInr(cheapest.total)}
          sublabel={cheapest.label}
          className="rounded-card shadow-card"
        />

        <StatPill
          label="Elasticity Waste"
          value={`${activeElasticity.overProvisioningWastePct}%`}
          sublabel={`${activeElasticity.elasticInstanceHours} elastic vs ${activeElasticity.fixedInstanceHours} fixed inst-h/d`}
          className="rounded-card bg-surface shadow-card"
        />

        <StatPill
          tone={breachCount > 0 ? "danger" : "success"}
          label="SLA Breach Hours"
          value={breachCount === 0 ? "0 hrs" : `${breachCount} hr${breachCount === 1 ? "" : "s"}`}
          sublabel={
            breachCount === 0
              ? "Zero scale-up lag breaches"
              : "1-hour scale-up delay impact"
          }
          className="rounded-card shadow-card"
        />
      </div>

      {/* Row 2: Cost Comparison Card (Recharts Bar Chart + Progress-Bar Table) */}
      <CostComparisonTable
        costs={costs}
        mixedIaaS={mixedIaaS}
        dataOnCampus={dataOnCampus}
      />

      {/* Row 3: Elasticity Card + Circular Waste Gauge Card */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <ElasticityChart
            hourlyRps={hourlyRps}
            defaultTier={costs.onDemandIaaS.vmSize}
            initialElasticity={elasticity}
            onSimulationChange={setActiveElasticity}
          />
        </div>
        <div className="min-w-0 xl:col-span-4">
          <WasteGaugeCard elasticity={activeElasticity} />
        </div>
      </div>

      {/* Row 4: Recommendation Insights Card */}
      <RecommendationBanner recommendation={recommendation} />

      {/* Row 5: 48-Month Break-Even Chart */}
      <BreakEvenChart breakEven={breakEven} />
    </div>
  );
}
