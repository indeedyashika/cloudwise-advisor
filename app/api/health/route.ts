/**
 * ============================================================================
 * GET /api/health (also served at /health via next.config.mjs rewrite)
 * ============================================================================
 * Returns submission metadata and the short Git commit SHA injected by Vercel
 * (`process.env.VERCEL_GIT_COMMIT_SHA`), or `"local"` when running locally.
 */

import { NextResponse } from "next/server";
import { buildHealthPayload } from "@/lib/health";

export const dynamic = "force-dynamic";

export async function GET() {
  const payload = buildHealthPayload(process.env.VERCEL_GIT_COMMIT_SHA);
  return NextResponse.json(payload, { status: 200 });
}
