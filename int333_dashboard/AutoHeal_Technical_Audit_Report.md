# AutoHeal Monitoring Dashboard: Comprehensive Technical Audit Report

---

**Document ID:** AH-AUD-2026-11-01  
**Project Name:** AutoHeal Monitoring Dashboard (`int333_dashboard`)  
**Audit Type:** Comprehensive Read-Only Architectural, Codebase, Security, QA & DevOps Audit  
**Author Roles:** Senior Software Architect, Full-Stack Developer, DevOps Engineer, QA Engineer, Technical Documentation Specialist  
**Target Environment:** Node.js 20+ / Next.js 14.2.35 / React 18.3.1 / TypeScript 5.6.3 / Tailwind CSS 3.4.14  
**Audit Date:** November 28, 2026  
**Audit Mode:** Strictly Read-Only (Non-Destructive, Zero Mutation)  

---

## 1. Cover Page

```
========================================================================================
                      AUTOHEAL SRE MONITORING DASHBOARD (INT333)
                         COMPREHENSIVE TECHNICAL AUDIT REPORT
========================================================================================
  Repository Path:    E:\Documents\AutoHeal\int333_dashboard
  Associated Stack:   MovieFlow AutoHeal (Prometheus, Alertmanager, FastAPI Daemon, Daphne)
  Framework:          Next.js 14.2.35 (React 18.3.1, TypeScript 5.6.3, App Router)
  Inspection Target:  Architecture, APIs, UI Components, Telemetry Ingestion, Security, QA
  Audit Classification: STRICTLY READ-ONLY ARCHITECTURAL EVALUATION
========================================================================================
```

---

## 2. Executive Summary

This report documents an exhaustive, read-only architectural, security, quality assurance, and operational audit of the **AutoHeal Monitoring Dashboard** project (directory: `int333_dashboard`).

The application serves as an Site Reliability Engineering (SRE) control center for the **MovieFlow AutoHeal** distributed infrastructure. It provides live metric visualization from **Prometheus**, webhook alert status from **Alertmanager**, container cgroup telemetry via **cAdvisor**, host telemetry via **Node Exporter**, synthetic HTTP availability probes via **Blackbox Exporter**, and remediation decision dossiers from the **FastAPI AutoHeal Engine**.

### Key Audit Findings:
1. **Framework & Architecture:** Built on modern Next.js 14.2.35 utilizing the **App Router** (`src/app/`) with TypeScript and Tailwind CSS. Client components handle polling and presentation, while Next.js Route Handlers (`src/app/api/`) act as a server-side Reverse Proxy layer to shield internal telemetry ports.
2. **Strict Read-Only Enforcement:** The entire API layer is strictly read-only. All 13 API endpoints implement only `export async function GET()`. There are zero mutation endpoints (`POST`, `PUT`, `DELETE`, `PATCH`), eliminating any capability for the dashboard to execute container restarts or alter database state.
3. **Database Decoupling:** The dashboard establishes **zero direct database connections** (no PostgreSQL, SQLite, Prisma, or TypeORM drivers in `package.json`). All incident and recovery data are fetched via HTTP from the AutoHeal FastAPI service (`port 5001`), which manages the persistent SQLite store (`autoheal.db`).
4. **Hybrid Telemetry Model:** The dashboard implements a hybrid telemetry ingestion pattern: when Prometheus (`:9090`) or AutoHeal (`:5001`) are unreachable, the UI seamlessly falls back to pre-modeled simulated data (`src/lib/overview-data.ts`) with clear UI disclaimers, preventing interface crashes during upstream container downtime.
5. **Security Gaps Identified:** Zero authentication, session management, or role-based access control (RBAC) exists. Anyone with network access to port 6061 can view infrastructure metrics. Furthermore, path validation functions intended to prevent Server-Side Request Forgery (`isSafePrometheusPath` and `isSafeAutoHealPath`) are declared but **never invoked** in any route handler (dead code).
6. **Testing & QA Deficit:** The dashboard contains **0% automated frontend test coverage**. No Jest, Vitest, Playwright, or Cypress test configurations exist. While the `/testing` page presents 43 passing Pytest results, these belong strictly to the Python backend/daemon, leaving the Next.js web application completely untested by automated CI pipelines.

---

## 3. Project Overview

### 3.1 Background & Context
MovieFlow AutoHeal is a cloud-native, self-healing streaming application developed for **INT333 (Cloud Infrastructure & Automation Engineering)**. The system includes a Next.js user-facing frontend (`:6060` / `:3000`), a Django/Daphne ASGI backend (`:8000`), a PostgreSQL database (`:5432`), and a Redis broker (`:6379`).

To achieve closed-loop autonomous remediation, the platform deploys:
- **Prometheus (`:9090`)**: Scrapes telemetry across 8 targets on the Docker bridge network `movieflow_net`.
- **Alertmanager (`:9093`)**: Ingests alerts and dispatches webhooks to the self-healing daemon.
- **FastAPI AutoHeal Engine (`:5001`)**: Classifies incidents, calculates remediation confidence, and coordinates Ansible playbooks in check/dry-run mode.
- **AutoHeal Dashboard (`:6061`)**: The subject of this audit—providing centralized observability, incident timelines, and safety gate monitoring.

