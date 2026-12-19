/**
 * ============================================================================
 * CloudWise — Centralized Parameters & Rate Card (/config/params.ts)
 * ============================================================================
 * Architectural Rule:
 *   ALL tunable constants, pricing rates, scaling limits, and UI defaults live
 *   exclusively in this file. Business logic in `/lib` and components in `/app`
 *   import from here rather than hardcoding magic numbers.
 *
 * Viva Note:
 *   If cloud pricing changes (e.g., Reserved discount or egress cost), we edit
 *   only this single file and every calculation, API response, and UI label
 *   updates automatically.
 */

export const APP_META = {
  /** Submission metadata returned by GET /api/health (and /health rewrite). */
  studentName: "Yashika Nayak",
  className: "CSE - 35",
  rollNo: "2500320101354",
  problem: 2,
  liveUrl: "https://cloudwise-advisor.vercel.app",
  commitShaLength: 7,
  localCommitFallback: "local",
} as const;

export const SCALING_PARAMS = {
  /** Target CPU/throughput utilisation ceiling (70% leaves 30% headroom). */
  targetUtilisation: 0.7,
  /** Minimum running instances at all times for availability. */
  minInstances: 1,
  /** Hours required to provision and warm up additional capacity on scale-up. */
  scaleUpDelayHours: 1,
  /** Hours in one representative simulation day. */
  hoursPerDay: 24,
  /** Standard billing month length (30 days × 24 hours = 720 hours). */
  daysPerMonth: 30,
  hoursPerMonth: 720,
  /** Hour of the day (0-23) when the daily traffic peak window begins. */
  peakStartHour: 9,
} as const;

