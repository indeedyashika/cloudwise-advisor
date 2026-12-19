"use client";

/**
 * ============================================================================
 * CloudWise — Scenario Comparison Selector (/components/CompareSelector.tsx)
 * ============================================================================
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
      className="rounded-card bg-surface p-6 shadow-card"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <label
            htmlFor="compare-a"
            className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted"
          >
            Scenario A
          </label>
          <select
            id="compare-a"
            value={selectedA}
            onChange={(e) => setSelectedA(e.target.value)}
            className="w-full rounded-full border border-line bg-canvas px-4 py-2.5 text-sm font-medium text-ink focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-peach"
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
            className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted"
          >
            Scenario B
          </label>
          <select
            id="compare-b"
            value={selectedB}
            onChange={(e) => setSelectedB(e.target.value)}
            className="w-full rounded-full border border-line bg-canvas px-4 py-2.5 text-sm font-medium text-ink focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-peach"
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
            className="w-full rounded-full bg-gradient-to-r from-accent to-accent-light px-5 py-2.5 text-sm font-bold text-surface shadow-accent transition hover:opacity-95"
          >
            Compare
          </button>
        </div>
      </div>
    </form>
  );
}