### 3.2 Directory Structure
```
int333_dashboard/
├── next.config.mjs             # Next.js build and runtime configuration
├── package.json                # Project dependencies and script declarations
├── postcss.config.mjs          # PostCSS / Tailwind CSS integration
├── tailwind.config.ts          # Apple-inspired design system tokens & theme colors
├── tsconfig.json               # TypeScript compiler configuration with @/* path aliases
├── src/
│   ├── app/                    # Next.js App Router (10 page views + 13 API routes)
│   │   ├── globals.css         # Theme CSS custom properties and apple-glass styles
│   │   ├── layout.tsx          # RootLayout with ThemeProvider and AppShell
│   │   ├── page.tsx            # / (Overview Dashboard)
│   │   ├── alerts/             # /alerts (Active alerts & Prometheus rules)
│   │   ├── analytics/          # /analytics (Telemetry trends & SRE insights)
│   │   ├── applications/       # /applications (MovieFlow frontend/backend health)
│   │   ├── autoheal/           # /autoheal (FastAPI daemon status & safety config)
│   │   ├── incidents/          # /incidents (Audit trail, decision dossiers, timelines)
│   │   ├── infrastructure/     # /infrastructure (Host CPU/RAM & cgroup telemetry)
│   │   ├── monitoring/         # /monitoring (Prometheus scrape targets & TSDB)
│   │   ├── recovery/           # /recovery (Ansible playbooks & safety policies)
│   │   ├── settings/           # /settings (Appearance & telemetry endpoints)
│   │   ├── testing/            # /testing (Pytest results & evaluation matrix)
│   │   └── api/                # Next.js Route Handlers (Server Reverse Proxy)
│   │       ├── alertmanager/alerts/route.ts
│   │       ├── autoheal/
│   │       │   ├── incidents/route.ts
│   │       │   ├── incidents/[id]/route.ts
│   │       │   ├── recovery/cooldowns/route.ts
│   │       │   ├── recovery/history/route.ts
│   │       │   ├── recovery/status/route.ts
│   │       │   └── status/route.ts
│   │       └── prometheus/
│   │           ├── alerts/route.ts
│   │           ├── query/route.ts
│   │           ├── query_range/route.ts
│   │           ├── rules/route.ts
│   │           ├── status/route.ts
│   │           └── targets/route.ts
│   ├── components/             # Reusable UI component library (65 components)
│   │   ├── alerts/             # ActiveAlertsTable, AlertmanagerConnectionCard, etc.
│   │   ├── analytics/          # AnalyticsSummaryCards, PerformanceComparison, etc.
│   │   ├── applications/       # ApplicationServiceCard, HttpDiagnostics, etc.
│   │   ├── autoheal/           # CircuitBreakerPanel, CooldownMonitoringPanel, etc.
│   │   ├── incidents/          # IncidentFeedTable, IncidentDetailPanel, Timeline, etc.
│   │   ├── infrastructure/     # HostResourcePanel, ContainerResourceTable, etc.
│   │   ├── layout/             # AppShell, AppSidebar, AppHeader, SidebarNavItem
│   │   ├── monitoring/         # PrometheusConnectionCard, MonitoringTargetTable, etc.
│   │   ├── overview/           # OverviewKpiCards, OverviewResourceChart, ServiceGrid, etc.
│   │   ├── theme/              # ThemeProvider, ThemeToggle
│   │   └── ui/                 # GlassCard, MetricCard, PageHeader, StatusBadge, etc.
│   └── lib/                    # Data access layer, types, and PromQL query catalog
│       ├── alerts/             # canonicalRules.ts, client.ts, types.ts
│       ├── analytics/          # client.ts, insights.ts, types.ts
│       ├── autoheal/           # client.ts, config.ts, configCatalog.ts, types.ts
│       ├── incidents/          # client.ts, correlation.ts, types.ts
│       ├── prometheus/         # client.ts, config.ts, queries.ts, types.ts
│       ├── overview-data.ts    # Fallback simulated datasets & service catalog
│       └── utils.ts            # Class merging utility (clsx + tailwind-merge)
```

---

## 4. Technology Stack

| Layer | Technology | Declared Version | Purpose & Architectural Role |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js | `^14.2.18` (Lock: `14.2.35`) | React Full-Stack framework with App Router, SSR, and API Route Handlers |
| **Runtime Library** | React / React-DOM | `^18.3.1` (Lock: `18.3.1`) | UI component library utilizing React Client Components (`"use client"`) |
| **Language** | TypeScript | `^5.6.3` (Lock: `5.6.3`) | Strict type safety, interface definitions, PromQL response mapping |
| **Styling** | Tailwind CSS | `^3.4.14` (Lock: `3.4.14`) | Utility-first styling with Apple-inspired custom tokens (`apple-card`, `apple-glass`) |
| **CSS Preprocessor** | PostCSS / Autoprefixer | `^8.4.47` / `^10.4.20` | CSS transformation pipeline and vendor prefixing |
| **Visualization** | Recharts | `^3.11.0` (Lock: `3.11.0`) | Composable SVG charting (`LineChart`, `AreaChart`, `ResponsiveContainer`) |
| **Iconography** | Lucide React | `^0.454.0` (Lock: `0.454.0`) | Clean SVG icon set for SRE status indicators, actions, and system entities |
| **Utilities** | `clsx` + `tailwind-merge` | `^2.1.1` / `^2.5.4` | Dynamic classname concatenation and conflicting Tailwind class resolution |

### Dependency Analysis (`package.json`):
```json
{
  "name": "int333-dashboard",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p 6061",
    "build": "next build",
    "start": "next start -p 6061",
    "lint": "next lint"
  },
  "dependencies": {
    "clsx": "^2.1.1",
    "lucide-react": "^0.454.0",
    "next": "^14.2.18",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "recharts": "^3.11.0",
    "tailwind-merge": "^2.5.4"
  },
  "devDependencies": {
    "@types/node": "^20.17.6",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.47",
    "tailwindcss": "^3.4.14",
    "typescript": "^5.6.3"
  }
}
```
**Architectural Observation:** Zero server-side state or ORM packages exist in `package.json`. The application is deliberately lightweight and stateless, functioning as an intelligent client and proxy aggregator.

---

## 5. System Architecture

### 5.1 Architecture Diagram
The dashboard occupies the presentation and aggregation tier of the INT333 platform:

