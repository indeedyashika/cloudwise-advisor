# CloudWise

## 1. Project Overview

- **Project Name:** CloudWise
- **Name:** Yashika Nayak
- **Class:** CSE - 35
- **Roll No:** `2500320101354`
- **Problem:** `2`
- **Summary:** Cloud service-model, elasticity, and 30-day cost advisor comparing IaaS, PaaS, SaaS, and on-premises.

---

## 2. System Parameters

All system parameters, rate-card prices, scaling constants, recommendation thresholds, and validation limits live in a single source of truth: [`config/params.ts`](config/params.ts). No magic numbers exist in `/lib` or `/components`.

### Core Scaling & Sizing Formula

```text
Instances needed = max(minInstances, ceil(rps / (capacity × targetUtilisation)))
                 = max(1, ceil(rps / (capacity × 0.7)))
```

| Parameter | Value | Source in `config/params.ts` |
| --- | --- | --- |
| Target utilisation | `0.7` (70%) | `SCALING_PARAMS.targetUtilisation` |
| Minimum instances | `1` | `SCALING_PARAMS.minInstances` |
| Scale-up delay | `1 hour` | `SCALING_PARAMS.scaleUpDelayHours` |
| Billing month | `30 days` (`720 hours`) | `SCALING_PARAMS.daysPerMonth` / `hoursPerMonth` |
| Break-even horizon | `48 months` | `TCO_HORIZONS.breakEvenHorizonMonths` |
| Bursty traffic threshold | `peak / avg > 3` | `RECOMMENDATION_PARAMS.burstyPeakToAvgRatio` |
| Few-users SaaS threshold | `≤ 50 users` | `RECOMMENDATION_PARAMS.fewUsersThreshold` |

### Rate Card (INR)

| Model / Resource | Rate | Capacity / Rule |
| --- | --- | --- |
| **VM Small** (On-Demand IaaS) | `₹4/hour` | `100 rps` (`70 rps` @ 70%) |
| **VM Medium** (On-Demand IaaS) | `₹8/hour` | `200 rps` (`140 rps` @ 70%) |
| **VM Large** (On-Demand IaaS) | `₹16/hour` | `400 rps` (`280 rps` @ 70%) |
| **Reserved IaaS** | `40% off` On-Demand | Billed `720 h/month` at peak instance count |
| **Mixed IaaS** | Reserved baseline (`k`) + On-Demand excess | Searches all VM sizes & breakpoints `k` |
| **PaaS** | `₹6/hour` | `150 rps` (`105 rps` @ 70%). Scales hourly using the same formula and 1-hour scale-up delay |
| **SaaS** | `₹150/user/month` | Storage and transfer out included (`₹0`) |
| **On-Premises** | `₹2,40,000` over `36 months` + `₹3,000/month` | VM Large equivalent (`400 rps/server`) |
| **Storage** | `₹2/GB-month` | Applied to IaaS, PaaS, On-Premises |
| **Transfer Out (Egress)** | `₹5/GB` | Applied to IaaS, PaaS, On-Premises |

Assumption: PaaS follows the same scale-up delay rule as IaaS; the one-instance-at-a-time wording is treated as per-instance granularity.

---

## 3. Technical Architecture

```text
┌───────────────────────────┐        HTTPS         ┌───────────────────────────────────────┐
│   User Browser (Client)   │ ───────────────────► │          Vercel (PaaS)                │
│  • React / Tailwind UI    │                      │  • Next.js 14 App Router (Frontend)   │
│  • Recharts Charts        │ ◄─────────────────── │  • Serverless API Routes (Backend)    │
│  • jsPDF Client Export    │        JSON/HTML     │  • Pure Engines in /lib (Stateless)   │
└───────────────────────────┘                      └───────────────────┬───────────────────┘
                                                                       │ HTTPS SQL
                                                                       │ (@neondatabase/serverless)
                                                                       ▼
┌───────────────────────────┐        Git Push      ┌───────────────────────────────────────┐
│      GitHub (SaaS)        │ ───────────────────► │       Neon Postgres (PaaS/DBaaS)      │
│  • Source Control & CI    │   (Triggers Vercel)  │  • scenarios(id, name, workload,      │
└───────────────────────────┘                      │              result, created_at)      │
                                                   └───────────────────────────────────────┘
```

