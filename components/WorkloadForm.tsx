"use client";

/**
 * ============================================================================
 * CloudWise — 24-Hour Workload Form (/components/WorkloadForm.tsx)
 * ============================================================================
 * Collects:
 *   - Users, Storage (GB), Data-Out (GB)
 *   - OS-control toggle (`needsOsControl`) & Data-on-campus toggle (`dataOnCampus`)
 *   - Optional organizational toggles (`offTheShelf`, `sharedByStartups`)
 *   - 24 hourly RPS inputs (00:00–23:00), fillable via "College ERP" or
 *     "Food delivery" templates from `/config/params.ts`
 *
 * Uses `noValidate` so our pure `/lib/validation.ts` validator displays clear,
 * consistent inline errors (no negatives, all 24 values required).
 */

import { WORKLOAD_TEMPLATES } from "@/config/params";
import { formatHour } from "@/lib/format";
import type {
  WorkloadFormDraft,
  WorkloadFormErrors,
} from "@/lib/validation";

interface WorkloadFormProps {
  draft: WorkloadFormDraft;
  errors: WorkloadFormErrors;
  isSubmitting?: boolean;
  onChange: (next: WorkloadFormDraft) => void;
  onSubmit: () => void;
}

export default function WorkloadForm({
  draft,
  errors,
  isSubmitting = false,
  onChange,
  onSubmit,
}: WorkloadFormProps) {
  function applyTemplate(
    template: (typeof WORKLOAD_TEMPLATES)[keyof typeof WORKLOAD_TEMPLATES]
  ) {
    onChange({
      users: String(template.users),
      hourlyRps: template.hourlyRps.map(String),
      storageGB: String(template.storageGB),
      dataOutGB: String(template.dataOutGB),
      needsOsControl: template.needsOsControl,
      dataOnCampus: template.dataOnCampus,
      offTheShelf: template.offTheShelf,
      sharedByStartups: template.sharedByStartups,
    });
  }

  function updateHour(hourIndex: number, value: string) {
    const nextHours = [...draft.hourlyRps];
    nextHours[hourIndex] = value;
    onChange({ ...draft, hourlyRps: nextHours });
  }

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmit();
  }

  const templates = [
    WORKLOAD_TEMPLATES.collegeErp,
    WORKLOAD_TEMPLATES.foodDelivery,
  ];

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      {/* Header + Template Buttons */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Workload Configuration
          </h2>
          <p className="text-xs text-slate-500">
            Load a template or enter your 24-hour traffic profile and submit.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl)}
              title={tpl.description}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              Template: {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Core Numeric Fields: Users, Storage GB, Data-Out GB */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="field-users"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Users
          </label>
          <input
            id="field-users"
            type="number"
            inputMode="numeric"
            value={draft.users}
            onChange={(e) => onChange({ ...draft, users: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
              errors.users
                ? "border-rose-400 bg-rose-50/40 focus:ring-rose-100"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {errors.users && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.users}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="field-storage"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Storage (GB)
          </label>
          <input
            id="field-storage"
            type="number"
            inputMode="numeric"
            value={draft.storageGB}
            onChange={(e) => onChange({ ...draft, storageGB: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
              errors.storageGB
                ? "border-rose-400 bg-rose-50/40 focus:ring-rose-100"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {errors.storageGB && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.storageGB}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="field-dataout"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Data-Out / Egress (GB)
          </label>
          <input
            id="field-dataout"
            type="number"
            inputMode="numeric"
            value={draft.dataOutGB}
            onChange={(e) => onChange({ ...draft, dataOutGB: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
              errors.dataOutGB
                ? "border-rose-400 bg-rose-50/40 focus:ring-rose-100"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {errors.dataOutGB && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.dataOutGB}
            </p>
          )}
        </div>
      </div>

      {/* Policy & Qualification Toggles */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div>
            <div className="text-xs font-semibold text-slate-800">
              OS Control
            </div>
            <div className="text-[11px] text-slate-500">Root / kernel access</div>
          </div>
          <input
            type="checkbox"
            checked={draft.needsOsControl}
            onChange={(e) =>
              onChange({ ...draft, needsOsControl: e.target.checked })
            }
            className="h-4 w-4 accent-indigo-600"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div>
            <div className="text-xs font-semibold text-slate-800">
              Data On Campus
            </div>
            <div className="text-[11px] text-slate-500">Local residency</div>
          </div>
          <input
            type="checkbox"
            checked={draft.dataOnCampus}
            onChange={(e) =>
              onChange({ ...draft, dataOnCampus: e.target.checked })
            }
            className="h-4 w-4 accent-indigo-600"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div>
            <div className="text-xs font-semibold text-slate-800">
              Off-the-Shelf
            </div>
            <div className="text-[11px] text-slate-500">Ready-made app</div>
          </div>
          <input
            type="checkbox"
            checked={draft.offTheShelf}
            onChange={(e) =>
              onChange({ ...draft, offTheShelf: e.target.checked })
            }
            className="h-4 w-4 accent-indigo-600"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div>
            <div className="text-xs font-semibold text-slate-800">
              Shared Startups
            </div>
            <div className="text-[11px] text-slate-500">Peer community</div>
          </div>
          <input
            type="checkbox"
            checked={draft.sharedByStartups}
            onChange={(e) =>
              onChange({ ...draft, sharedByStartups: e.target.checked })
            }
            className="h-4 w-4 accent-indigo-600"
          />
        </label>
      </div>

      {/* 24 Hourly Traffic Inputs (RPS) */}
      <div className="mb-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            24-Hour Traffic Profile (Requests / sec)
          </label>
          <span className="text-[11px] text-slate-500">
            All 24 hours required (≥ 0)
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
          {draft.hourlyRps.map((val, hour) => {
            const hourErr = errors.hourlyErrors[hour];
            return (
              <div key={hour} className="flex flex-col">
                <label
                  htmlFor={`hour-${hour}`}
                  className="mb-0.5 text-[10px] font-medium text-slate-500"
                >
                  {formatHour(hour)}
                </label>
                <input
                  id={`hour-${hour}`}
                  type="number"
                  inputMode="numeric"
                  value={val}
                  onChange={(e) => updateHour(hour, e.target.value)}
                  className={`w-full rounded-md border px-2 py-1.5 text-xs focus:outline-none focus:ring-2 ${
                    hourErr
                      ? "border-rose-400 bg-rose-50/60 focus:ring-rose-100"
                      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                  }`}
                />
                {hourErr && (
                  <span className="mt-0.5 text-[10px] font-medium text-rose-600">
                    {hourErr}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {errors.hourlyRps && (
          <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {errors.hourlyRps}
          </p>
        )}
      </div>

      {/* Submit Button */}
      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400 sm:w-auto"
        >
          {isSubmitting ? "Estimating..." : "Analyze Workload"}
        </button>
      </div>
    </form>
  );
}