export const RATE_CARD = {
  /** Currency metadata for consistent Indian Rupee formatting. */
  currencyCode: "INR",
  currencySymbol: "₹",
  locale: "en-IN",

  /** IaaS Virtual Machine tiers (on-demand hourly rate & max RPS capacity). */
  vm: {
    small: {
      id: "small",
      label: "VM Small",
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium",
      label: "VM Medium",
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      id: "large",
      label: "VM Large",
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  },

  /** Reserved IaaS: 40% discount off on-demand, billed flat 720 h/month. */
  reservedIaaS: {
    discountRate: 0.4,
    billedHoursPerMonth: 720,
  },

  /** PaaS: managed platform instances that scale one instance per step. */
  paas: {
    hourlyRateInr: 6,
    capacityRps: 150,
    scaleStepInstances: 1,
  },

  /** SaaS: per-user monthly subscription (compute & hosting bundled). */
  saas: {
    monthlyRatePerUserInr: 150,
  },

  /**
   * On-Premises: hardware equivalent to VM Large (400 rps per server).
   * CapEx ₹2,40,000 amortized over 36 months + ₹3,000/month OpEx per server.
   */
  onPrem: {
    equivalentVmSize: "large",
    capacityRps: 400,
    hardwareCapexInr: 240_000,
    amortizationMonths: 36,
    monthlyOpexInr: 3_000,
  },

  /** Shared infrastructure add-ons (applied to IaaS, PaaS, and On-Prem). */
  storage: {
    ratePerGbMonthInr: 2,
  },
  transferOut: {
    ratePerGbInr: 5,
  },
} as const;

/** Horizon multipliers used for 1-year, 3-year TCO, and 48-month break-even. */
export const TCO_HORIZONS = {
  oneYearMonths: 12,
  threeYearMonths: 36,
  breakEvenHorizonMonths: 48,
} as const;

/** Decision thresholds used by `/lib/recommend.ts` rule evaluation. */
export const RECOMMENDATION_PARAMS = {
  /** Traffic is considered bursty when peak RPS / average RPS > 3. */
  burstyPeakToAvgRatio: 3,
  /** Maximum user count considered "few users" for off-the-shelf SaaS. */
  fewUsersThreshold: 50,
} as const;

/**
 * Core modeling assumptions displayed on `/how-we-decide` and mirrored by `/lib`.
 * Kept in `/config/params.ts` so every constant and assumption has one source.
 */
export const MODEL_ASSUMPTIONS = [
  "Billing month is fixed at 30 days (720 hours); the 24-hour RPS profile repeats daily.",
  "Target utilisation is 70% (0.7) with a minimum of 1 running instance at all times.",
  "On-Demand IaaS evaluates Small, Medium, and Large VMs hourly and automatically selects the cheapest tier.",
  "Reserved IaaS applies a 40% discount and bills 720 hours/month at peak hourly instance count.",
  "PaaS scales hourly at ₹6/h (150 rps capacity) and adds storage + outbound transfer.",
  "SaaS bills ₹150/user/month with storage and outbound transfer bundled (₹0 extra).",
  "On-Premises mirrors VM Large (400 rps/server), amortizing ₹2,40,000 CapEx over 36 months plus ₹3,000/month OpEx.",
  "Elastic scaling enforces a 1-hour scale-up delay (when needed[h] > needed[h-1], provisioned[h] stays at needed[h-1]); waste and savings are measured against needed instance-hours, and breach hours are reported separately.",
  "All monetary figures are rounded to 2 decimal places (paise) to avoid floating-point drift.",
] as const;

/**
 * 24-hour workload templates rendered on the home page.
 * Each template supplies exact 24 hourly RPS values (00:00–23:00) plus
 * realistic storage, egress, user count, and policy flags.
 */
export const WORKLOAD_TEMPLATES = {
  collegeErp: {
    id: "college-erp",
    label: "College ERP",
    description:
      "Campus attendance & grading portal — busy 09:00–17:00, data stays on campus.",
    users: 1200,
    hourlyRps: [
      15, 10, 10, 10, 10, 15, 30, 60, 120, 260, 320, 300,
      240, 280, 310, 290, 220, 110, 60, 45, 40, 30, 25, 20,
    ],
    storageGB: 500,
    dataOutGB: 300,
    needsOsControl: false,
    dataOnCampus: true,
    offTheShelf: false,
    sharedByStartups: false,
  },
  foodDelivery: {
    id: "food-delivery",
    label: "Food delivery",
    description:
      "Consumer ordering app — sharp lunch (12–14h) & dinner (19–22h) spikes.",
    users: 5000,
    hourlyRps: [
      25, 15, 10, 10, 10, 15, 25, 45, 70, 80, 95, 160,
      480, 520, 260, 110, 90, 120, 220, 640, 720, 560, 240, 80,
    ],
    storageGB: 800,
    dataOutGB: 1200,
    needsOsControl: false,
    dataOnCampus: false,
    offTheShelf: false,
    sharedByStartups: false,
  },
} as const;

/** Safe validation bounds for user inputs and API requests. */
export const INPUT_LIMITS = {
  baseRps: { min: 1, max: 10_000 },
  peakRps: { min: 1, max: 20_000 },
  peakHoursPerDay: { min: 0, max: 24 },
  hourlyRps: { min: 0, max: 1_000_000 },
  users: { min: 0, max: 10_000_000 },
  storageGb: { min: 0, max: 10_000_000 },
  transferOutGb: { min: 0, max: 10_000_000 },
  scenarioNameMaxLength: 80,
  maxSavedScenarios: 25,
} as const;

/** Default workload shown on initial page load. */
export const DEFAULT_WORKLOAD = {
  scenarioName: "SaaS Startup API",
  baseRps: 80,
  peakRps: 320,
  peakHoursPerDay: 6,
  users: 120,
  storageGb: 250,
  transferOutGb: 400,
  vmSize: "medium" as const,
};

/** One-click demo presets so examiners can test contrasting workloads live. */
export const WORKLOAD_PRESETS = [
  {
    id: "startup-api",
    label: "Startup API (Spiky)",
    description: "Low baseline traffic with a 6-hour daytime burst.",
    workload: DEFAULT_WORKLOAD,
  },
  {
    id: "small-internal-tool",
    label: "Internal Team App",
    description: "Small user base (25 users) — typically favors SaaS.",
    workload: {
      scenarioName: "Internal Team App",
      baseRps: 20,
      peakRps: 60,
      peakHoursPerDay: 8,
      users: 25,
      storageGb: 50,
      transferOutGb: 80,
      vmSize: "small" as const,
    },
  },
  {
    id: "steady-enterprise",
    label: "Steady Enterprise",
    description: "Sustained high RPS 24/7 — favors Reserved IaaS or On-Prem.",
    workload: {
      scenarioName: "Steady Enterprise",
      baseRps: 900,
      peakRps: 1100,
      peakHoursPerDay: 14,
      users: 2500,
      storageGb: 2000,
      transferOutGb: 1500,
      vmSize: "large" as const,
    },
  },
  {
    id: "flash-sale",
    label: "E-Commerce Flash Sale",
    description: "Sharp 3-hour spike exposing 1-hour scale-up delay.",
    workload: {
      scenarioName: "E-Commerce Flash Sale",
      baseRps: 100,
      peakRps: 900,
      peakHoursPerDay: 3,
      users: 1500,
      storageGb: 500,
      transferOutGb: 1200,
      vmSize: "medium" as const,
    },
  },
] as const;

export type VmSize = keyof typeof RATE_CARD.vm;