| Layer | Technology | Where It Runs | Service Model | Why |
| --- | --- | --- | --- | --- |
| **Frontend** | Next.js 14 App Router, React 18, TypeScript, Tailwind CSS, Recharts, jsPDF | Vercel Serverless + User Browser | **Vercel = PaaS** | Managed runtime with no servers to patch and automatic serverless scaling. |
| **Backend** | Next.js App Router Route Handlers (`/api/*`) + pure TypeScript modules in `/lib` | Vercel Serverless Functions (stateless) | **Vercel = PaaS** | Managed runtime with no servers to patch and automatic serverless scaling. |
| **Database** | PostgreSQL (`@neondatabase/serverless` over HTTPS) | Neon Serverless Cloud | **Neon = PaaS / DBaaS** | Managed Postgres with scale-to-zero compute and built-in pooling. |
| **Storage** | Zero local disk storage (stateless); PDF generated in-browser; JSONB stored in Neon | User Browser (PDF) + Neon Postgres (JSONB) | **Neon = PaaS / DBaaS** | Managed Postgres with scale-to-zero compute and no local server disk. |
| **Source Control** | Git repository & Vercel auto-deploy integration | GitHub Cloud | **GitHub = SaaS** | Hosted source control with built-in Git-triggered CI/CD to Vercel. |

---

## 4. Proof of Zero Cost

| Service / Tool | Plan / Tier | Free-Tier Allowance | Cost |
| --- | --- | --- | --- |
| **Vercel** | Hobby (Free) | Free Next.js hosting, serverless functions, HTTPS, preview deploys | `₹0` |
| **Neon Postgres** | Free Tier | Free serverless Postgres project, 1 GB storage, 100 compute-hours, auto-suspend | `₹0` |
| **GitHub** | Free | Free public/private Git repositories and Vercel integration | `₹0` |
| **Libraries** | Open Source (MIT/Apache) | Next.js, TypeScript, Tailwind, Recharts, Vitest, jsPDF, jspdf-autotable | `₹0` |

**No credit or debit card was entered and no paid plan or trial was started on any service.**

---

## 5. Scaling to 800 Users

### What Fails First
1. **Neon Postgres Connection Limits:** Under 800 concurrent users saving or loading scenarios, opening traditional long-lived TCP Postgres connections per request quickly hits free-tier concurrent connection caps and causes `too many clients` errors.
2. **Cold Starts:**
   - **Neon scale-to-zero:** After idle periods, Neon suspends compute; the first query incurs a ~500 ms–1.5 s wake-up latency.
   - **Vercel serverless functions:** Sudden traffic spikes spawn fresh Node.js isolates, adding cold-start latency on `/api/scenarios` and `/api/estimate`.

### How Serverless & Connection Pooling Handle It
- **HTTP Stateless Driver (`@neondatabase/serverless`):** Queries run over HTTPS rather than holding open persistent TCP sockets per serverless function, eliminating connection leaks.
- **Neon PgBouncer Pooling:** Using Neon's `-pooler` connection string multiplexes hundreds of short-lived serverless requests onto a small pool of backend Postgres connections.
- **Stateless Pure Compute:** All cost, recommendation, elasticity, break-even, and mixed-plan calculations live as pure functions in `/lib` with zero local disk state, allowing Vercel to scale horizontally across concurrent isolates effortlessly.
- **Static Prerendering & Client-Side PDF:** Pages like `/how-we-decide` are statically generated at build time, and PDF export runs 100% in the user's browser via `jsPDF`, removing CPU/memory load from the backend.

---

## 6. Setup and API

### Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional — calculator works statelessly without DB)
cp .env.example .env.local
# Paste your Neon Postgres connection string into DATABASE_URL in .env.local

# 3. Create the database table once
# Run db/schema.sql in the Neon SQL Editor

# 4. Run unit tests (36 Vitest tests)
npm test

# 5. Start local development server at http://localhost:3000
npm run dev

