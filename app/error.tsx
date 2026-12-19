"use client";

/**
 * ============================================================================
 * CloudWise — Route Error Boundary (/app/error.tsx)
 * ============================================================================
 */

import Link from "next/link";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4">
      <div className="max-w-md rounded-card bg-surface p-8 text-center shadow-card">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-danger-tint text-base font-extrabold text-danger">
          !
        </div>
        <h1 className="mt-4 text-xl font-bold text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted">
          CloudWise hit an unexpected error while rendering this page.
          {error.digest ? ` (Ref: ${error.digest})` : ""}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-full bg-gradient-to-r from-accent to-accent-light px-5 py-2.5 text-xs font-bold text-surface shadow-accent"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-surface"
          >
            Back to Advisor
          </Link>
        </div>
      </div>
    </div>
  );
}
