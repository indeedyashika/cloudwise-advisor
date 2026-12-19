/**
 * ============================================================================
 * POST /api/analyze — Stateless Workload Cost Analysis Endpoint
 * ============================================================================
 * Accepts a JSON workload payload, validates it against `/config/params.ts`
 * limits, runs the pure `evaluateWorkload()` engine, and returns the report.
 */

import { NextResponse } from "next/server";
import { evaluateWorkload } from "@/lib/advisor";
import { sanitizeWorkloadInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = sanitizeWorkloadInput(body);
    const report = evaluateWorkload(input);
    return NextResponse.json(report, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload for workload analysis." },
      { status: 400 }
    );
  }
}