# 6. Verify production build
npm run build
```

### Environment Variables (`.env.example`)

Only variable names are committed in [`.env.example`](.env.example):

- `DATABASE_URL` — Neon Postgres pooled connection string (`sslmode=require`).
- `VERCEL_GIT_COMMIT_SHA` — Automatically injected by Vercel on deploy; defaults to `"local"` locally.

### API Endpoints

#### 1. `GET /health` (rewrite to `GET /api/health`)
```json
{
  "roll_no": "2500320101354",
  "problem": 2,
  "commit": "local"
}
```

#### 2. `POST /api/estimate`
**Request:**
```json
{
  "users": 1200,
  "hourlyRps": [15,10,10,10,10,15,30,60,120,260,320,300,240,280,310,290,220,110,60,45,40,30,25,20],
  "storageGB": 500,
  "dataOutGB": 300,
  "needsOsControl": false,
  "dataOnCampus": true
}
```
**Response (`200 OK`):**
```json
{
  "recommendation": {
    "serviceModel": "PaaS",
    "deploymentModel": "Private",
    "reasons": [
      "No OS control is needed for 1200 users, so PaaS minimizes operations overhead for a standard app.",
      "Data must stay on campus (dataOnCampus = true) with steady traffic (peak/avg = 2.71x), so Private (private/hybrid) is recommended."
    ]
  },
  "costs": {
    "onDemandIaaS": { "vmSize": "small", "compute": 6480, "storage": 1000, "transfer": 1500, "total": 8980 },
    "reservedIaaS": { "vmSize": "small", "compute": 8640, "storage": 1000, "transfer": 1500, "total": 11140 },
    "paas": { "compute": 7740, "storage": 1000, "transfer": 1500, "total": 10240 },
    "saas": { "compute": 180000, "storage": 0, "transfer": 0, "total": 180000 },
    "onPrem": { "compute": 19333.33, "storage": 1000, "transfer": 1500, "total": 21833.33 }
  },
  "elasticity": {
    "needed": [1,1,1,1,1,1,1,1,2,4,5,5,4,4,5,5,4,2,1,1,1,1,1,1],
    "provisioned": [1,1,1,1,1,1,1,1,1,2,4,5,4,4,4,5,4,2,1,1,1,1,1,1],
    "fixed": 5,
    "breachHours": [8,9,10,14],
    "fixedInstanceHours": 120,
    "neededInstanceHours": 54,
    "elasticInstanceHours": 49,
    "overProvisioningWastePct": 55,
    "moneySaved": 264
  },
  "breakEven": {
    "cheapestCloudModel": "onDemandIaaS",
    "cheapestCloudLabel": "On-Demand IaaS (VM Small)",
    "breakEvenMonth": null,
    "summarySentence": "On-prem never breaks even within 48 months against On-Demand IaaS (VM Small)."
  },
  "mixedIaaS": {
    "vmSize": "small",
    "reservedCount": 1,
    "peakInstances": 5,
    "reservedCompute": 1728,
    "onDemandCompute": 3600,
    "compute": 5328,
    "storage": 1000,
    "transfer": 1500,
    "total": 7828,
    "savingsVsOnDemand": 1152,
    "savingsVsReserved": 3312
  }
}
```
Returns `400 Bad Request` with `{ "error": "..." }` on invalid, negative, oversized, or non-24-length input.

#### 3. `POST /api/scenarios`
**Request:**
```json
{
  "name": "College ERP Estimate",
  "workload": {
    "users": 1200,
    "hourlyRps": [15,10,10,10,10,15,30,60,120,260,320,300,240,280,310,290,220,110,60,45,40,30,25,20],
    "storageGB": 500,
    "dataOutGB": 300,
    "needsOsControl": false,
    "dataOnCampus": true
  }
}
```
**Response (`201 Created`):**
```json
{
  "scenario": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "College ERP Estimate",
    "workload": { "...": "..." },
    "result": { "...": "..." },
    "createdAt": "2026-12-19T05:00:00.000Z"
  }
}
```

#### 4. `GET /api/scenarios`
**Response (`200 OK`):**
```json
{
  "configured": true,
  "scenarios": [
    { "id": "550e8400-e29b-41d4-a716-446655440000", "name": "College ERP Estimate", "createdAt": "2026-12-19T05:00:00.000Z" }
  ]
}
```

#### 5. `GET /api/scenarios/[id]`
- `GET` returns `200 OK` with `{ "scenario": { ... } }` or `404 Not Found` with `{ "error": "Scenario not found." }`.

---

## 7. Important Links

- **Live Deployment (Vercel):** https://cloudwise-advisor.vercel.app/
- **Health Endpoint:** https://cloudwise-advisor.vercel.app/health
- **How We Decide Page:** https://cloudwise-advisor.vercel.app/how-we-decide
- **Saved Scenarios Page:** https://cloudwise-advisor.vercel.app/scenarios
- **Compare Scenarios Page:** https://cloudwise-advisor.vercel.app/compare
- **GitHub Repository:** https://github.com/indeedyashika/cloudwise-advisor
- **Demo Video / Walkthrough:** https://drive.google.com/drive/folders/1HqGx7ZyFrms2ZWlMbrBZNXIKDDjlubfS?usp=drive_link

---

## 8. Declaration

I, **Yashika Nayak** (Class: **CSE - 35**, Roll No: `2500320101354`), declare that this CloudWise submission is my own work, and I understand and can explain every file, formula, architectural decision, and test case in this repository.

**AI Tools Used:** Claude (Anthropic) was used for planning, prompt writing and code review. Google Antigravity (Gemini) was used as an AI coding assistant for project scaffolding, writing unit tests, UI layout refinement, and documentation formatting. All pricing rules, capacity sizing formulas, edge-case checks, and test expectations were specified, reviewed, and verified by me.
