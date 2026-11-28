export type AlertSeverity = "critical" | "warning" | "info" | "unspecified";
export type AlertState = "firing" | "pending" | "inactive";

export interface PrometheusAlertItem {
  labels: Record<string, string>;
  annotations: Record<string, string>;
  state: AlertState;
  activeAt: string;
  value: string;
}

export interface PrometheusAlertRule {
  name: string;
  query: string;
  duration: number;
  labels: Record<string, string>;
  annotations: Record<string, string>;
  alerts: PrometheusAlertItem[];
  health: "ok" | "err" | "unknown";
  lastError?: string;
  evaluationTime?: number;
  lastEvaluation?: string;
  state: AlertState;
  type: "alerting" | "recording";
}

export interface PrometheusRuleGroup {
  name: string;
  file: string;
  interval: number;
  evaluationTime?: number;
  lastEvaluation?: string;
  rules: PrometheusAlertRule[];
}

export interface SystemAlertDefinition {
  id: string;
  alertName: string;
  expr: string;
  forDuration: string;
  severity: AlertSeverity;
  service: string;
  category: "availability" | "resource" | "infrastructure";
  summary: string;
  description: string;
  impact: string;
  suggestedInvestigation: string;
}

export interface AlertmanagerItem {
  labels: Record<string, string>;
  annotations: Record<string, string>;
  startsAt: string;
  endsAt: string;
  updatedAt: string;
  status: {
    state: "active" | "suppressed" | "unprocessed";
    silencedBy: string[];
    inhibitedBy: string[];
  };
  receivers: Array<{ name: string }>;
  fingerprint: string;
}

export interface AlertmanagerStatus {
  connected: boolean;
  endpoint: string;
  status: "online" | "unreachable" | "timeout" | "http_error";
  httpStatus: number | null;
  latencyMs: number;
  alerts: AlertmanagerItem[];
  error?: string;
  timestamp: string;
}

export interface AlertsSummaryStats {
  totalActive: number;
  firingCount: number;
  pendingCount: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  rulesTotalCount: number;
  rulesLoadedInEngine: number;
  alertmanagerOnline: boolean;
}

export interface CombinedAlertsPayload {
  activeAlerts: PrometheusAlertItem[];
  ruleGroups: PrometheusRuleGroup[];
  canonicalRules: SystemAlertDefinition[];
  alertmanager: AlertmanagerStatus;
  summary: AlertsSummaryStats;
  lastUpdated: string;
}
