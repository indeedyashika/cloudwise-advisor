"use client";

/**
 * ============================================================================
 * CloudWise — Left-Column Workload Form (/components/WorkloadForm.tsx)
 * ============================================================================
 * Features:
 *   - Template chips ("College ERP", "Food delivery") as `<PillTabs>`
 *   - Rounded inputs for Users, Storage GB, Data-Out GB
 *   - Tactile pill switch toggles for "OS-level control" & "Data must stay on campus"
 *   - Compact 24-bar mini editor: each hour is a draggable orange bar on a peach
 *     track with the hour label below, plus a synchronized numeric input for exact
 *     typing (and validation testing).
 *   - Inline validation messages rendered as small red pills under each field.
 */

import { useRef, useState } from "react";
import { Card, PillTabs } from "@/components/ui";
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

type TemplateId = "college-erp" | "food-delivery";

const TEMPLATE_TABS = [
  { id: "college-erp" as const, label: WORKLOAD_TEMPLATES.collegeErp.label },
  { id: "food-delivery" as const, label: WORKLOAD_TEMPLATES.foodDelivery.label },
];

/** Reusable tactile pill toggle switch. */
function PillToggle({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onToggle(!checked)}
      className={`flex w-full items-center justify-between gap-3 rounded-full border px-4 py-2.5 text-left transition ${
        checked
          ? "border-accent/40 bg-peach/70"
          : "border-line bg-canvas hover:bg-surface-alt"
      }`}
    >
      <div className="min-w-0">
        <div className="truncate text-xs font-bold text-ink">{label}</div>
        <div className="truncate text-[11px] text-muted">{description}</div>
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
          checked ? "bg-accent" : "bg-line"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-surface shadow-sm transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}

