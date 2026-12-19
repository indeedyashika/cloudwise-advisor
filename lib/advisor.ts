/**
 * ============================================================================
 * CloudWise — Advisory Engine (/lib/advisor.ts)
 * ============================================================================
 * Pure orchestrator that evaluates all 5 service models, ranks them by monthly
 * total cost, calculates savings, and produces human-readable explanations.
 */

import {
  evaluateIaaSOnDemand,
  evaluateIaaSReserved,
  evaluateOnPrem,
  evaluatePaaS,
  evaluateSaaS,
} from "./cost";
import { formatInr } from "./format";
import type { AdvisorReport, ModelEvaluation, WorkloadInput } from "./types";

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
 * Main pure entry point: evaluates all 5 models for a given workload and
 * returns a complete, ranked AdvisorReport.
 */
export function evaluateWorkload(input: WorkloadInput): AdvisorReport {
  const evaluations: ModelEvaluation[] = [
    evaluateIaaSOnDemand(input),
    evaluateIaaSReserved(input),
    evaluatePaaS(input),
    evaluateSaaS(input),
    evaluateOnPrem(input),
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
