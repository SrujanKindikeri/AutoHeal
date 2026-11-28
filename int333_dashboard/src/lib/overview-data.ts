export interface MetricPoint {
  time: string;
  cpu: number;
  memory: number;
  containers: number;
}

export type TimeRange = "30m" | "60m" | "6h";

export interface ServiceStatusItem {
  id: string;
  name: string;
  role: string;
  port: string;
  status: "healthy" | "warning" | "offline";
  statusLabel: string;
  uptime: string;
  containerName: string;
}

export interface DemoAlertItem {
  id: string;
  name: string;
  severity: "warning" | "critical" | "info" | "resolved";
  component: string;
  timeAgo: string;
  status: "active" | "resolved";
  demoStatusLabel: string;
  summary: string;
}

export interface DemoIncidentItem {
  id: string;
  title: string;
  severity: "warning" | "info" | "critical";
  timestamp: string;
  component: string;
  resolutionStatus: string;
  description: string;
}

export interface QuickNavItem {
  title: string;
  description: string;
  href: string;
  badge: string;
  category: "Observability" | "AutoHeal SRE";
}

// -------------------------------------------------------------
// SIMULATED CHART DATASETS (30m / 60m / 6h)
// -------------------------------------------------------------
export const SIMULATED_RESOURCE_DATA: Record<TimeRange, MetricPoint[]> = {
  "30m": [
    { time: "28m ago", cpu: 34, memory: 58, containers: 42 },
    { time: "26m ago", cpu: 36, memory: 58, containers: 42 },
    { time: "24m ago", cpu: 41, memory: 59, containers: 43 },
    { time: "22m ago", cpu: 48, memory: 61, containers: 45 },
    { time: "20m ago", cpu: 55, memory: 63, containers: 48 },
    { time: "18m ago", cpu: 62, memory: 65, containers: 50 },
    { time: "16m ago", cpu: 68, memory: 67, containers: 52 },
    { time: "14m ago", cpu: 74, memory: 69, containers: 54 },
    { time: "12m ago", cpu: 66, memory: 68, containers: 51 },
    { time: "10m ago", cpu: 58, memory: 66, containers: 49 },
    { time: "8m ago",  cpu: 51, memory: 64, containers: 46 },
    { time: "6m ago",  cpu: 44, memory: 62, containers: 44 },
    { time: "4m ago",  cpu: 40, memory: 61, containers: 43 },
    { time: "2m ago",  cpu: 37, memory: 60, containers: 42 },
    { time: "Now",     cpu: 35, memory: 59, containers: 41 },
  ],
  "60m": [
    { time: "60m ago", cpu: 32, memory: 56, containers: 40 },
    { time: "55m ago", cpu: 35, memory: 57, containers: 41 },
    { time: "50m ago", cpu: 34, memory: 57, containers: 40 },
    { time: "45m ago", cpu: 38, memory: 58, containers: 42 },
    { time: "40m ago", cpu: 42, memory: 59, containers: 43 },
    { time: "35m ago", cpu: 49, memory: 62, containers: 46 },
    { time: "30m ago", cpu: 58, memory: 64, containers: 49 },
    { time: "25m ago", cpu: 67, memory: 67, containers: 53 },
    { time: "20m ago", cpu: 76, memory: 70, containers: 57 },
    { time: "15m ago", cpu: 72, memory: 69, containers: 55 },
    { time: "10m ago", cpu: 59, memory: 66, containers: 49 },
    { time: "5m ago",  cpu: 45, memory: 63, containers: 45 },
    { time: "Now",     cpu: 38, memory: 60, containers: 42 },
  ],
  "6h": [
    { time: "6h ago", cpu: 29, memory: 54, containers: 38 },
    { time: "5h ago", cpu: 31, memory: 55, containers: 39 },
    { time: "4h ago", cpu: 45, memory: 61, containers: 44 },
    { time: "3h ago", cpu: 64, memory: 68, containers: 52 },
    { time: "2h ago", cpu: 52, memory: 63, containers: 47 },
    { time: "1h ago", cpu: 71, memory: 69, containers: 54 },
    { time: "Now",    cpu: 38, memory: 60, containers: 42 },
  ],
};