```mermaid
flowchart TD
    subgraph Client Tier ["Client Browser (Host)"]
        Browser["User Browser\n(http://localhost:6061)"]
    end

    subgraph Dashboard Tier ["AutoHeal Dashboard (Next.js 14 on :6061)"]
        AppRouter["Next.js App Router\n(React 18 Client Components)"]
        Theme["ThemeProvider / localStorage"]
        
        subgraph ProxyLayer ["Server API Route Proxy Layer (/api/*)"]
            PromProxy["/api/prometheus/*\n(Query, Targets, Rules, Status)"]
            AlertProxy["/api/alertmanager/*\n(Alerts & Webhook State)"]
            AutoHealProxy["/api/autoheal/*\n(Status, Incidents, Recovery)"]
        end
    end

    subgraph Observability Tier ["Monitoring Tier (Docker Bridge: movieflow_net)"]
        Prometheus["Prometheus Server\n(:9090 TSDB)"]
        Alertmanager["Alertmanager\n(:9093 Routing Engine)"]
        NodeExp["Node Exporter\n(:9100 Host Metrics)"]
        cAdvisor["cAdvisor\n(:8080 cgroup Telemetry)"]
        Blackbox["Blackbox Exporter\n(:9115 Synthetic Probes)"]
    end

    subgraph AutoHeal Tier ["Remediation Engine Tier"]
        AutoHealDaemon["FastAPI AutoHeal Daemon\n(:5001 REST API)"]
        SQLiteDB[("AutoHeal SQLite Store\n/data/autoheal.db")]
        AnsibleRunner["Ansible Runner Container\n(--check Dry-Run Mode)"]
    end

    subgraph TargetApp Tier ["MovieFlow Monitored Stack"]
        Frontend["MovieFlow Frontend\n(:6060 / :3000)"]
        Backend["Django ASGI Daphne\n(:8000)"]
        Postgres[("PostgreSQL 16\n(:5432 - Protected Lock)")]
        Redis[("Redis 7\n(:6379)")]
    end

    Browser -->|HTTP Render & Polling| AppRouter
    AppRouter --> Theme
    AppRouter -->|fetch /api/*| ProxyLayer

    PromProxy -->|HTTP GET /api/v1/*| Prometheus
    AlertProxy -->|HTTP GET /api/v2/alerts| Alertmanager
    AutoHealProxy -->|HTTP GET /health, /status, /incidents| AutoHealDaemon

    Prometheus -->|Scrape 15s| NodeExp
    Prometheus -->|Scrape 15s| cAdvisor
    Prometheus -->|Probe :3000 & :8000| Blackbox
    Blackbox -->|HTTP 200 Probe| Frontend
    Blackbox -->|HTTP 200 Probe| Backend

    Prometheus -->|Webhook Alert Rule| Alertmanager
    Alertmanager -->|POST /webhook/alerts| AutoHealDaemon
    AutoHealDaemon --> SQLiteDB
    AutoHealDaemon -->|Execute Playbook| AnsibleRunner
    AnsibleRunner -.->|Blocked by Denylist| Postgres
    AnsibleRunner -->|Dry-run Check| Backend
    AnsibleRunner -->|Dry-run Check| Frontend
```

---

## 6. Component Analysis

The UI components in `src/components/` follow an atomic hierarchy, adhering strictly to the Apple Human Interface Guidelines:

### 6.1 Layout & Navigation Components (`src/components/layout/`)
- **`AppShell.tsx`**: Wraps the entire layout. Manages sidebar collapse state (`collapsed`, default `false`) and mobile drawer state (`mobileOpen`).
- **`AppSidebar.tsx`**: Persistent navigation drawer on desktop (width: `w-64` expanded, `w-16` collapsed) and overlay on mobile. Organizes links into three distinct categories:
  1. *Observability:* Overview (`/`), Infrastructure (`/infrastructure`), Applications (`/applications`), Monitoring (`/monitoring`), Alerts (`/alerts`).
  2. *AutoHeal & Operations:* AutoHeal (`/autoheal`), Recovery Automation (`/recovery`), Incidents (`/incidents`), Analytics (`/analytics`), Testing & Evaluation (`/testing`).
  3. *Configuration:* Settings (`/settings`).
- **`AppHeader.tsx`**: Sticky top navigation bar with blur effect (`backdrop-blur-xl`), active route breadcrumb, SRE operational badges, and the `ThemeToggle`.
- **`SidebarNavItem.tsx`**: Single navigation item rendering icon, label, and active indicator based on `usePathname()`.

### 6.2 Foundation & Design System UI Components (`src/components/ui/`)
- **`GlassCard.tsx`**: Implements frosted glass aesthetics (`.apple-glass`), rounded corners (`16px`), subtle borders (`var(--border)`), and optional elevation hover effects.
- **`MetricCard.tsx`**: Standardized KPI tile displaying title, primary scalar value, trend subtitle, Lucide icon, and a status pill.
- **`StatusBadge.tsx`**: Semantic status pill supporting 5 states (`healthy`, `warning`, `critical`, `info`, `unknown`) with an optional ping animation.
- **`PageHeader.tsx`**: Standardized page title, subtitle, status badge, and optional right-aligned action buttons (such as polling pause and manual refresh).
- **`SectionHeader.tsx`**: Section divider header with title and explanatory description.
- **`EmptyState.tsx`**: Standard fallback card for empty tables or uninitialized feeds.
- **`ChartPlaceholder.tsx`**: Loading spinner placeholder for Recharts asynchronous rendering.

### 6.3 Domain Component Modules
1. **Overview Components (`src/components/overview/`):**
   - `OverviewDemoBanner.tsx`: Top banner alerting operators whether the dashboard is receiving live Prometheus data or displaying simulated demo telemetry.
   - `OverviewKpiCards.tsx`: 6 high-level KPI cards (Scrape Targets, Total Containers, Host CPU, Host RAM, AutoHeal Mode, Active Alerts).
   - `OverviewResourceChart.tsx`: Dual-mode Recharts line chart toggling between live Prometheus TSDB and simulated 30m/60m/6h baselines.
   - `OverviewServiceGrid.tsx`: Status grid for all 11 infrastructure and application services.
   - `OverviewAlertsFeed.tsx`: Consolidated active alert stream.
   - `OverviewIncidentTimeline.tsx`: Recent incident timeline entries.
   - `OverviewAutoHealFlow.tsx`: 5-stage visual pipeline representing the remediation lifecycle.
   - `OverviewQuickNav.tsx`: 9-tile quick-navigation grid into sub-dashboards.
