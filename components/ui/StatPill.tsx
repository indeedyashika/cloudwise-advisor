/**
 * ============================================================================
 * CloudWise UI — <StatPill> (/components/ui/StatPill.tsx)
 * ============================================================================
 * Big bold tabular metric with a small muted label and optional sublabel.
 */

import type { ReactNode } from "react";

type StatPillTone = "default" | "peach" | "danger" | "success";

interface StatPillProps {
  label: string;
  value: ReactNode;
  sublabel?: string;
  tone?: StatPillTone;
  className?: string;
}

const TONE_STYLES: Record<
  StatPillTone,
  { container: string; label: string; value: string; sublabel: string }
> = {
  default: {
    container: "bg-canvas",
    label: "text-muted",
    value: "text-ink",
    sublabel: "text-muted",
  },
  peach: {
    container: "bg-peach/75",
    label: "text-accent",
    value: "text-accent",
    sublabel: "text-ink-soft",
  },
  danger: {
    container: "bg-danger-tint/75",
    label: "text-danger",
    value: "text-danger",
    sublabel: "text-danger",
  },
  success: {
    container: "bg-success-tint/75",
    label: "text-success",
    value: "text-success",
    sublabel: "text-success",
  },
};

export function StatPill({
  label,
  value,
  sublabel,
  tone = "default",
  className = "",
}: StatPillProps) {
  const styles = TONE_STYLES[tone];

  return (
    <div className={`rounded-inner p-4 ${styles.container} ${className}`}>
      <div
        className={`text-[11px] font-semibold uppercase tracking-wider ${styles.label}`}
      >
        {label}
      </div>
      <div
        className={`mt-1.5 text-2xl font-extrabold tabular-nums sm:text-3xl ${styles.value}`}
      >
        {value}
      </div>
      {sublabel && (
        <div className={`mt-0.5 text-xs ${styles.sublabel}`}>{sublabel}</div>
      )}
    </div>
  );
}
