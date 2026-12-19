"use client";

/**
 * ============================================================================
 * CloudWise — Route Error Boundary (/app/error.tsx)
 * ============================================================================
 * Catches unexpected runtime errors in any page segment and presents a
 * friendly recovery screen without leaking stack traces or secrets.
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
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-base font-bold text-rose-600">
          !
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          CloudWise hit an unexpected error while rendering this page.
          {error.digest ? ` (Ref: ${error.digest})` : ""}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Advisor
          </Link>
        </div>
      </div>
    </div>
  );
}
