# CloudWise Technical Architecture

This document illustrates CloudWise's stateless, free-tier serverless architecture, deployment pipeline, and the cloud service model (`SaaS`, `PaaS`, `PaaS / DBaaS`) of every component.

## Architecture Diagram

```mermaid
flowchart LR
    Browser["User Browser (Client) — React UI, Recharts, jsPDF Export"]

    subgraph GitHub["GitHub (SaaS)"]
        Repo["Git Repository — Source Control"]
    end

    subgraph Vercel["Vercel (PaaS)"]
        Pages["Next.js 14 Pages — /, /how-we-decide, /scenarios, /scenario/[id], /compare"]
        subgraph API["Serverless API Routes (PaaS Functions)"]
            Est["POST /api/estimate — Cost, Elasticity, Recommend, Break-Even, Mixed"]
            Scen["GET and POST /api/scenarios, GET /api/scenarios/[id]"]
            Health["GET /health to /api/health — Roll No, Problem, Commit SHA"]
        end
        Lib["Pure /lib Engines + config/params.ts (Stateless, No Disk)"]
    end

    subgraph Neon["Neon Postgres (PaaS / DBaaS)"]
        DB[("scenarios Table — id uuid, name, workload jsonb, result jsonb, created_at")]
    end

    Browser -->|"HTTPS (HTML / JSON)"| Pages
    Browser -->|"HTTPS (JSON)"| Est
    Browser -->|"HTTPS (JSON)"| Scen
    Browser -->|"HTTPS (JSON)"| Health

    Pages --> Lib
    Est --> Lib
    Scen --> Lib

    Pages -->|"HTTPS SQL (@neondatabase/serverless)"| DB
    Scen -->|"HTTPS SQL (@neondatabase/serverless)"| DB

    Repo -->|"Git Push (CI/CD Auto-Deploy)"| Vercel
```

## Service-Model Summary

| Component | Platform | Service Model | Role |
| --- | --- | --- | --- |
| **Client** | User Browser | Client-side | Interactive workload form, Recharts charts, and in-browser `jsPDF` report export |
| **Frontend & Backend** | **Vercel** | **PaaS** | Hosts Next.js 14 App Router pages and stateless serverless API functions (`/api/estimate`, `/api/scenarios`, `/health`) |
| **Database** | **Neon Postgres** | **PaaS / DBaaS** | Managed serverless PostgreSQL storing saved `scenarios` as `jsonb` over HTTPS with connection pooling |
| **Source Control & CI/CD** | **GitHub** | **SaaS** | Hosts the Git repository and triggers automatic Vercel builds/deployments on push |