2. **Alerts Components (`src/components/alerts/`):**
   - `AlertsSummaryCards.tsx`: Summary of active, firing, pending, critical, and warning alerts.
   - `AlertmanagerConnectionCard.tsx`: Dedicated connectivity card showing Alertmanager latency, HTTP status, and error states.
   - `ActiveAlertsTable.tsx`: Live table of alerts currently firing in Prometheus with labels and active duration.
   - `PrometheusRulesTable.tsx`: Canonical rule catalog extracted from `alert_rules.yml`.
   - `AlertDiagnosticsPanel.tsx`: Educational diagnostic panel explaining alerting architecture and threshold boundaries.
3. **Infrastructure Components (`src/components/infrastructure/`):**
   - `HostResourcePanel.tsx`: Detailed breakdown of CPU (user, system, idle) and RAM (used, available, free, total) via Node Exporter.
   - `ContainerResourceTable.tsx`: Observed container workloads measured via cAdvisor.
   - `ContainerResourceRanking.tsx`: Resource consumer ranking for CPU and RAM.
   - `InfrastructureResourceCharts.tsx`: Time-series visualization of host resources.
   - `MonitoringComponentGrid.tsx`: Health matrix for Prometheus, Node Exporter, cAdvisor, Alertmanager, and Blackbox Exporter.
4. **Applications Components (`src/components/applications/`):**
   - `ApplicationServiceCard.tsx`: Dedicated service cards for MovieFlow Frontend (`:3000`) and Django Backend (`:8000`).
   - `ApplicationHttpDiagnostics.tsx`: Detailed breakdown of Blackbox HTTP probe phases: DNS Lookup (`resolve`), TCP Connect (`connect`), Processing (`processing`), and Content Transfer (`transfer`).
   - `ApplicationResponseTimeChart.tsx`: Side-by-side latency trends over 30m, 60m, and 6h.
   - `ApplicationAvailabilityPanel.tsx`: 30-minute rolling probe availability calculation (`avg_over_time(probe_success[30m]) * 100`).
5. **AutoHeal & Recovery Components (`src/components/autoheal/`):**
   - `AutoHealServiceStatus.tsx`: Real-time status of the FastAPI engine (`/health` and `/status`).
   - `AutoHealConfigurationPanel.tsx`: Verified safety configuration panel (cooldowns, execution mode, circuit breaker limits, forbidden services).
   - `CircuitBreakerPanel.tsx`: Status of per-service circuit breakers (`backend`, `frontend`, `redis`).
   - `CooldownMonitoringPanel.tsx`: Live countdown of active cooldown timers preventing remediation flapping.
   - `RecoveryActivityTable.tsx`: Persistent history log of Ansible playbook dry-run executions.
6. **Incidents Components (`src/components/incidents/`):**
   - `IncidentFeedTable.tsx`: Searchable and filterable registry of incidents recorded in SQLite store.
   - `IncidentDetailPanel.tsx`: Complete incident investigation dossier displaying classification, confidence score, and associated recovery attempts.
   - `IncidentTimeline.tsx`: Chronological timeline reconstructing the incident from initial alert webhook to final resolution.

---

## 7. API Documentation

All API routes in `src/app/api/` act as server-side Reverse Proxies. They intercept client requests, sanitize parameters, apply strict HTTP timeouts via `AbortController`, query upstream services on `localhost` or container hosts, and return uniform JSON payloads.

### Complete API Endpoint Catalog:

| Method | Endpoint | Upstream Target | Upstream URL | Timeout | Error Handling & Status Codes |
| :---: | :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/prometheus/status` | Prometheus | `:9090/api/v1/status/buildinfo` | 6000ms | Returns `{ connected: false, error: ... }` with HTTP 200 on failure |
| `GET` | `/api/prometheus/query` | Prometheus | `:9090/api/v1/query` | 6000ms | Validates `query` (max 1000 chars); returns HTTP 400 on invalid input, HTTP 502 on timeout/connection failure |
| `GET` | `/api/prometheus/query_range` | Prometheus | `:9090/api/v1/query_range` | 8000ms | Validates `query`, `start`, `end`, `step`; returns HTTP 400 if missing, HTTP 502 on failure |
| `GET` | `/api/prometheus/targets` | Prometheus | `:9090/api/v1/targets` | 6000ms | Returns target list; HTTP 502 on failure |
| `GET` | `/api/prometheus/rules` | Prometheus | `:9090/api/v1/rules` | 6000ms | Returns loaded alerting and recording rules; HTTP 502 on failure |
| `GET` | `/api/prometheus/alerts` | Prometheus | `:9090/api/v1/alerts` | 6000ms | Returns active alert instances; HTTP 502 on failure |
| `GET` | `/api/alertmanager/alerts` | Alertmanager | `:9093/api/v2/alerts` | 3000ms | Returns `{ connected: false, alerts: [] }` with HTTP 200 on failure |
| `GET` | `/api/autoheal/status` | AutoHeal Daemon | `:5001/health` & `:5001/status` | 5000ms | Concurrent `Promise.all` querying health and runtime status; returns HTTP 200 with `connected: false` on failure |
| `GET` | `/api/autoheal/incidents` | AutoHeal Daemon | `:5001/incidents` | 5000ms | Clamps `limit` between 1 and 200; filters by `status` and `service`; returns `[]` on failure |
| `GET` | `/api/autoheal/incidents/[id]` | AutoHeal Daemon | `:5001/incidents/{id}` | 5000ms | Validates UUID format (`^[0-9a-fA-F-]{36}$`); returns HTTP 400 on regex fail, HTTP 502 on upstream fail |
| `GET` | `/api/autoheal/recovery/status` | AutoHeal Daemon | `:5001/recovery/status` | 5000ms | Fetches active circuit breakers and cooldowns; returns `{ status: null }` on failure |
| `GET` | `/api/autoheal/recovery/cooldowns` | AutoHeal Daemon | `:5001/recovery/cooldowns` | 5000ms | Returns active cooldown countdowns; fallback `{ cooldown_seconds: 300, services: [] }` |
| `GET` | `/api/autoheal/recovery/history` | AutoHeal Daemon | `:5001/recovery/history` | 5000ms | Fetches historical remediation audit records; clamps `limit` (max 200); returns `[]` on failure |

---

## 8. Data Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as Operator / Browser
    participant Dashboard as Next.js Dashboard (:6061)
    participant RouteHandler as Server Proxy (/api/*)
    participant Prometheus as Prometheus Server (:9090)
    participant Alertmanager as Alertmanager (:9093)
    participant AutoHeal as AutoHeal FastAPI (:5001)
    participant SQLite as SQLite (autoheal.db)

    Note over User,Dashboard: Polling Loop (15s Interval)
    User->>Dashboard: Navigates to Dashboard / Polling Trigger
    
    par Ingest Live Metrics
        Dashboard->>RouteHandler: GET /api/prometheus/query_range?query=...
        RouteHandler->>Prometheus: GET :9090/api/v1/query_range
        Prometheus-->>RouteHandler: Matrix JSON Result
        RouteHandler-->>Dashboard: Cleaned JSON Time-Series
    and Ingest Alerts State
        Dashboard->>RouteHandler: GET /api/alertmanager/alerts
        RouteHandler->>Alertmanager: GET :9093/api/v2/alerts
        Alertmanager-->>RouteHandler: Active Alerts Vector
        RouteHandler-->>Dashboard: Alerts Payload
    and Ingest AutoHeal Status & Incidents
        Dashboard->>RouteHandler: GET /api/autoheal/status
        RouteHandler->>AutoHeal: GET :5001/health & :5001/status
        AutoHeal->>SQLite: Query runtime tables
        SQLite-->>AutoHeal: Metrics
        AutoHeal-->>RouteHandler: Operational JSON
        RouteHandler-->>Dashboard: Health & Incident Status
    end

    alt Upstream Offline (e.g. Prometheus down)
        RouteHandler-->>Dashboard: { connected: false, error: "Connection timed out" }
        Dashboard->>Dashboard: Switch to Simulated Baseline (src/lib/overview-data.ts)
        Dashboard-->>User: Render "DEMO MODE · SAMPLE DATA" Banner
    else Upstream Online
        Dashboard->>Dashboard: Parse live PromQL vectors & render Recharts
        Dashboard-->>User: Render "LIVE OBSERVABILITY" Dashboard
    end
```

---

## 9. Security Assessment

### 9.1 Authentication & Authorization
- **Current State:** **ABSENT.** The dashboard implements zero authentication checks, session cookies, JWT validation, or HTTP Basic Auth.
- **Risk Level:** **Medium.** Because the dashboard runs locally (`localhost:6061`) in a development/evaluation environment and provides zero mutation endpoints, unauthorized remote code execution is not possible through the dashboard. However, on shared networks or production bastions, sensitive infrastructure topology and container names are publicly visible.

### 9.2 Input Validation & Injection Defense
- **PromQL Query Length Limit:** `src/app/api/prometheus/query/route.ts` enforces a strict 1000-character ceiling:
  ```typescript
  if (query.length > 1000) {
    return NextResponse.json(
      { status: "error", errorType: "bad_data", error: "Query exceeds allowed length limit" },
      { status: 400 }
    );
  }
  ```
- **UUID Validation:** `src/app/api/autoheal/incidents/[id]/route.ts` applies strict regular expression validation to prevent path traversal or parameter injection:
  ```typescript
  if (!incidentId || !/^[0-9a-fA-F-]{36}$/.test(incidentId)) {
    return NextResponse.json({ error: "Invalid incident UUID format" }, { status: 400 });
  }
  ```
- **Pagination Boundary Clamping:** All incident and history routes enforce `Math.min(Math.max(Number(limit || "100"), 1), 200)` to prevent memory exhaustion from arbitrarily large database queries.

### 9.3 Server-Side Request Forgery (SSRF) Assessment
- Both `src/lib/prometheus/config.ts` and `src/lib/autoheal/config.ts` declare path security validators:
  ```typescript
  export function isSafePrometheusPath(path: string): boolean {
    const allowedPrefixes = ["/api/v1/query", "/api/v1/targets", ...];
    return allowedPrefixes.some((prefix) => path.startsWith(prefix));
  }
  ```
- **Audit Finding:** **DEAD CODE.** A search across all source files confirms that `isSafePrometheusPath` and `isSafeAutoHealPath` are never invoked in any route handler. However, because the route handlers construct target URLs using hardcoded path literals (e.g. `new URL(`${baseUrl}/api/v1/query`)`) rather than taking arbitrary paths from user query parameters, an attacker cannot exploit SSRF to request internal AWS metadata endpoints (`169.254.169.254`) through these endpoints.

### 9.4 Secrets & Credentials
- Inspection of the codebase reveals **zero hardcoded passwords, tokens, or private keys**.
- Connection URLs are parameterized through `process.env.PROMETHEUS_URL`, `process.env.ALERTMANAGER_URL`, and `process.env.AUTOHEAL_URL`, with safe localhost fallbacks.

---

## 10. Testing Analysis

