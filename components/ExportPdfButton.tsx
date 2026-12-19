"use client";

/**
 * ============================================================================
 * CloudWise — Export PDF Button (/components/ExportPdfButton.tsx)
 * ============================================================================
 * Client-side trigger that invokes `exportScenarioPdf()` from `/lib/pdfReport.ts`
 * so PDF generation runs completely in the browser with zero server disk use.
 */

import type { BreakEvenResult } from "@/lib/breakeven";
import type { ScenarioRecord } from "@/lib/db";
import type { MixedIaaSResult } from "@/lib/mixed";
import { exportScenarioPdf } from "@/lib/pdfReport";

interface ExportPdfButtonProps {
  scenario: ScenarioRecord;
  breakEven: BreakEvenResult;
  mixedIaaS: MixedIaaSResult;
}

export default function ExportPdfButton({
  scenario,
  breakEven,
  mixedIaaS,
}: ExportPdfButtonProps) {
  return (
    <button
      type="button"
      onClick={() => exportScenarioPdf(scenario, breakEven, mixedIaaS)}
      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
    >
      Export PDF
    </button>
  );
}
