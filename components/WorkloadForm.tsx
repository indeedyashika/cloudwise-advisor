"use client";

/**
 * ============================================================================
 * CloudWise — 24-Hour Workload Form (/components/WorkloadForm.tsx)
 * ============================================================================
 * Restyled with 28px white cards, peach template pills, black/orange accents,
 * and clear inline validation errors. Zero hard-coded hex values.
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
      className="rounded-card bg-surface p-6 shadow-card sm:p-7"
    >
      {/* Header + Template Pills */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
            Workload Input
          </span>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-ink">
            Configure Your 24-Hour Workload
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Pick a preset template or enter custom traffic, users, storage, and
            residency constraints.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl)}
              title={tpl.description}
              className="rounded-full bg-peach px-4 py-2 text-xs font-semibold text-accent transition hover:bg-accent hover:text-surface"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Core Numeric Fields: Users, Storage GB, Data-Out GB */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-inner bg-canvas p-4">
          <label
            htmlFor="field-users"
            className="block text-[11px] font-semibold uppercase tracking-wider text-muted"
          >
            Users
          </label>
          <input
            id="field-users"
            type="number"
            inputMode="numeric"
            value={draft.users}
            onChange={(e) => onChange({ ...draft, users: e.target.value })}
            className={`mt-2 w-full rounded-xl border bg-surface px-3.5 py-2.5 text-lg font-bold tabular-nums text-ink focus:outline-none focus:ring-2 ${
              errors.users
                ? "border-danger bg-danger-tint/40 focus:ring-danger/20"
                : "border-line focus:border-accent focus:ring-peach"
            }`}
          />
          {errors.users && (
            <p className="mt-1.5 text-xs font-medium text-danger">
              {errors.users}
            </p>
          )}
        </div>

        <div className="rounded-inner bg-canvas p-4">
          <label
            htmlFor="field-storage"
            className="block text-[11px] font-semibold uppercase tracking-wider text-muted"
          >
            Storage (GB)
          </label>
          <input
            id="field-storage"
            type="number"
            inputMode="numeric"
            value={draft.storageGB}
            onChange={(e) => onChange({ ...draft, storageGB: e.target.value })}
            className={`mt-2 w-full rounded-xl border bg-surface px-3.5 py-2.5 text-lg font-bold tabular-nums text-ink focus:outline-none focus:ring-2 ${
              errors.storageGB
                ? "border-danger bg-danger-tint/40 focus:ring-danger/20"
                : "border-line focus:border-accent focus:ring-peach"
            }`}
          />
          {errors.storageGB && (
            <p className="mt-1.5 text-xs font-medium text-danger">
              {errors.storageGB}
            </p>
          )}
        </div>

        <div className="rounded-inner bg-canvas p-4">
          <label
            htmlFor="field-dataout"
            className="block text-[11px] font-semibold uppercase tracking-wider text-muted"
          >
            Data-Out / Egress (GB)
          </label>
          <input
            id="field-dataout"
            type="number"
            inputMode="numeric"
            value={draft.dataOutGB}
            onChange={(e) => onChange({ ...draft, dataOutGB: e.target.value })}
            className={`mt-2 w-full rounded-xl border bg-surface px-3.5 py-2.5 text-lg font-bold tabular-nums text-ink focus:outline-none focus:ring-2 ${
              errors.dataOutGB
                ? "border-danger bg-danger-tint/40 focus:ring-danger/20"
                : "border-line focus:border-accent focus:ring-peach"
            }`}
          />
          {errors.dataOutGB && (
            <p className="mt-1.5 text-xs font-medium text-danger">
              {errors.dataOutGB}
            </p>
          )}
        </div>
      </div>

      {/* Policy & Qualification Toggles */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            key: "needsOsControl" as const,
            title: "OS Control",
            desc: "Root / kernel access",
          },
          {
            key: "dataOnCampus" as const,
            title: "Data On Campus",
            desc: "Local residency",
          },
          {
            key: "offTheShelf" as const,
            title: "Off-the-Shelf",
            desc: "Ready-made app",
          },
          {
            key: "sharedByStartups" as const,
            title: "Shared Startups",
            desc: "Peer community",
          },
        ].map((item) => {
          const checked = draft[item.key];
          return (
            <label
              key={item.key}
              className={`flex cursor-pointer items-center justify-between rounded-inner border px-4 py-3 transition ${
                checked
                  ? "border-accent/40 bg-peach/60"
                  : "border-line bg-surface-alt hover:bg-canvas"
              }`}
            >
              <div>
                <div className="text-xs font-bold text-ink">{item.title}</div>
                <div className="text-[11px] text-muted">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) =>
                  onChange({ ...draft, [item.key]: e.target.checked })
                }
                className="h-4 w-4 accent-accent"
              />
            </label>
          );
        })}
      </div>

      {/* 24 Hourly Traffic Inputs (RPS) */}
      <div className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold uppercase tracking-wider text-ink">
            24-Hour Traffic Profile (Requests / sec)
          </label>
          <span className="text-[11px] font-medium text-muted">
            All 24 hourly values required (≥ 0)
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
          {draft.hourlyRps.map((val, hour) => {
            const hourErr = errors.hourlyErrors[hour];
            return (
              <div key={hour} className="flex flex-col">
                <label
                  htmlFor={`hour-${hour}`}
                  className="mb-1 text-[10px] font-semibold text-subtle"
                >
                  {formatHour(hour)}
                </label>
                <input
                  id={`hour-${hour}`}
                  type="number"
                  inputMode="numeric"
                  value={val}
                  onChange={(e) => updateHour(hour, e.target.value)}
                  className={`w-full rounded-xl border bg-surface px-2.5 py-1.5 text-xs font-semibold tabular-nums text-ink focus:outline-none focus:ring-2 ${
                    hourErr
                      ? "border-danger bg-danger-tint/40 focus:ring-danger/20"
                      : "border-line focus:border-accent focus:ring-peach"
                  }`}
                />
                {hourErr && (
                  <span className="mt-0.5 text-[10px] font-semibold text-danger">
                    {hourErr}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {errors.hourlyRps && (
          <p className="mt-3 rounded-inner bg-danger-tint px-4 py-2.5 text-xs font-semibold text-danger">
            {errors.hourlyRps}
          </p>
        )}
      </div>

      {/* Submit Button */}
      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-gradient-to-r from-accent to-accent-light px-7 py-3 text-sm font-bold text-surface shadow-accent transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {isSubmitting ? "Estimating..." : "Analyze Workload"}
        </button>
      </div>
    </form>
  );
}