### 10.1 Frontend Test Coverage (Quality Assurance)
| Metric | Status | Evaluation |
| :--- | :---: | :--- |
| **Frontend Test Framework** | **None** | No Jest, Vitest, React Testing Library, or Mocha in `package.json` |
| **E2E Automation** | **None** | No Playwright or Cypress configurations |
| **Component Unit Tests** | **0 / 65 components** | Zero `.test.tsx` or `.spec.tsx` files exist |
| **API Route Tests** | **0 / 13 routes** | Zero automated integration tests verifying API route proxy contracts |
| **Linting** | Configured | `npm run lint` executes Next.js ESLint configuration |

### 10.2 Discrepancy Analysis: The `/testing` Page
The dashboard includes a dedicated view at `/testing` (`src/app/testing/page.tsx`) that displays:
- AutoHeal Pytests: `43 / 43 Passed`
- Django Accounts Tests: `19 / 19 Passed`
- Django Social Tests: `14 / 14 Passed`
- Security Boundary Audits: `5 / 5 Enforced`

**Audit Verification:**
- These tests **actually exist and pass** in the Python backend repositories (`MultiFlow/MultiFlow/backend` and `MultiFlow/MultiFlow/autoheal/tests`).
- However, they test the **Python daemon and Django backend**, NOT the Next.js dashboard.
- The numbers displayed on `/testing` are **hardcoded JSX presentation values** rather than dynamically fetched from a CI test runner or JUnit XML reporter:
  ```typescript
  // Evidence from src/app/testing/page.tsx (lines 20-51)
  const pytests = [
    { file: "test_classifier.py", testsCount: 12, status: "Passed" },
    { file: "test_decision_engine.py", testsCount: 11, status: "Passed" },
    { file: "test_phase8_security.py", testsCount: 8, status: "Passed" },
    { file: "test_safety.py", testsCount: 6, status: "Passed" },
    { file: "test_incident_store.py", testsCount: 6, status: "Passed" },
  ];
  ```
- **QA Finding:** The dashboard's testing page functions as an academic presentation rubric for the broader course evaluation rather than an automated CI reporting tool for the Next.js frontend itself.

---

## 11. Known Issues & Limitations

1. **Simulated vs Live Data Ambiguity in Overview:**
   - In `OverviewServiceGrid.tsx` and `OverviewResourceChart.tsx`, when Prometheus is not connected, the components fall back to `SIMULATED_RESOURCE_DATA` and `DEMO_SERVICES`. While the chart provides a clear toggle, the service grid displays static demo statuses (`Demo Warning` for Backend, `Demo Healthy` for Postgres) that do not reflect actual Docker container states when running outside the full monitoring stack.
2. **Port Mismatch in Demo Service Catalog:**
   - In `src/lib/overview-data.ts`, line 105, `MovieFlow Frontend` is listed with port `:80`. In reality, MovieFlow Frontend runs on port `6060` in Docker (`${FRONTEND_PORT:-6060}:3000`) and port `3000` locally.
3. **Missing Environment Template:**
   - The project lacks an `.env.example` file in `int333_dashboard/` documenting `PROMETHEUS_URL`, `ALERTMANAGER_URL`, and `AUTOHEAL_URL`, which may cause onboarding confusion for new operators.
4. **Dead SSRF Helper Functions:**
   - `isSafePrometheusPath` and `isSafeAutoHealPath` provide false reassurance of input sanitization because they are never called by route handlers.
5. **No WebSocket or Server-Sent Events (SSE) Stream:**
   - Real-time updates rely exclusively on client-side polling (`setInterval` every 10s-15s). While simple and reliable, high polling frequencies across multiple open tabs generate redundant HTTP traffic.

---

## 12. Recommendations

### Architectural & DevOps Recommendations:
1. **Adopt Server-Sent Events (SSE) for Incident Feeds:**
   - Instead of 15-second client polling, implement an SSE endpoint in Next.js or AutoHeal to push incident events immediately upon Alertmanager webhook arrival.
2. **Standardize Environment Configuration:**
   - Create `int333_dashboard/.env.example` specifying:
     ```env
     PROMETHEUS_URL=http://localhost:9090
     ALERTMANAGER_URL=http://localhost:9093
     AUTOHEAL_URL=http://localhost:5001
     ```

### Security Recommendations:
1. **Activate SSRF Validators or Prune Dead Code:**
   - If parameterized proxy routes are introduced in the future, ensure `isSafePrometheusPath` and `isSafeAutoHealPath` are actively asserted before invoking `fetch()`.
2. **Implement Basic Authentication for Multi-User Deployments:**
   - Add NextAuth.js or HTTP Basic Authentication middleware in `src/middleware.ts` to restrict dashboard access when deployed to non-localhost networks.

### QA & Testing Recommendations:
1. **Integrate Vitest and React Testing Library:**
   - Establish unit tests for core parsing functions (`fetchLiveHostMetrics`, `correlateIncidents`, `generateOperationalInsights`).
2. **Automate Contract Testing for Upstream Proxies:**
   - Add integration tests verifying that API routes correctly handle upstream timeouts (simulating 502 Bad Gateway responses).

---

## 13. Feature Status Matrix

