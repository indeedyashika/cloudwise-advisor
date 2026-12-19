"use client";

/**
 * ============================================================================
 * CloudWise — Export PDF Button (/components/ExportPdfButton.tsx)
 * ============================================================================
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
      aria-label={`Export ${scenario.name} report as PDF`}
      className="rounded-full bg-gradient-to-r from-accent to-accent-light px-4 py-2 text-xs font-bold text-surface shadow-accent transition hover:opacity-95"
    >
      Export PDF
    </button>
  );
}