// -------------------------------------------------------------
// 11 INFRASTRUCTURE & PLATFORM SERVICES (DEMO STATUS)
// -------------------------------------------------------------
export const DEMO_SERVICES: ServiceStatusItem[] = [
  {
    id: "frontend",
    name: "MovieFlow Frontend",
    role: "Web Application UI",
    port: ":80",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "99.98% (Demo)",
    containerName: "movieflow-frontend",
  },
  {
    id: "backend",
    name: "Django Backend",
    role: "REST API & Business Logic",
    port: ":8000",
    status: "warning",
    statusLabel: "Demo Warning",
    uptime: "99.45% (Demo)",
    containerName: "movieflow-backend",
  },
  {
    id: "postgres",
    name: "PostgreSQL",
    role: "Relational Database",
    port: ":5432",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "99.99% (Demo)",
    containerName: "movieflow-postgres",
  },
  {
    id: "redis",
    name: "Redis",
    role: "Cache & Broker",
    port: ":6379",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "100.0% (Demo)",
    containerName: "movieflow-redis",
  },
  {
    id: "autoheal",
    name: "AutoHeal Engine",
    role: "Remediation Supervisor",
    port: ":5001",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "100.0% (Demo)",
    containerName: "movieflow-autoheal",
  },
  {
    id: "prometheus",
    name: "Prometheus",
    role: "Metrics Collector & TSDB",
    port: ":9090",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "99.99% (Demo)",
    containerName: "movieflow-prometheus",
  },
  {
    id: "grafana",
    name: "Grafana",
    role: "Telemetry Dashboards",
    port: ":3000",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "99.95% (Demo)",
    containerName: "movieflow-grafana",
  },
  {
    id: "alertmanager",
    name: "Alertmanager",
    role: "Alert Dispatcher & Deduplication",
    port: ":9093",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "99.99% (Demo)",
    containerName: "movieflow-alertmanager",
  },
  {
    id: "node-exporter",
    name: "Node Exporter",
    role: "Host Hardware Metrics",
    port: ":9100",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "99.99% (Demo)",
    containerName: "movieflow-node-exporter",
  },
  {
    id: "cadvisor",
    name: "cAdvisor",
    role: "Container Telemetry",
    port: ":8080",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "99.96% (Demo)",
    containerName: "movieflow-cadvisor",
  },
  {
    id: "blackbox-exporter",
    name: "Blackbox Exporter",
    role: "Synthetic HTTP Probes",
    port: ":9115",
    status: "healthy",
    statusLabel: "Demo Healthy",
    uptime: "99.97% (Demo)",
    containerName: "movieflow-blackbox-exporter",
  },
];

// -------------------------------------------------------------
// RECENT ALERTS FEED (DEMO DATA)
// -------------------------------------------------------------
export const DEMO_ALERTS: DemoAlertItem[] = [
  {
    id: "alt-01",
    name: "High CPU Usage",
    severity: "warning",
    component: "Node Exporter (:9100)",
    timeAgo: "14 mins ago",
    status: "active",
    demoStatusLabel: "Demo Warning",
    summary: "Host CPU utilization reached 76% sustained over 5-minute sampling threshold.",
  },
  {
    id: "alt-02",
    name: "Backend Response Time",
    severity: "warning",
    component: "Django Backend (:8000)",
    timeAgo: "32 mins ago",
    status: "active",
    demoStatusLabel: "Demo Warning",
    summary: "Synthetic p95 latency exceeded 1200ms threshold on /api/health probe.",
  },
  {
    id: "alt-03",
    name: "Container Memory Usage",
    severity: "resolved",
    component: "cAdvisor / Redis (:6379)",
    timeAgo: "1h 15m ago",
    status: "resolved",
    demoStatusLabel: "Demo Resolved",
    summary: "Redis working set memory normalized after temporary buffer cycle.",
  },
  {
    id: "alt-04",
    name: "Monitoring Target Recovery",
    severity: "resolved",
    component: "Blackbox Exporter (:9115)",
    timeAgo: "2h 40m ago",
    status: "resolved",
    demoStatusLabel: "Demo Resolved",
    summary: "Synthetic probe target latency restabilized to baseline 38ms.",
  },
];

