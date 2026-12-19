"use client";

/**
 * ============================================================================
 * CloudWise — Shared Top Bar Card & Page Header (/components/AppHeader.tsx)
 * ============================================================================
 * Layout:
 *   1. Top bar card (`rounded-card bg-surface shadow-card`):
 *        - Left: Logo slot (`CW` mark + CloudWise)
 *        - Centre: Pill nav (Advisor, Scenarios, Compare, How we decide) with
 *          a black active pill; collapses into a horizontally scrollable pill
 *          row on mobile (`no-scrollbar overflow-x-auto whitespace-nowrap`).
 *        - Right: "Save scenario" orange gradient button (+ optional extra slot)
 *   2. Page title (`<h1>`) with a muted subtitle underneath.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Logo from "./Logo";

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  onSaveClick?: () => void;
  isSaving?: boolean;
  rightSlot?: ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Advisor" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/compare", label: "Compare" },
  { href: "/how-we-decide", label: "How we decide" },
] as const;

export default function AppHeader({
  title = "CloudWise Advisor",
  subtitle = "Compare IaaS, PaaS, SaaS, On-Premises, and Mixed plans with 24-hour elasticity.",
  onSaveClick,
  isSaving = false,
  rightSlot,
}: AppHeaderProps) {
  const pathname = usePathname();

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    if (href === "/scenarios") {
      return pathname === "/scenarios" || pathname.startsWith("/scenario/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="mx-auto max-w-6xl px-5 pt-5 sm:px-8 sm:pt-7">
      {/* Top Bar Card */}
      <div className="rounded-card bg-surface px-4 py-3 shadow-card sm:px-6">
        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-12 lg:items-center">
          {/* Top row on mobile: Logo (left) + Save button (right) */}
          <div className="flex items-center justify-between gap-3 lg:col-span-3">
            <Link
              href="/"
              className="transition hover:opacity-90"
              aria-label="CloudWise Home"
            >
              <Logo size={36} showWordmark animated />
            </Link>

            {/* Mobile Save Scenario button */}
            <div className="flex items-center gap-2 lg:hidden">
              {rightSlot}
              {onSaveClick ? (
                <button
                  type="button"
                  onClick={onSaveClick}
                  disabled={isSaving}
                  aria-label="Save current CloudWise scenario"
                  className="shrink-0 rounded-full bg-gradient-to-r from-accent to-accent-light px-4 py-2 text-xs font-bold text-surface shadow-accent transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save scenario"}
                </button>
              ) : (
                <Link
                  href="/#save-scenario"
                  aria-label="Go to save scenario section"
                  className="shrink-0 rounded-full bg-gradient-to-r from-accent to-accent-light px-4 py-2 text-xs font-bold text-surface shadow-accent transition hover:opacity-95"
                >
                  Save scenario
                </Link>
              )}
            </div>
          </div>

          {/* Centre: Pill Nav (horizontally scrollable on mobile) */}
          <nav
            aria-label="Primary"
            className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto whitespace-nowrap px-1 lg:col-span-6 lg:mx-0 lg:justify-center lg:px-0"
          >
            <div className="inline-flex items-center gap-1 rounded-full bg-canvas p-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={
                      item.href === "/scenarios" || item.href === "/compare"
                        ? false
                        : undefined
                    }
                    className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-ink text-surface"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Desktop Right: Optional slot + "Save scenario" orange gradient button */}
          <div className="hidden items-center justify-end gap-2 lg:col-span-3 lg:flex">
            {rightSlot}
            {onSaveClick ? (
              <button
                type="button"
                onClick={onSaveClick}
                disabled={isSaving}
                aria-label="Save current CloudWise scenario"
                className="shrink-0 rounded-full bg-gradient-to-r from-accent to-accent-light px-4 py-2 text-xs font-bold text-surface shadow-accent transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Saving..." : "Save scenario"}
              </button>
            ) : (
              <Link
                href="/#save-scenario"
                aria-label="Go to save scenario section"
                className="shrink-0 rounded-full bg-gradient-to-r from-accent to-accent-light px-4 py-2 text-xs font-bold text-surface shadow-accent transition hover:opacity-95"
              >
                Save scenario
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Page Title & Muted Subtitle */}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        <a
          href="/health"
          target="_blank"
          rel="noreferrer"
          aria-label="Check CloudWise API health endpoint"
          className="rounded-full bg-peach px-3.5 py-1 text-[11px] font-bold text-accent transition hover:bg-accent hover:text-surface"
        >
          /health
        </a>
      </div>
    </header>
  );
}
