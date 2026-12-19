/**
 * ============================================================================
 * CloudWise UI — Geometric SVG Illustration (/components/ui/EmptyIllustration.tsx)
 * ============================================================================
 * Lightweight custom illustration composed purely from SVG geometric shapes
 * using `var(--cw-*)` CSS tokens (no stock art, no external assets).
 */

interface EmptyIllustrationProps {
  variant: "empty" | "not-found";
}

export function EmptyIllustration({ variant }: EmptyIllustrationProps) {
  if (variant === "not-found") {
    return (
      <svg
        viewBox="0 0 180 120"
        className="mx-auto h-28 w-44"
        fill="none"
        aria-hidden="true"
      >
        {/* Soft peach backdrop circle */}
        <circle cx="90" cy="60" r="48" fill="var(--cw-peach)" />
        {/* Dashed missing card */}
        <rect
          x="42"
          y="26"
          width="96"
          height="68"
          rx="16"
          fill="var(--cw-surface)"
          stroke="var(--cw-accent)"
          strokeWidth="2.5"
          strokeDasharray="6 5"
        />
        {/* Decorative window dots */}
        <circle cx="58" cy="40" r="3" fill="var(--cw-line)" />
        <circle cx="68" cy="40" r="3" fill="var(--cw-line)" />
        <circle cx="78" cy="40" r="3" fill="var(--cw-accent-light)" />
        {/* Geometric broken bars */}
        <rect x="56" y="56" width="28" height="8" rx="4" fill="var(--cw-canvas)" />
        <rect x="56" y="70" width="44" height="8" rx="4" fill="var(--cw-peach)" />
        {/* Orange X badge */}
        <circle cx="132" cy="34" r="15" fill="var(--cw-accent)" />
        <path
          d="M126 28L138 40M138 28L126 40"
          stroke="var(--cw-surface)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 120"
      className="mx-auto h-28 w-44"
      fill="none"
      aria-hidden="true"
    >
      {/* Soft peach backdrop circle */}
      <circle cx="90" cy="62" r="46" fill="var(--cw-peach)" />
      {/* Back stacked card */}
      <rect
        x="48"
        y="20"
        width="84"
        height="58"
        rx="14"
        fill="var(--cw-canvas)"
        stroke="var(--cw-line)"
        strokeWidth="2"
      />
      {/* Front white card */}
      <rect
        x="38"
        y="34"
        width="104"
        height="64"
        rx="16"
        fill="var(--cw-surface)"
        stroke="var(--cw-line)"
        strokeWidth="2"
      />
      {/* Mini bar chart shapes */}
      <rect x="56" y="68" width="12" height="18" rx="6" fill="var(--cw-peach)" />
      <rect x="74" y="58" width="12" height="28" rx="6" fill="var(--cw-accent-light)" />
      <rect x="92" y="48" width="12" height="38" rx="6" fill="var(--cw-accent)" />
      <rect x="110" y="62" width="12" height="24" rx="6" fill="var(--cw-ink)" />
      {/* Top accent dot */}
      <circle cx="132" cy="34" r="10" fill="var(--cw-ink)" />
      <path
        d="M132 30V38M128 34H136"
        stroke="var(--cw-surface)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
