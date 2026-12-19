/**
 * ============================================================================
 * CloudWise — Advisory Engine (/lib/advisor.ts)
 * ============================================================================
 * Pure orchestrator that combines the cost calculators in `/lib/cost.ts` with
 * the 24-hour scaling simulations in `/lib/sizing.ts` to produce a ranked
 * `AdvisorReport` for the dashboard and `/api/analyze`.
 */

import { RATE_CARD, SCALING_PARAMS, TCO_HORIZONS } from "@/config/params";
import {
  calculateAllModelCosts,
  type OptionCost,
  type Workload,
} from "./cost";
import { formatInr } from "./format";
import {
  generateHourlyRpsProfile,
  simulateElasticScaling,
  simulateStaticCapacity,
  summarizeSimulation,
} from "./sizing";
import type {
  AdvisorReport,
  CostBreakdown,
  ModelEvaluation,
  WorkloadInput,
} from "./types";

/** Converts a pure `OptionCost` into the dashboard's `CostBreakdown` (with 1y & 3y TCO). */
function toCostBreakdown(option: OptionCost): CostBreakdown {
  return {
    computeInr: option.compute,
    storageInr: option.storage,
    transferOutInr: option.transfer,
    monthlyTotalInr: option.total,
    annualTotalInr: option.total * TCO_HORIZONS.oneYearMonths,
    threeYearTcoInr: option.total * TCO_HORIZONS.threeYearMonths,
  };
}

/** Builds a concise explanation of why the winning model came out on top. */
function buildSummaryReason(
  winner: ModelEvaluation,
  runnerUp: ModelEvaluation,
  savingsVsRunnerUp: number
): string {
  const savingsText = formatInr(savingsVsRunnerUp);

  switch (winner.id) {
    case "saas":
      return `With a compact user base, SaaS eliminates infrastructure overhead and saves ${savingsText}/month over ${runnerUp.name}.`;
    case "iaas-ondemand":
      return `Because traffic has significant off-peak hours, elastic On-Demand VMs avoid paying for idle capacity and save ${savingsText}/month over ${runnerUp.name}.`;
    case "iaas-reserved":
      return `Sustained traffic makes the 40% Reserved discount beat elastic billing, saving ${savingsText}/month over ${runnerUp.name} with zero scale-up lag.`;
    case "paas":
      return `PaaS's 150 rps instance sizing matches your workload efficiently, saving ${savingsText}/month over ${runnerUp.name} with managed operations.`;
    case "on-prem":
      return `High sustained throughput amortizes On-Premises hardware well over 36 months, saving ${savingsText}/month over ${runnerUp.name}.`;
  }
}

/** Flags any 1-hour scale-up delay or PaaS step-scaling lag risk. */
function buildScalingAdvisory(models: ModelEvaluation[]): string {
  const paas = models.find((m) => m.id === "paas");
  const onDemand = models.find((m) => m.id === "iaas-ondemand");

  const paasLag = paas?.underProvisionedHoursPerDay ?? 0;
  const onDemandLag = onDemand?.underProvisionedHoursPerDay ?? 0;

  if (paasLag > 1) {
    return `Spike warning: PaaS scales +1 instance/hour, causing ${paasLag} under-provisioned hours/day during bursts. Consider pre-warming or Reserved IaaS if strict SLA is required.`;
  }
  if (onDemandLag > 0 || paasLag > 0) {
    return `Scale-up lag notice: Due to the 1-hour scale-up delay, elastic models experience ${Math.max(
      onDemandLag,
      paasLag
    )} under-provisioned hour(s)/day at burst onset.`;
  }
  return "Steady profile: No scale-up lag detected across any elastic or static model.";
}

/**
 * Main pure entry point: evaluates all 5 models for a dashboard `WorkloadInput`
 * using `/lib/cost.ts` for pricing and `/lib/sizing.ts` for 24-hour scaling.
 */
