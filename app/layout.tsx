/**
 * ============================================================================
 * CloudWise — Root App Layout (/app/layout.tsx)
 * ============================================================================
 */

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise — Cloud Service-Model & Cost Advisor",
  description:
    "Compare IaaS On-Demand, IaaS Reserved, PaaS, SaaS, and On-Premises costs with elastic scaling simulation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
