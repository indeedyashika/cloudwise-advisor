"use client";

/**
 * ============================================================================
 * CloudWise — Global Error Boundary (/app/global-error.tsx)
 * ============================================================================
 * Last-resort boundary for errors thrown inside the root layout itself.
 */

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-900">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold">CloudWise encountered an error</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please reload the page or try again. Your data is safe and nothing
            was written to disk.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
