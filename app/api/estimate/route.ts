/**
 * ============================================================================
 * POST /api/estimate — Stateless CloudWise Estimation API
 * ============================================================================
 * Validates the incoming workload JSON (returning 400 with a clear error
 * message on bad input), then computes and returns:
 *   `{ recommendation, costs, elasticity }`
 * using the pure engines in `/lib/recommend.ts`, `/lib/cost.ts`, and
 * `/lib/elasticity.ts`.
 */

import { NextResponse } from "next/server";
import { RATE_CARD } from "@/config/params";
import { calculateBreakEven } from "@/lib/breakeven";
import { calculateAllModelCosts } from "@/lib/cost";
import { simulateElasticity } from "@/lib/elasticity";
import { calculateOptimalMixedIaaS } from "@/lib/mixed";
import { recommendModels } from "@/lib/recommend";
import { validateWorkloadJson } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body. Please send a valid workload JSON object." },
      { status: 400 }
    );
  }

  const validation = validateWorkloadJson(body);
  if (!validation.isValid || !validation.workload) {
    return NextResponse.json(
      { error: validation.error ?? "Invalid workload input." },
      { status: 400 }
    );
  }

  const workload = validation.workload;
  const recommendation = recommendModels(workload);
  const costs = calculateAllModelCosts(workload);

  // Run 24-hour elasticity simulation for the cheapest On-Demand VM tier.
  const cheapestVm = RATE_CARD.vm[costs.onDemandIaaS.vmSize];
  const elasticity = simulateElasticity(
    workload.hourlyRps,
    cheapestVm.capacityRps,
    cheapestVm.hourlyRateInr
  );
  const breakEven = calculateBreakEven(workload, costs);
  const mixedIaaS = calculateOptimalMixedIaaS(workload, costs);

  return NextResponse.json(
    {
      recommendation,
      costs,
      elasticity,
      breakEven,
      mixedIaaS,
    },
    { status: 200 }
  );
}
