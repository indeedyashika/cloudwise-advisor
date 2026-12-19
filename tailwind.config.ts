import type { Config } from "tailwindcss";

/**
 * ============================================================================
 * CloudWise — Tailwind Theme Tokens (tailwind.config.ts)
 * ============================================================================
 * Maps every semantic colour, border radius, shadow, and font utility to the
 * CSS custom properties defined in `app/globals.css`.
 * Zero hard-coded hex values exist in `/components` or `/app/*.tsx`.
 */

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "var(--cw-canvas)",
        shell: "var(--cw-shell)",
        surface: "var(--cw-surface)",
        "surface-alt": "var(--cw-surface-alt)",
        accent: {
          DEFAULT: "var(--cw-accent)",
          light: "var(--cw-accent-light)",
        },
        peach: "var(--cw-peach)",
        ink: {
          DEFAULT: "var(--cw-ink)",
          soft: "var(--cw-ink-soft)",
        },
        muted: "var(--cw-muted)",
        subtle: "var(--cw-subtle)",
        line: "var(--cw-line)",
        danger: {
          DEFAULT: "var(--cw-danger)",
          tint: "var(--cw-danger-tint)",
        },
        success: {
          DEFAULT: "var(--cw-success)",
          tint: "var(--cw-success-tint)",
        },
      },
      borderRadius: {
        shell: "var(--cw-radius-shell)",
        card: "var(--cw-radius-card)",
        inner: "var(--cw-radius-inner)",
      },
      boxShadow: {
        card: "var(--cw-shadow-card)",
        shell: "var(--cw-shadow-shell)",
        accent: "var(--cw-shadow-accent)",
      },
    },
  },
  plugins: [],
};

export default config;
