/**
 * ============================================================================
 * CloudWise UI — <Card> (/components/ui/Card.tsx)
 * ============================================================================
 * White 28px-radius card surface with faint shadow (`rounded-card shadow-card`).
 */

import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  id?: string;
}

export function Card({ children, className = "", id }: CardProps) {
  return (
    <section
      id={id}
      className={`rounded-card bg-surface p-6 shadow-card sm:p-7 ${className}`}
    >
      {children}
    </section>
  );
}
