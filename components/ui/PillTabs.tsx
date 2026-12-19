"use client";

/**
 * ============================================================================
 * CloudWise UI — <PillTabs> (/components/ui/PillTabs.tsx)
 * ============================================================================
 * Reusable pill tab switcher with a black active pill (`bg-ink text-surface`)
 * and horizontally scrollable mobile layout.
 */

export interface PillTabOption<T extends string = string> {
  id: T;
  label: string;
}

interface PillTabsProps<T extends string = string> {
  options: readonly PillTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function PillTabs<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel = "Options",
  className = "",
}: PillTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto whitespace-nowrap rounded-full bg-canvas p-1 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              active
                ? "bg-ink text-surface"
                : "text-muted hover:text-ink"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
