"use client";

/**
 * ============================================================================
 * CloudWise — Workload Input Form (/components/WorkloadForm.tsx)
 * ============================================================================
 * Controlled form for editing workload parameters and applying demo presets.
 * All limits and VM options are imported directly from `/config/params.ts`.
 */

import {
  INPUT_LIMITS,
  RATE_CARD,
  WORKLOAD_PRESETS,
  type VmSize,
} from "@/config/params";
import type { WorkloadInput } from "@/lib/types";

interface WorkloadFormProps {
  input: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  onSave: () => void;
  isSaving: boolean;
  dbConfigured: boolean;
}

export default function WorkloadForm({
  input,
  onChange,
  onSave,
  isSaving,
  dbConfigured,
}: WorkloadFormProps) {
  function updateField<K extends keyof WorkloadInput>(
    key: K,
    value: WorkloadInput[K]
  ) {
    const next = { ...input, [key]: value };
    // Keep peakRps >= baseRps whenever baseRps increases.
    if (key === "baseRps" && next.peakRps < next.baseRps) {
      next.peakRps = next.baseRps;
    }
    onChange(next);
  }

  const vmSizes = Object.values(RATE_CARD.vm);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Workload Profile
          </h2>
          <p className="text-xs text-slate-500">
            Adjust traffic, users, storage, and egress to recalculate live.
          </p>
        </div>
      </div>

      {/* Quick Demo Presets */}
      <div className="mb-5">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          Demo Presets
        </p>
        <div className="grid grid-cols-2 gap-2">
          {WORKLOAD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange({ ...preset.workload })}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50"
            >
              <div className="text-xs font-semibold text-slate-800">
                {preset.label}
              </div>
              <div className="text-[11px] text-slate-500 line-clamp-1">
                {preset.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Scenario Name */}
      <div className="mb-4">
        <label className="mb-1 block text-xs font-medium text-slate-700">
          Scenario Name
        </label>
        <input
          type="text"
          maxLength={INPUT_LIMITS.scenarioNameMaxLength}
          value={input.scenarioName}
          onChange={(e) => updateField("scenarioName", e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {/* Traffic Inputs */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Base RPS
          </label>
          <input
            type="number"
            min={INPUT_LIMITS.baseRps.min}
            max={INPUT_LIMITS.baseRps.max}
            value={input.baseRps}
            onChange={(e) => updateField("baseRps", Number(e.target.value) || 1)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Peak RPS
          </label>
          <input
            type="number"
            min={input.baseRps}
            max={INPUT_LIMITS.peakRps.max}
            value={input.peakRps}
            onChange={(e) =>
              updateField(
                "peakRps",
                Math.max(input.baseRps, Number(e.target.value) || input.baseRps)
              )
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Peak Hours Slider */}
      <div className="mb-4">
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
          <span>Peak Hours / Day</span>
          <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
            {input.peakHoursPerDay} h / 24 h
          </span>
        </div>
        <input
          type="range"
          min={INPUT_LIMITS.peakHoursPerDay.min}
          max={INPUT_LIMITS.peakHoursPerDay.max}
          value={input.peakHoursPerDay}
          onChange={(e) =>
            updateField("peakHoursPerDay", Number(e.target.value))
          }
          className="w-full accent-indigo-600"
        />
      </div>

      {/* Users, Storage, Transfer Out */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Users (SaaS)
          </label>
          <input
            type="number"
            min={INPUT_LIMITS.users.min}
            max={INPUT_LIMITS.users.max}
            value={input.users}
            onChange={(e) => updateField("users", Number(e.target.value) || 1)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Storage (GB)
          </label>
          <input
            type="number"
            min={INPUT_LIMITS.storageGb.min}
            max={INPUT_LIMITS.storageGb.max}
            value={input.storageGb}
            onChange={(e) =>
              updateField("storageGb", Math.max(0, Number(e.target.value) || 0))
            }
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Egress (GB)
          </label>
          <input
            type="number"
            min={INPUT_LIMITS.transferOutGb.min}
            max={INPUT_LIMITS.transferOutGb.max}
            value={input.transferOutGb}
            onChange={(e) =>
              updateField(
                "transferOutGb",
                Math.max(0, Number(e.target.value) || 0)
              )
            }
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* IaaS VM Size Selector */}
      <div className="mb-5">
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          IaaS VM Tier (On-Demand &amp; Reserved)
        </label>
        <div className="grid grid-cols-3 gap-2">
          {vmSizes.map((vm) => {
            const active = input.vmSize === vm.id;
            return (
              <button
                key={vm.id}
                type="button"
                onClick={() => updateField("vmSize", vm.id as VmSize)}
                className={`rounded-lg border px-2.5 py-2 text-center transition ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                }`}
              >
                <div className="text-xs font-semibold">{vm.label}</div>
                <div
                  className={`text-[11px] ${
                    active ? "text-indigo-100" : "text-slate-500"
                  }`}
                >
                  ₹{vm.hourlyRateInr}/h · {vm.capacityRps} rps
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Save to Neon Postgres */}
      <button
        type="button"
        onClick={onSave}
        disabled={isSaving || !dbConfigured}
        className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {isSaving
          ? "Saving to Neon Postgres..."
          : dbConfigured
          ? "Save Scenario to Neon Postgres"
          : "Configure DATABASE_URL to Save Scenarios"}
      </button>
    </section>
  );
}