export function evaluateWorkload(input: WorkloadInput): AdvisorReport {
  const hourlyRps = generateHourlyRpsProfile(
    input.baseRps,
    input.peakRps,
    input.peakHoursPerDay
  );

  const workload: Workload = {
    users: input.users,
    hourlyRps,
    storageGB: input.storageGb,
    dataOutGB: input.transferOutGb,
    needsOsControl: false,
    dataOnCampus: false,
  };

  const costs = calculateAllModelCosts(workload);

  // 1. IaaS On-Demand (auto-picked cheapest VM size from lib/cost.ts)
  const odVm = RATE_CARD.vm[costs.onDemandIaaS.vmSize];
  const odProfile = simulateElasticScaling(hourlyRps, odVm.capacityRps, null);
  const odSummary = summarizeSimulation(odProfile, odVm.capacityRps);

  // 2. IaaS Reserved (auto-picked cheapest VM size from lib/cost.ts)
  const resVm = RATE_CARD.vm[costs.reservedIaaS.vmSize];
  const resProfile = simulateStaticCapacity(hourlyRps, resVm.capacityRps);
  const resSummary = summarizeSimulation(resProfile, resVm.capacityRps);
  const discountedRate =
    resVm.hourlyRateInr * (1 - RATE_CARD.reservedIaaS.discountRate);

  // 3. PaaS
  const paasProfile = simulateElasticScaling(
    hourlyRps,
    RATE_CARD.paas.capacityRps,
    RATE_CARD.paas.scaleStepInstances
  );
  const paasSummary = summarizeSimulation(
    paasProfile,
    RATE_CARD.paas.capacityRps
  );

  // 4. SaaS
  const saasProfile = hourlyRps.map((demandRps, hour) => ({
    hour,
    demandRps,
    requiredInstances: 1,
    activeInstances: 1,
    effectiveCapacityRps: demandRps,
    isUnderProvisioned: false,
  }));

  // 5. On-Prem
  const onPremProfile = simulateStaticCapacity(
    hourlyRps,
    RATE_CARD.onPrem.capacityRps
  );
  const onPremSummary = summarizeSimulation(
    onPremProfile,
    RATE_CARD.onPrem.capacityRps
  );
  const monthlyOnPremServer =
    RATE_CARD.onPrem.hardwareCapexInr / RATE_CARD.onPrem.amortizationMonths +
    RATE_CARD.onPrem.monthlyOpexInr;

  const evaluations: ModelEvaluation[] = [
    {
      id: "iaas-ondemand",
      name: `IaaS On-Demand (${odVm.label})`,
      tagline: `Cheapest tier: ${odVm.label} · ₹${odVm.hourlyRateInr}/h · ${odVm.capacityRps} rps`,
      instanceCapacityRps: odVm.capacityRps,
      minActiveInstances: odSummary.minActiveInstances,
      peakActiveInstances: odSummary.peakActiveInstances,
      avgActiveInstances: odSummary.avgActiveInstances,
      averageUtilisation: odSummary.averageUtilisation,
      underProvisionedHoursPerDay: odSummary.underProvisionedHoursPerDay,
      costs: toCostBreakdown(costs.onDemandIaaS),
      hourlyProfile: odProfile,
      pros: [
        "Automatically picks the cheapest VM size (Small/Medium/Large)",
        "Pay only for active instance-hours with zero upfront lock-in",
      ],
      cons: [
        "Higher hourly rate than Reserved for steady 24/7 workloads",
        "1-hour scale-up delay can cause brief lag on sudden spikes",
      ],
    },
    {
      id: "iaas-reserved",
      name: `IaaS Reserved (${resVm.label})`,
      tagline: `40% off (₹${discountedRate.toFixed(2)}/h) · Billed 720 h/month at peak`,
      instanceCapacityRps: resVm.capacityRps,
      minActiveInstances: resSummary.minActiveInstances,
      peakActiveInstances: resSummary.peakActiveInstances,
      avgActiveInstances: resSummary.avgActiveInstances,
      averageUtilisation: resSummary.averageUtilisation,
      underProvisionedHoursPerDay: 0,
      costs: toCostBreakdown(costs.reservedIaaS),
      hourlyProfile: resProfile,
      pros: [
        "40% cheaper per hour than On-Demand for steady traffic",
        "Peak capacity is always warm — zero scale-up lag",
      ],
      cons: [
        "Charged for all 720 hours/month even during idle periods",
        "Over-provisions during off-peak hours on spiky workloads",
      ],
    },
    {
      id: "paas",
      name: "PaaS (Managed App Platform)",
      tagline: `₹${RATE_CARD.paas.hourlyRateInr}/h · ${RATE_CARD.paas.capacityRps} rps · Scales +${RATE_CARD.paas.scaleStepInstances} instance/h`,
      instanceCapacityRps: RATE_CARD.paas.capacityRps,
      minActiveInstances: paasSummary.minActiveInstances,
      peakActiveInstances: paasSummary.peakActiveInstances,
      avgActiveInstances: paasSummary.avgActiveInstances,
      averageUtilisation: paasSummary.averageUtilisation,
      underProvisionedHoursPerDay: paasSummary.underProvisionedHoursPerDay,
      costs: toCostBreakdown(costs.paas),
      hourlyProfile: paasProfile,
      pros: [
        "Managed OS patching, routing, and deployments — low ops overhead",
        "150 rps granularity fits medium-scale services cleanly",
      ],
      cons: [
        "Scales only 1 instance per hour — slow to absorb sharp bursts",
        "Less OS-level customization than raw IaaS VMs",
      ],
    },
    {
      id: "saas",
      name: "SaaS (Per-User Subscription)",
      tagline: `₹${RATE_CARD.saas.monthlyRatePerUserInr}/user/month · Storage & transfer included`,
      instanceCapacityRps: null,
      minActiveInstances: 0,
      peakActiveInstances: 0,
      avgActiveInstances: 0,
      averageUtilisation: SCALING_PARAMS.targetUtilisation,
      underProvisionedHoursPerDay: 0,
      costs: toCostBreakdown(costs.saas),
      hourlyProfile: saasProfile,
      pros: [
        "Zero infrastructure management; storage and transfer bundled",
        "Ideal for small teams with predictable user counts",
      ],
      cons: [
        "Costs scale linearly with users — expensive for large apps",
        "No OS-level control or on-campus data residency",
      ],
    },
    {
      id: "on-prem",
      name: "On-Premises (VM Large Equivalent)",
      tagline: `₹${Math.round(monthlyOnPremServer).toLocaleString("en-IN")}/server/mo · ${RATE_CARD.onPrem.capacityRps} rps · 36-mo CapEx + OpEx`,
      instanceCapacityRps: RATE_CARD.onPrem.capacityRps,
      minActiveInstances: onPremSummary.minActiveInstances,
      peakActiveInstances: onPremSummary.peakActiveInstances,
      avgActiveInstances: onPremSummary.avgActiveInstances,
      averageUtilisation: onPremSummary.averageUtilisation,
      underProvisionedHoursPerDay: 0,
      costs: toCostBreakdown(costs.onPrem),
      hourlyProfile: onPremProfile,
      pros: [
        "Full on-campus data sovereignty and OS control",
        "Peak capacity always available with zero cloud scale-up lag",
      ],
      cons: [
        "High upfront CapEx (₹2,40,000/server) amortized over 36 months",
        "Requires in-house ops for power, cooling, and maintenance",
      ],
    },
  ];

  const rankedModels = [...evaluations].sort(
    (a, b) => a.costs.monthlyTotalInr - b.costs.monthlyTotalInr
  );

  const recommended = rankedModels[0];
  const runnerUp = rankedModels[1];
  const highest = rankedModels[rankedModels.length - 1];

  const monthlySavingsVsRunnerUpInr =
    runnerUp.costs.monthlyTotalInr - recommended.costs.monthlyTotalInr;
  const monthlySavingsVsHighestInr =
    highest.costs.monthlyTotalInr - recommended.costs.monthlyTotalInr;

  return {
    input,
    rankedModels,
    recommended,
    runnerUp,
    monthlySavingsVsRunnerUpInr,
    monthlySavingsVsHighestInr,
    summaryReason: buildSummaryReason(
      recommended,
      runnerUp,
      monthlySavingsVsRunnerUpInr
    ),
    scalingAdvisory: buildScalingAdvisory(rankedModels),
  };
}
