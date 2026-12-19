/**
 * ============================================================================
 * CloudWise — Root App Layout (/app/layout.tsx)
 * ============================================================================
 * Loads Plus Jakarta Sans via `next/font/google` and applies the light-grey
 * rounded app shell aesthetic across every route.
 */

import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Splash from "@/components/Splash";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CloudWise — Cloud Service-Model & Cost Advisor",
  description:
    "Compare IaaS On-Demand, IaaS Reserved, PaaS, SaaS, On-Premises, and Mixed IaaS costs with elastic scaling simulation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="min-h-screen overflow-x-hidden bg-shell font-sans text-ink antialiased selection:bg-peach selection:text-accent">
        <Splash />
        <div className="mx-auto my-0 min-h-screen max-w-[1360px] overflow-x-clip bg-canvas sm:my-5 sm:min-h-[calc(100vh-2.5rem)] sm:rounded-shell sm:shadow-shell">
          {children}
        </div>
      </body>
    </html>
  );
}
