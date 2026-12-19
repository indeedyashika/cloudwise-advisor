"use client";

/**
 * ============================================================================
 * CloudWise — Global Error Boundary (/app/global-error.tsx)
 * ============================================================================
 */

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-canvas px-4 font-sans text-ink">
        <div className="max-w-md rounded-card bg-surface p-8 text-center shadow-card">
          <h1 className="text-xl font-bold">CloudWise encountered an error</h1>
          <p className="mt-2 text-sm text-muted">
            Please reload the page or try again. Your data is safe and nothing
            was written to disk.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-surface"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
