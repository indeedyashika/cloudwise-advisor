"use client";

/**
 * ============================================================================
 * CloudWise — First-Load Session Splash (/components/Splash.tsx)
 * ============================================================================
 * Plays once per browser session (~1.9s pure CSS keyframe sequence):
 *   1. Four logo bars rise sequentially (Bar 3 lags -> 1-hour scale-up delay).
 *   2. Orange cloud stroke draws across bar tops via `stroke-dashoffset`.
 *   3. "CloudWise" wordmark fades in while tracking tightens + tagline below.
 *   4. Overlay splits into two halves sliding up and down to reveal the page.
 *
 * Rules:
 *   - Persists flag in `sessionStorage` inside `try/catch`.
 *   - Skips completely when `prefers-reduced-motion: reduce` is set.
 *   - Click or any key press skips immediately.
 *   - Page renders underneath with zero layout shift; overlay unmounts on end.
 */

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "cloudwise_splash_seen";
const TOTAL_DURATION_MS = 1920;

export default function Splash() {
  const [visible, setVisible] = useState(false);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in restricted/private environments.
    }
    setVisible(false);
  }, []);

  useEffect(() => {
    // Skip entirely when user prefers reduced motion.
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    // Play only once per browser session.
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        return;
      }
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Proceed even if sessionStorage is unavailable.
    }

    setVisible(true);

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, TOTAL_DURATION_MS);

    const handleKeyDown = () => {
      dismiss();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dismiss]);

  if (!visible) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="CloudWise intro animation. Click or press any key to skip."
      onClick={dismiss}
      className="fixed inset-0 z-50 cursor-pointer overflow-hidden select-none"
    >
      {/* Top Split Panel */}
      <div className="cw-splash-half-top absolute inset-x-0 top-0 h-1/2 bg-ink" />
      {/* Bottom Split Panel */}
      <div className="cw-splash-half-bottom absolute inset-x-0 bottom-0 h-1/2 bg-ink" />

      {/* Centered Logo + Wordmark + Tagline */}
      <div className="cw-splash-lockup relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <svg
          width="88"
          height="88"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="CloudWise logo animation"
        >
          <rect
            width="64"
            height="64"
            rx="16"
            fill="var(--cw-ink-soft)"
          />
          {/* Four scaling bars: Bar 3 lags behind Bar 2 & Bar 4 */}
          <rect
            x="10"
            y="35"
            width="8"
            height="13"
            rx="4"
            fill="var(--cw-surface)"
            className="cw-splash-bar cw-splash-bar-1"
          />
          <rect
            x="22"
            y="22"
            width="8"
            height="26"
            rx="4"
            fill="var(--cw-surface)"
            className="cw-splash-bar cw-splash-bar-2"
          />
          <rect
            x="34"
            y="29"
            width="8"
            height="19"
            rx="4"
            fill="var(--cw-peach)"
            className="cw-splash-bar cw-splash-bar-3"
          />
          <rect
            x="46"
            y="20"
            width="8"
            height="28"
            rx="4"
            fill="var(--cw-surface)"
            className="cw-splash-bar cw-splash-bar-4"
          />

          {/* Continuous orange cloud curve drawing across the bar tops */}
          <path
            d="M 10 35 C 14 17, 29 14, 35 27 C 40 15, 51 14, 54 25"
            stroke="var(--cw-accent)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="cw-splash-curve"
          />
        </svg>

        <div className="cw-splash-wordmark mt-5 font-sans text-3xl font-extrabold leading-none">
          <span className="text-surface">Cloud</span>
          <span className="text-accent">Wise</span>
        </div>

        <p className="cw-splash-tagline mt-2.5 text-xs font-medium tracking-wide text-subtle">
          Right-size your cloud
        </p>

        <span className="absolute bottom-7 text-[11px] text-muted">
          Click or press any key to skip
        </span>
      </div>
    </div>
  );
}
