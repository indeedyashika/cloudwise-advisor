/**
 * ============================================================================
 * CloudWise UI — <GradientCard> (/components/ui/GradientCard.tsx)
 * ============================================================================
 * Signature orange gradient hero card (`from-accent to-accent-light`) with
 * 28px radius and subtle orange glow shadow.
 */

import type { ReactNode } from "react";

interface GradientCardProps {
  children: ReactNode;
  className?: string;
}

export function GradientCard({
  children,
  className = "",
}: GradientCardProps) {
  return (
    <section
      className={`rounded-card bg-gradient-to-br from-accent to-accent-light p-6 text-surface shadow-accent sm:p-7 ${className}`}
    >
      {children}
    </section>
  );
}