export default function WorkloadForm({
  draft,
  errors,
  isSubmitting = false,
  onChange,
  onSubmit,
}: WorkloadFormProps) {
  const [activeTemplate, setActiveTemplate] =
    useState<TemplateId>("college-erp");
  const [selectedHour, setSelectedHour] = useState<number>(12);
  const draggingHourRef = useRef<number | null>(null);

  function applyTemplate(id: TemplateId) {
    setActiveTemplate(id);
    const tpl =
      id === "college-erp"
        ? WORKLOAD_TEMPLATES.collegeErp
        : WORKLOAD_TEMPLATES.foodDelivery;
    onChange({
      users: String(tpl.users),
      hourlyRps: tpl.hourlyRps.map(String),
      storageGB: String(tpl.storageGB),
      dataOutGB: String(tpl.dataOutGB),
      needsOsControl: tpl.needsOsControl,
      dataOnCampus: tpl.dataOnCampus,
      offTheShelf: tpl.offTheShelf,
      sharedByStartups: tpl.sharedByStartups,
    });
  }

  function updateHour(hourIndex: number, value: string) {
    const nextHours = [...draft.hourlyRps];
    nextHours[hourIndex] = value;
    onChange({ ...draft, hourlyRps: nextHours });
  }

  // Dynamic ceiling for the 24-bar editor so bars stay proportional & draggable.
  const numericHours = draft.hourlyRps.map((v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  const chartMaxRps = Math.max(800, ...numericHours);

  function updateHourFromPointer(
    hourIndex: number,
    clientY: number,
    trackEl: HTMLElement
  ) {
    const rect = trackEl.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / rect.height;
    const clamped = Math.max(0, Math.min(1, ratio));
    const snappedRps = Math.round((clamped * chartMaxRps) / 10) * 10;
    updateHour(hourIndex, String(snappedRps));
  }

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmit();
  }

  const selectedHourValue = draft.hourlyRps[selectedHour] ?? "";
  const selectedHourError = errors.hourlyErrors[selectedHour];

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={handleFormSubmit} noValidate className="space-y-5">
        {/* Header + Template PillTabs */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
              Workload
            </span>
            <span className="text-[11px] font-medium text-muted">
              30-day model
            </span>
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-ink">
              Workload Parameters
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Choose a template or drag any bar below.
            </p>
          </div>
          <PillTabs
            ariaLabel="Workload templates"
            options={TEMPLATE_TABS}
            value={activeTemplate}
            onChange={applyTemplate}
            className="w-full justify-between"
          />
        </div>

        {/* Rounded Inputs: Users, Storage GB, Data-Out GB */}
        <div className="space-y-3">
          <div>
            <label
              htmlFor="field-users"
              className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted"
            >
              Users
            </label>
            <input
              id="field-users"
              type="number"
              inputMode="numeric"
              value={draft.users}
              onChange={(e) => onChange({ ...draft, users: e.target.value })}
              className={`w-full rounded-full border bg-canvas px-4 py-2.5 text-sm font-bold tabular-nums text-ink focus:bg-surface focus:outline-none focus:ring-2 ${
                errors.users
                  ? "border-danger bg-danger-tint/40 focus:ring-danger/20"
                  : "border-line focus:border-accent focus:ring-peach"
              }`}
            />
            {errors.users && (
              <p className="mt-1.5 inline-block rounded-full bg-danger-tint px-3 py-0.5 text-[11px] font-bold text-danger">
                {errors.users}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="field-storage"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted"
              >
                Storage (GB)
              </label>
              <input
                id="field-storage"
                type="number"
                inputMode="numeric"
                value={draft.storageGB}
                onChange={(e) =>
                  onChange({ ...draft, storageGB: e.target.value })
                }
                className={`w-full rounded-full border bg-canvas px-4 py-2.5 text-sm font-bold tabular-nums text-ink focus:bg-surface focus:outline-none focus:ring-2 ${
                  errors.storageGB
                    ? "border-danger bg-danger-tint/40 focus:ring-danger/20"
                    : "border-line focus:border-accent focus:ring-peach"
                }`}
              />
              {errors.storageGB && (
                <p className="mt-1.5 inline-block rounded-full bg-danger-tint px-3 py-0.5 text-[11px] font-bold text-danger">
                  {errors.storageGB}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="field-dataout"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted"
              >
                Data-Out (GB)
              </label>
              <input
                id="field-dataout"
                type="number"
                inputMode="numeric"
                value={draft.dataOutGB}
                onChange={(e) =>
                  onChange({ ...draft, dataOutGB: e.target.value })
                }
                className={`w-full rounded-full border bg-canvas px-4 py-2.5 text-sm font-bold tabular-nums text-ink focus:bg-surface focus:outline-none focus:ring-2 ${
                  errors.dataOutGB
                    ? "border-danger bg-danger-tint/40 focus:ring-danger/20"
                    : "border-line focus:border-accent focus:ring-peach"
                }`}
              />
              {errors.dataOutGB && (
                <p className="mt-1.5 inline-block rounded-full bg-danger-tint px-3 py-0.5 text-[11px] font-bold text-danger">
                  {errors.dataOutGB}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Pill Toggles: OS-level control & Data must stay on campus */}
        <div className="space-y-2">
          <PillToggle
            label="OS-level control"
            description="Requires root / custom kernel (IaaS)"
            checked={draft.needsOsControl}
            onToggle={(next) => onChange({ ...draft, needsOsControl: next })}
          />
          <PillToggle
            label="Data must stay on campus"
            description="Local residency (Private / Hybrid)"
            checked={draft.dataOnCampus}
            onToggle={(next) => onChange({ ...draft, dataOnCampus: next })}
          />
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() =>
                onChange({ ...draft, offTheShelf: !draft.offTheShelf })
              }
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                draft.offTheShelf
                  ? "border-accent bg-peach text-accent"
                  : "border-line bg-canvas text-muted hover:text-ink"
              }`}
            >
              {draft.offTheShelf ? "✓ " : ""}Off-the-shelf
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...draft,
                  sharedByStartups: !draft.sharedByStartups,
                })
              }
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                draft.sharedByStartups
                  ? "border-accent bg-peach text-accent"
                  : "border-line bg-canvas text-muted hover:text-ink"
              }`}
            >
              {draft.sharedByStartups ? "✓ " : ""}Shared startups
            </button>
          </div>
        </div>

        {/* Compact 24-Bar Mini Editor (Draggable + Typeable) */}
        <div className="rounded-inner bg-canvas p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink">
                24-Hour Traffic (RPS)
              </div>
              <div className="text-[11px] text-muted">
                Drag any bar or click to type exact RPS
              </div>
            </div>
            <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-ink shadow-sm">
              Peak {Math.max(...numericHours)} rps
            </span>
          </div>

          {/* 24 Draggable Bars on Peach Tracks (scroll-safe at 375px) */}
          <div className="no-scrollbar overflow-x-auto pb-1">
            <div className="grid min-w-[272px] grid-cols-[repeat(24,minmax(0,1fr))] gap-0.5 select-none sm:gap-1">
            {draft.hourlyRps.map((rawVal, hour) => {
              const numVal = numericHours[hour];
              const pct = Math.max(
                numVal > 0 ? 6 : 0,
                Math.min(100, Math.round((numVal / chartMaxRps) * 100))
              );
              const isSelected = hour === selectedHour;
              const hasErr = Boolean(errors.hourlyErrors[hour]);

              return (
                <div
                  key={hour}
                  className="flex flex-col items-center"
                  title={`${formatHour(hour)}: ${rawVal || "empty"} rps`}
                >
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label={`Traffic at ${formatHour(hour)}`}
                    aria-valuemin={0}
                    aria-valuemax={chartMaxRps}
                    aria-valuenow={numVal}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      draggingHourRef.current = hour;
                      setSelectedHour(hour);
                      updateHourFromPointer(hour, e.clientY, e.currentTarget);
                    }}
                    onPointerMove={(e) => {
                      if (draggingHourRef.current === hour) {
                        updateHourFromPointer(hour, e.clientY, e.currentTarget);
                      }
                    }}
                    onPointerUp={() => {
                      draggingHourRef.current = null;
                    }}
                    onClick={() => setSelectedHour(hour)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowUp") {
                        e.preventDefault();
                        updateHour(hour, String(numVal + 10));
                      } else if (e.key === "ArrowDown") {
                        e.preventDefault();
                        updateHour(hour, String(Math.max(0, numVal - 10)));
                      }
                    }}
                    className={`relative flex h-28 w-full cursor-ns-resize items-end overflow-hidden rounded-full transition ${
                      hasErr
                        ? "bg-danger-tint ring-2 ring-danger"
                        : isSelected
                        ? "bg-peach ring-2 ring-ink"
                        : "bg-peach hover:ring-1 hover:ring-accent"
                    }`}
                  >
                    <div
                      className="w-full rounded-full bg-gradient-to-t from-accent to-accent-light transition-all duration-75"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span
                    className={`mt-1.5 text-[9px] font-bold tabular-nums ${
                      isSelected ? "text-ink" : "text-subtle"
                    }`}
                  >
                    {hour % 3 === 0 || isSelected ? hour : "·"}
                  </span>
                </div>
              );
            })}
            </div>
          </div>

          {/* Synchronized Numeric Input for the Selected Bar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface px-3.5 py-2 shadow-sm">
            <label
              htmlFor="selected-hour-rps"
              className="text-xs font-bold text-ink"
            >
              Hour {formatHour(selectedHour)}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="selected-hour-rps"
                type="number"
                inputMode="numeric"
                value={selectedHourValue}
                onChange={(e) => updateHour(selectedHour, e.target.value)}
                className={`w-24 rounded-full border bg-canvas px-3 py-1 text-right text-xs font-bold tabular-nums text-ink focus:bg-surface focus:outline-none focus:ring-2 ${
                  selectedHourError
                    ? "border-danger bg-danger-tint/40 focus:ring-danger/20"
                    : "border-line focus:border-accent focus:ring-peach"
                }`}
              />
              <span className="text-[11px] font-semibold text-muted">rps</span>
            </div>
          </div>

          {selectedHourError && (
            <p className="mt-2 inline-block rounded-full bg-danger-tint px-3 py-0.5 text-[11px] font-bold text-danger">
              {formatHour(selectedHour)}: {selectedHourError}
            </p>
          )}

          {errors.hourlyRps && (
            <p className="mt-2 inline-block rounded-full bg-danger-tint px-3 py-1 text-[11px] font-bold text-danger">
              {errors.hourlyRps}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-gradient-to-r from-accent to-accent-light px-6 py-3 text-sm font-bold text-surface shadow-accent transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Estimating..." : "Analyze Workload"}
        </button>
      </form>
    </Card>
  );
}
