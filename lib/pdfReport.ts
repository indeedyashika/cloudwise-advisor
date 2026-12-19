/**
 * ============================================================================
 * CloudWise — Client-Side PDF Report Builder (/lib/pdfReport.ts)
 * ============================================================================
 * Generates a downloadable PDF report entirely in the browser using `jsPDF`
 * and `jspdf-autotable`. Zero server filesystem writes — works cleanly on
 * stateless Vercel serverless deployments.
 *
 * Viva Note:
 *   Built-in PDF Helvetica does not include the Unicode `₹` glyph, so currency
 *   values in the PDF use `"Rs. "` to guarantee crisp rendering across viewers.
 */

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { RATE_CARD, SCALING_PARAMS } from "@/config/params";
import type { BreakEvenResult } from "./breakeven";
import type { ScenarioRecord } from "./db";
import { formatHour } from "./format";
import type { MixedIaaSResult } from "./mixed";
import { computeBurstMetrics } from "./recommend";

/** Pure helper: turns a scenario name into a safe `.pdf` filename. */
export function buildPdfFilename(scenarioName: string): string {
  const slug = scenarioName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `cloudwise-${slug || "scenario"}.pdf`;
}

/** Formats an INR amount with ASCII-safe `"Rs. "` prefix for Helvetica PDF. */
function formatPdfInr(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString(RATE_CARD.locale)}`;
}

/**
 * Builds and downloads a structured CloudWise PDF report for a saved scenario.
 * Includes: inputs, recommendation & reasons, 6-option cost table, elasticity
 * summary, and 48-month break-even summary.
 */
export function exportScenarioPdf(
  scenario: ScenarioRecord,
  breakEven: BreakEvenResult,
  mixedIaaS: MixedIaaSResult
): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const { workload, result } = scenario;
  const { peakRps, avgRps, peakToAvgRatio } = computeBurstMetrics(
    workload.hourlyRps
  );

  // Title Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text("CloudWise — Service-Model & Cost Report", 40, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Scenario: ${scenario.name}`, 40, 68);
  doc.text(
    `ID: ${scenario.id}   |   Saved: ${new Date(
      scenario.createdAt
    ).toLocaleString("en-IN")}`,
    40,
    82
  );

  // Section 1: Workload Inputs
  autoTable(doc, {
    startY: 98,
    head: [["Workload Parameter", "Value", "Workload Parameter", "Value"]],
    body: [
      [
        "Users",
        workload.users.toLocaleString(RATE_CARD.locale),
        "Peak / Avg RPS",
        `${peakRps} / ${avgRps.toFixed(1)} rps (${peakToAvgRatio.toFixed(2)}x)`,
      ],
      [
        "Storage (GB)",
        `${workload.storageGB} GB`,
        "Data-Out (GB)",
        `${workload.dataOutGB} GB`,
      ],
      [
        "OS Control Required",
        workload.needsOsControl ? "Yes" : "No",
        "Data On Campus",
        workload.dataOnCampus ? "Yes" : "No",
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [79, 70, 229], fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 5 },
  });

  // Section 2: Recommendation & Reasons
  const afterInputsY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 180;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("Recommendation", 40, afterInputsY + 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `Service Model: ${result.recommendation.serviceModel}   |   Deployment Model: ${result.recommendation.deploymentModel}`,
    40,
    afterInputsY + 40
  );

  let cursorY = afterInputsY + 56;
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  for (const reason of result.recommendation.reasons) {
    const wrapped = doc.splitTextToSize(`- ${reason}`, 515);
    doc.text(wrapped, 44, cursorY);
    cursorY += wrapped.length * 12 + 4;
  }

  // Section 3: 30-Day Cost Comparison Table
  const odVm = RATE_CARD.vm[result.costs.onDemandIaaS.vmSize].label;
  const resVm = RATE_CARD.vm[result.costs.reservedIaaS.vmSize].label;
  const mixVm = RATE_CARD.vm[mixedIaaS.vmSize].label;

  const costRows = [
    {
      label: `On-Demand IaaS (${odVm})`,
      ...result.costs.onDemandIaaS,
    },
    {
      label: `Reserved IaaS (${resVm})`,
      ...result.costs.reservedIaaS,
    },
    { label: "PaaS", ...result.costs.paas },
    { label: "SaaS (bundled)", ...result.costs.saas },
    { label: "On-Premises (36-mo amortized)", ...result.costs.onPrem },
    {
      label: `Mixed IaaS (${mixedIaaS.reservedCount} Res ${mixVm} + On-Demand)`,
      ...mixedIaaS,
    },
  ];
  const minTotal = Math.min(...costRows.map((r) => r.total));

  autoTable(doc, {
    startY: cursorY + 8,
    head: [["Option", "Compute", "Storage", "Transfer", "Monthly Total"]],
    body: costRows.map((r) => [
      r.total === minTotal ? `${r.label} [Cheapest]` : r.label,
      formatPdfInr(r.compute),
      formatPdfInr(r.storage),
      formatPdfInr(r.transfer),
      formatPdfInr(r.total),
    ]),
    theme: "striped",
    headStyles: { fillColor: [15, 23, 42], fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 5 },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right", fontStyle: "bold" },
    },
  });

  // Section 4: 24-Hour Elasticity & 48-Month Break-Even Summary
  const afterCostY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 460;
  const el = result.elasticity;
  const breachText =
    el.breachHours.length === 0
      ? "None (0 breaches)"
      : el.breachHours.map((h) => formatHour(h)).join(", ");

  autoTable(doc, {
    startY: afterCostY + 18,
    head: [["Elasticity & Break-Even Metric", "Value"]],
    body: [
      ["Fixed Peak Provisioning", `${el.fixed} instances (${el.fixedInstanceHours} inst-h/day)`],
      ["Elastic Provisioning (1h delay)", `${el.elasticInstanceHours} inst-h/day`],
      ["Over-Provisioning Waste", `${el.overProvisioningWastePct}%`],
      [
        "Money Saved (Elastic vs Fixed)",
        `${formatPdfInr(el.moneySaved)}/day (${formatPdfInr(
          el.moneySaved * SCALING_PARAMS.daysPerMonth
        )}/month)`,
      ],
      ["SLA Breach Hours", breachText],
      ["48-Month Break-Even", breakEven.summarySentence],
    ],
    theme: "grid",
    headStyles: { fillColor: [5, 150, 105], fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 5 },
  });

  doc.save(buildPdfFilename(scenario.name));
}
