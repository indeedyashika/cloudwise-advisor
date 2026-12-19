"use client";

/**
 * ============================================================================
 * CloudWise — Delete Scenario Button (/components/DeleteScenarioButton.tsx)
 * ============================================================================
 * Calls `DELETE /api/scenarios/[id]` (Neon Postgres) with a confirmation step,
 * then either refreshes the current `/scenarios` list or navigates back to
 * `/scenarios` when triggered from `/scenario/[id]`.
 */

import { useRouter } from "next/navigation";
import { useState } from "react";

interface DeleteScenarioButtonProps {
  id: string;
  name: string;
  /** When true, navigates to `/scenarios` after deletion (used on `/scenario/[id]`). */
  redirectOnDelete?: boolean;
}

export default function DeleteScenarioButton({
  id,
  name,
  redirectOnDelete = false,
}: DeleteScenarioButtonProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete saved scenario "${name}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/scenarios/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        window.alert(data.error ?? "Could not delete scenario.");
        return;
      }

      if (redirectOnDelete) {
        router.push("/scenarios");
      }
      router.refresh();
    } catch {
      window.alert("Network error while deleting scenario.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleDelete()}
      disabled={isDeleting}
      aria-label={`Delete scenario ${name}`}
      className="rounded-full bg-danger-tint px-3.5 py-1.5 text-xs font-bold text-danger transition hover:bg-danger hover:text-surface disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isDeleting ? "Deleting..." : "Delete"}
    </button>
  );
}