// -------------------------------------------------------------
// INCIDENT ACTIVITY TIMELINE (DEMO DATA)
// -------------------------------------------------------------
export const DEMO_INCIDENTS: DemoIncidentItem[] = [
  {
    id: "inc-104",
    title: "Backend availability warning",
    severity: "warning",
    timestamp: "14:22:10 UTC",
    component: "Django Backend",
    resolutionStatus: "AutoHeal Classified · Dry-Run Checked",
    description: "Latency probe returned HTTP 200 at 1450ms. Dry-run rule evaluated with zero execution.",
  },
  {
    id: "inc-103",
    title: "Frontend health-check event",
    severity: "info",
    timestamp: "13:45:00 UTC",
    component: "MovieFlow Frontend",
    resolutionStatus: "Probe Verified 200 OK",
    description: "Synthetic Blackbox probe returned HTTP 200 with standard 18ms render latency.",
  },
  {
    id: "inc-102",
    title: "Redis connectivity check",
    severity: "info",
    timestamp: "11:30:15 UTC",
    component: "Redis Broker",
    resolutionStatus: "Connection Test Passed",
    description: "Cache PING/PONG validated in 2.1ms across internal bridge network.",
  },
  {
    id: "inc-101",
    title: "High CPU alert",
    severity: "warning",
    timestamp: "09:12:44 UTC",
    component: "Host Node",
    resolutionStatus: "Load Normalized · Closed",
    description: "Simulated load spikes cleared automatically after transient indexing run.",
  },
];

// -------------------------------------------------------------
// AUTOHEAL PIPELINE STAGES (VISUAL ONLY)
// -------------------------------------------------------------
export const AUTOHEAL_FLOW_STAGES = [
  { step: 1, name: "Alert Detected", desc: "Alertmanager webhook fired" },
  { step: 2, name: "Classification", desc: "Signature rule matching" },
  { step: 3, name: "Safety Check", desc: "Breaker & cooldown active" },
  { step: 4, name: "Recovery Decision", desc: "Ansible dry-run plan" },
  { step: 5, name: "Health Verification", desc: "Synthetic probe validation" },
];

// -------------------------------------------------------------
// QUICK NAVIGATION TARGETS
// -------------------------------------------------------------
export const QUICK_NAV_ITEMS: QuickNavItem[] = [
  {
    title: "Infrastructure",
    description: "Host Docker daemon & 11 container runtimes",
    href: "/infrastructure",
    badge: "11 Containers",
    category: "Observability",
  },
  {
    title: "Applications",
    description: "MovieFlow Frontend, Backend, Postgres & Redis",
    href: "/applications",
    badge: "4 App Services",
    category: "Observability",
  },
  {
    title: "Monitoring",
    description: "Prometheus scrape targets & TSDB telemetry",
    href: "/monitoring",
    badge: "8 Targets",
    category: "Observability",
  },
  {
    title: "Alerts",
    description: "Alertmanager active alerts & alert rule matrix",
    href: "/alerts",
    badge: "2 Active",
    category: "Observability",
  },
  {
    title: "AutoHeal",
    description: "Supervisor engine, rule catalog & cooldown limits",
    href: "/autoheal",
    badge: "Dry-Run",
    category: "AutoHeal SRE",
  },
  {
    title: "Recovery Automation",
    description: "Ansible playbooks, safe remediation & audits",
    href: "/recovery",
    badge: "Disabled",
    category: "AutoHeal SRE",
  },
  {
    title: "Incidents",
    description: "Historical incident ledger & remediation traces",
    href: "/incidents",
    badge: "4 Events",
    category: "AutoHeal SRE",
  },
  {
    title: "Analytics",
    description: "SRE observability, MTTR trends & availability",
    href: "/analytics",
    badge: "99.9% SLO",
    category: "AutoHeal SRE",
  },
  {
    title: "Testing & Evaluation",
    description: "Chaos validation scenarios & evaluation suite",
    href: "/testing",
    badge: "Evaluation",
    category: "AutoHeal SRE",
  },
];
