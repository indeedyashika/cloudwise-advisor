"use client";

/**
 * ============================================================================
 * CloudWise — Scenario Comparison Selector (/components/CompareSelector.tsx)
 * ============================================================================
 * Two dropdowns populated from saved Neon Postgres scenarios that navigate
 * to `/compare?a=<idA>&b=<idB>` so comparisons are shareable via URL.
 */

import { useRouter } from "next/navigation";
import { useState } from "react";

export interface ScenarioOption {
  id: string;
  name: string;
  createdAt: string;
}

interface CompareSelectorProps {
  options: ScenarioOption[];
  initialA: string;
  initialB: string;
}

export default function CompareSelector({
  options,
  initialA,
  initialB,
}: CompareSelectorProps) {
  const router = useRouter();
  const [selectedA, setSelectedA] = useState(initialA);
  const [selectedB, setSelectedB] = useState(initialB);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedA) params.set("a", selectedA);
    if (selectedB) params.set("b", selectedB);
    const qs = params.toString();
    router.push(qs ? `/compare?${qs}` : "/compare");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <label
            htmlFor="compare-a"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Scenario A
          </label>
          <select
            id="compare-a"
            value={selectedA}
            onChange={(e) => setSelectedA(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">-- Select Scenario A --</option>
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name} ({opt.id.slice(0, 8)})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5">
          <label
            htmlFor="compare-b"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Scenario B
          </label>
          <select
            id="compare-b"
            value={selectedB}
            onChange={(e) => setSelectedB(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">-- Select Scenario B --</option>
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name} ({opt.id.slice(0, 8)})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Compare
          </button>
        </div>
      </div>
    </form>
  );
}
