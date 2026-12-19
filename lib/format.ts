/**
 * ============================================================================
 * CloudWise — Display Formatting Helpers (/lib/format.ts)
 * ============================================================================
 * Pure formatting utilities for Indian Rupees (₹), percentages, and hours.
 */

import { RATE_CARD } from "@/config/params";

/** Formats a number as rounded Indian Rupees, e.g. `₹1,24,500`. */
export function formatInr(amount: number): string {
  const rounded = Math.round(amount);
  return `${RATE_CARD.currencySymbol}${rounded.toLocaleString(
    RATE_CARD.locale
  )}`;
}

/** Formats a 0–1 ratio as a percentage string, e.g. `0.684` -> `68%`. */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

/** Formats an hour index (0–23) as `00:00`–`23:00`. */
export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}