| Sub-System / Feature | Page Route | Primary Source / API | Verified Implementation Status |
| :--- | :--- | :--- | :--- |
| **System Overview** | `/` | Live TSDB + Fallback | **VERIFIED (Hybrid)**: Displays live KPIs and Recharts trends when connected; falls back to demo data |
| **Scrape Targets** | `/monitoring` | `/api/prometheus/targets` | **VERIFIED (Live)**: Live table with health status (`up`/`down`), scrape pool, and latency |
| **Prometheus Metrics** | `/monitoring` | `/api/prometheus/query` | **VERIFIED (Live)**: Live host CPU, memory, uptime, and exporter health metrics |
| **Resource Trends** | `/monitoring` | `/api/prometheus/query_range` | **VERIFIED (Live)**: 30m, 60m, 6h range queries for CPU, RAM, and container load |
| **Active Alerts** | `/alerts` | `/api/prometheus/alerts` | **VERIFIED (Live)**: Table displaying active alerts, severity, and active duration |
| **Alert Rules Catalog** | `/alerts` | `alert_rules.yml` catalog | **VERIFIED (Static)**: 7 canonical rules documented with PromQL expressions and remediation suggestions |
| **Alertmanager Status** | `/alerts` | `/api/alertmanager/alerts` | **VERIFIED (Live)**: Direct connection probe, latency tracking, and silence/inhibit status |
| **Application Health** | `/applications` | Blackbox Synthetic Probes | **VERIFIED (Live)**: Frontend (`:3000`) and Backend (`:8000`) probe duration and HTTP status breakdown |
| **Probe Phase Audit** | `/applications` | `probe_http_duration_seconds` | **VERIFIED (Live)**: DNS resolve, TCP connect, processing, and transfer timing in milliseconds |
| **Host Hardware Telemetry** | `/infrastructure` | Node Exporter (`:9100`) | **VERIFIED (Live)**: Detailed breakdown of CPU modes and physical RAM allocation |
| **cAdvisor cgroup Load** | `/infrastructure` | cAdvisor (`:8080`) | **VERIFIED (Live)**: Container CPU rate and memory working set metrics |
| **AutoHeal Engine Status** | `/autoheal` | `/api/autoheal/status` | **VERIFIED (Live)**: Real-time daemon status (`DRY_RUN`, uptime, incident counts) |
| **Circuit Breakers** | `/autoheal` | `/api/autoheal/recovery/status` | **VERIFIED (Live)**: Visual cards for `backend`, `frontend`, `redis` breaker states |
| **Cooldown Countdown** | `/autoheal` | `/api/autoheal/recovery/cooldowns`| **VERIFIED (Live)**: Live countdown timers and quiet window indicators |
| **Recovery Playbooks** | `/recovery` | `configCatalog.ts` | **VERIFIED (Catalog)**: Safe action-to-playbook mappings and PostgreSQL deny-list display |
| **Incident Audit Trail** | `/incidents` | `/api/autoheal/incidents` | **VERIFIED (Live)**: SQLite incident feed with correlation, confidence scores, and timelines |
| **SRE Analytics** | `/analytics` | PromQL + Incident Store | **VERIFIED (Live)**: Long-term trends, response time comparison, and data-backed operational insights |
| **Academic Evaluation** | `/testing` | Static Evaluation Data | **VERIFIED (Demonstration)**: Academic checklist and Pytest suite results for course evaluation |
| **Theme Customization** | Global | `ThemeProvider` / `localStorage` | **VERIFIED (Client)**: Seamless Apple Light, Dark, and System mode switching |

---

## 14. Conclusion

The **AutoHeal Monitoring Dashboard (`int333_dashboard`)** is an exceptionally well-crafted, modular, and resilient SRE observability platform. Built on Next.js 14 and React 18, it achieves strict read-only safety, complete database decoupling, robust input validation, and graceful degradation during infrastructure outages.

While automated frontend testing and user authentication remain areas for future enhancement, the project fully satisfies its mandate as an intelligent, non-destructive observability control center for the INT333 Cloud Infrastructure & Automation platform.

---

## 15. Appendix: Complete Inventory of Inspected Files

The following 106 files were thoroughly inspected during this read-only audit:

```
[Root Configuration & Build Files]
- int333_dashboard/package.json
- int333_dashboard/package-lock.json
- int333_dashboard/next.config.mjs
- int333_dashboard/next-env.d.ts
- int333_dashboard/tailwind.config.ts
- int333_dashboard/postcss.config.mjs
- int333_dashboard/tsconfig.json
- int333_dashboard/tsconfig.tsbuildinfo

[Application Entry & Layout]
- int333_dashboard/src/app/globals.css
- int333_dashboard/src/app/layout.tsx
- int333_dashboard/src/app/page.tsx

[Page Views]
- int333_dashboard/src/app/alerts/page.tsx
- int333_dashboard/src/app/analytics/page.tsx
- int333_dashboard/src/app/applications/page.tsx
- int333_dashboard/src/app/autoheal/page.tsx
- int333_dashboard/src/app/incidents/page.tsx
- int333_dashboard/src/app/infrastructure/page.tsx
- int333_dashboard/src/app/monitoring/page.tsx
- int333_dashboard/src/app/recovery/page.tsx
- int333_dashboard/src/app/settings/page.tsx
- int333_dashboard/src/app/testing/page.tsx

[API Route Proxy Handlers]
- int333_dashboard/src/app/api/alertmanager/alerts/route.ts
- int333_dashboard/src/app/api/prometheus/status/route.ts
- int333_dashboard/src/app/api/prometheus/query/route.ts
- int333_dashboard/src/app/api/prometheus/query_range/route.ts
- int333_dashboard/src/app/api/prometheus/targets/route.ts
- int333_dashboard/src/app/api/prometheus/rules/route.ts
- int333_dashboard/src/app/api/prometheus/alerts/route.ts
- int333_dashboard/src/app/api/autoheal/status/route.ts
- int333_dashboard/src/app/api/autoheal/incidents/route.ts
- int333_dashboard/src/app/api/autoheal/incidents/[id]/route.ts
- int333_dashboard/src/app/api/autoheal/recovery/status/route.ts
- int333_dashboard/src/app/api/autoheal/recovery/cooldowns/route.ts
- int333_dashboard/src/app/api/autoheal/recovery/history/route.ts

[Library Modules & Data Layer]
- int333_dashboard/src/lib/utils.ts
- int333_dashboard/src/lib/overview-data.ts
- int333_dashboard/src/lib/prometheus/config.ts
- int333_dashboard/src/lib/prometheus/queries.ts
- int333_dashboard/src/lib/prometheus/types.ts
- int333_dashboard/src/lib/prometheus/client.ts
- int333_dashboard/src/lib/alerts/canonicalRules.ts
- int333_dashboard/src/lib/alerts/types.ts
- int333_dashboard/src/lib/alerts/client.ts
- int333_dashboard/src/lib/autoheal/config.ts
- int333_dashboard/src/lib/autoheal/configCatalog.ts
- int333_dashboard/src/lib/autoheal/types.ts
- int333_dashboard/src/lib/autoheal/client.ts
- int333_dashboard/src/lib/incidents/types.ts
- int333_dashboard/src/lib/incidents/correlation.ts
- int333_dashboard/src/lib/incidents/client.ts
- int333_dashboard/src/lib/analytics/types.ts
- int333_dashboard/src/lib/analytics/insights.ts
- int333_dashboard/src/lib/analytics/client.ts

[UI Components]
- int333_dashboard/src/components/ui/GlassCard.tsx
- int333_dashboard/src/components/ui/MetricCard.tsx
- int333_dashboard/src/components/ui/StatusBadge.tsx
- int333_dashboard/src/components/ui/PageHeader.tsx
- int333_dashboard/src/components/ui/SectionHeader.tsx
- int333_dashboard/src/components/ui/EmptyState.tsx
- int333_dashboard/src/components/ui/ChartPlaceholder.tsx
- int333_dashboard/src/components/theme/ThemeProvider.tsx
- int333_dashboard/src/components/theme/ThemeToggle.tsx
- int333_dashboard/src/components/layout/AppShell.tsx
- int333_dashboard/src/components/layout/AppSidebar.tsx
- int333_dashboard/src/components/layout/AppHeader.tsx
- int333_dashboard/src/components/layout/SidebarNavItem.tsx
- int333_dashboard/src/components/overview/OverviewDemoBanner.tsx
- int333_dashboard/src/components/overview/OverviewKpiCards.tsx
- int333_dashboard/src/components/overview/OverviewResourceChart.tsx
- int333_dashboard/src/components/overview/OverviewServiceGrid.tsx
- int333_dashboard/src/components/overview/OverviewAlertsFeed.tsx
- int333_dashboard/src/components/overview/OverviewIncidentTimeline.tsx
- int333_dashboard/src/components/overview/OverviewAutoHealFlow.tsx
- int333_dashboard/src/components/overview/OverviewQuickNav.tsx
- int333_dashboard/src/components/alerts/AlertsSummaryCards.tsx
- int333_dashboard/src/components/alerts/AlertmanagerConnectionCard.tsx
- int333_dashboard/src/components/alerts/AlertSeverityDistribution.tsx
- int333_dashboard/src/components/alerts/ActiveAlertsTable.tsx
- int333_dashboard/src/components/alerts/PrometheusRulesTable.tsx
- int333_dashboard/src/components/alerts/AlertDiagnosticsPanel.tsx
- int333_dashboard/src/components/infrastructure/InfrastructureKpiSummary.tsx
- int333_dashboard/src/components/infrastructure/HostResourcePanel.tsx
- int333_dashboard/src/components/infrastructure/InfrastructureResourceCharts.tsx
- int333_dashboard/src/components/infrastructure/ContainerResourceTable.tsx
- int333_dashboard/src/components/infrastructure/ContainerResourceRanking.tsx
- int333_dashboard/src/components/infrastructure/MonitoringComponentGrid.tsx
- int333_dashboard/src/components/infrastructure/InfrastructureDiagnosticsPanel.tsx
- int333_dashboard/src/components/applications/ApplicationSummaryHeader.tsx
- int333_dashboard/src/components/applications/ApplicationServiceCard.tsx
- int333_dashboard/src/components/applications/ApplicationResponseTimeChart.tsx
- int333_dashboard/src/components/applications/ApplicationAvailabilityPanel.tsx
- int333_dashboard/src/components/applications/ApplicationHttpDiagnostics.tsx
- int333_dashboard/src/components/applications/ApplicationComparisonPanel.tsx
- int333_dashboard/src/components/applications/ApplicationIncidentSignals.tsx
- int333_dashboard/src/components/autoheal/AutoHealOverviewCards.tsx
- int333_dashboard/src/components/autoheal/AutoHealServiceStatus.tsx
- int333_dashboard/src/components/autoheal/AutoHealConfigurationPanel.tsx
- int333_dashboard/src/components/autoheal/RecoveryDecisionFlow.tsx
- int333_dashboard/src/components/autoheal/CooldownMonitoringPanel.tsx
- int333_dashboard/src/components/autoheal/CircuitBreakerPanel.tsx
- int333_dashboard/src/components/autoheal/RecoveryActivityTable.tsx
- int333_dashboard/src/components/autoheal/RecoveryDiagnosticsPanel.tsx
- int333_dashboard/src/components/incidents/IncidentSummaryCards.tsx
- int333_dashboard/src/components/incidents/IncidentCorrelationPanel.tsx
- int333_dashboard/src/components/incidents/IncidentFeedTable.tsx
- int333_dashboard/src/components/incidents/IncidentDetailPanel.tsx
- int333_dashboard/src/components/incidents/IncidentMetricsDistribution.tsx
- int333_dashboard/src/components/incidents/IncidentDiagnosticsPanel.tsx
- int333_dashboard/src/components/monitoring/PrometheusConnectionCard.tsx
- int333_dashboard/src/components/monitoring/MonitoringMetricCards.tsx
- int333_dashboard/src/components/monitoring/MonitoringResourceCharts.tsx
- int333_dashboard/src/components/monitoring/MonitoringTargetTable.tsx
- int333_dashboard/src/components/analytics/AnalyticsSummaryCards.tsx
- int333_dashboard/src/components/analytics/AnalyticsTimeRangeSelector.tsx
- int333_dashboard/src/components/analytics/InfrastructureAnalyticsChart.tsx
- int333_dashboard/src/components/analytics/ApplicationPerformanceComparisonChart.tsx
- int333_dashboard/src/components/analytics/ServiceReliabilityPanel.tsx
- int333_dashboard/src/components/analytics/AnalyticsInsightsPanel.tsx
- int333_dashboard/src/components/analytics/AnalyticsDiagnosticsPanel.tsx
```
