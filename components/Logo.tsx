/**
 * ============================================================================
 * CloudWise — Hand-Coded Inline SVG Logo (/components/Logo.tsx)
 * ============================================================================
 * Design concept (easy to explain in a viva):
 *   1. Rounded-square mark in near-black (`var(--cw-ink)`).
 *   2. Four vertical scaling bars rising left-to-right like an elasticity curve:
 *        - Bar 1 (x=10, h=13): quiet baseline
 *        - Bar 2 (x=22, h=26): first demand jump
 *        - Bar 3 (x=34, h=19): deliberately one step shorter than its
 *          neighbours (in soft peach) representing the 1-hour scale-up delay
 *        - Bar 4 (x=46, h=28): catches up to peak demand
 *   3. One continuous orange stroke (`M 10 35 C ... C ...`) joining the tops
 *      of the bars into a two-hump cloud silhouette — the cloud is literally
 *      drawn by the scaling steps.
 *   4. Optional wordmark: "Cloud" in black + "Wise" in orange (Plus Jakarta Sans 800).
 */

interface LogoProps {
  /** Pixel width & height of the square mark (default: 36). */
  size?: number;
  /** When true, renders the "CloudWise" wordmark beside the mark (default: true). */
  showWordmark?: boolean;
  /** When true, animates the orange cloud-curve stroke on mount (default: false). */
  animated?: boolean;
  className?: string;
}

export default function Logo({
  size = 36,
  showWordmark = true,
  animated = false,
  className = "",
}: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="CloudWise logo"
        className="shrink-0"
      >
        {/* 1. Near-black rounded-square mark */}
        <rect width="64" height="64" rx="16" fill="var(--cw-ink)" />

        {/* 2. Four elasticity step bars (baseline y = 48) */}
        {/* Bar 1: baseline traffic */}
        <rect
          x="10"
          y="35"
          width="8"
          height="13"
          rx="4"
          fill="var(--cw-surface)"
        />
        {/* Bar 2: traffic rise */}
        <rect
          x="22"
          y="22"
          width="8"
          height="26"
          rx="4"
          fill="var(--cw-surface)"
        />
        {/* Bar 3: deliberately one step shorter -> 1-hour scale-up delay */}
        <rect
          x="34"
          y="29"
          width="8"
          height="19"
          rx="4"
          fill="var(--cw-peach)"
        />
        {/* Bar 4: full scale-up caught up */}
        <rect
          x="46"
          y="20"
          width="8"
          height="28"
          rx="4"
          fill="var(--cw-surface)"
        />

        {/* 3. Continuous orange stroke forming a two-hump cloud silhouette */}
        <path
          d="M 10 35 C 14 17, 29 14, 35 27 C 40 15, 51 14, 54 25"
          stroke="var(--cw-accent)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={animated ? "cw-logo-stroke" : undefined}
        />
      </svg>

      {showWordmark && (
        <span className="font-sans text-lg font-extrabold tracking-tight leading-none">
          <span className="text-ink">Cloud</span>
          <span className="text-accent">Wise</span>
        </span>
      )}
    </span>
  );
}
