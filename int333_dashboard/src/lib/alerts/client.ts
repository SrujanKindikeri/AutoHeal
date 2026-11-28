import {
  PrometheusAlertItem,
  PrometheusRuleGroup,
  AlertmanagerStatus,
  CombinedAlertsPayload,
  AlertsSummaryStats,
  AlertSeverity,
} from "./types";
import { CANONICAL_ALERT_DEFINITIONS } from "./canonicalRules";

/**
 * Fetches active alerts from Prometheus through our secure server proxy.
 */
export async function fetchPrometheusAlerts(): Promise<PrometheusAlertItem[]> {
  try {
    const res = await fetch("/api/prometheus/alerts", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const json = await res.json();
    if (json.status === "success" && json.data && Array.isArray(json.data.alerts)) {
      return json.data.alerts;
    }
    return [];
  } catch (err) {
    console.error("fetchPrometheusAlerts error:", err);
    return [];
  }
}

/**
 * Fetches configured rules groups from Prometheus through server proxy.
 */
export async function fetchPrometheusRules(): Promise<PrometheusRuleGroup[]> {
  try {
    const res = await fetch("/api/prometheus/rules", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const json = await res.json();
    if (json.status === "success" && json.data && Array.isArray(json.data.groups)) {
      return json.data.groups;
    }
    return [];
  } catch (err) {
    console.error("fetchPrometheusRules error:", err);
    return [];
  }
}

/**
 * Fetches Alertmanager status and active alerts safely through server proxy.
 */
export async function fetchAlertmanagerStatus(): Promise<AlertmanagerStatus> {
  try {
    const res = await fetch("/api/alertmanager/alerts", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        connected: false,
        endpoint: "http://localhost:9093",
        status: "http_error",
        httpStatus: res.status,
        latencyMs: 0,
        alerts: [],
        error: `HTTP ${res.status}`,
        timestamp: new Date().toISOString(),
      };
    }

    const json = await res.json();
    return json;
  } catch (err) {
    return {
      connected: false,
      endpoint: "http://localhost:9093",
      status: "unreachable",
      httpStatus: null,
      latencyMs: 0,
      alerts: [],
      error: err instanceof Error ? err.message : "Failed to fetch Alertmanager status",
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Aggregates all alerts data into a unified payload for the Alerts dashboard.
 */
export async function fetchCombinedAlertsData(): Promise<CombinedAlertsPayload> {
  const [activeAlerts, ruleGroups, alertmanager] = await Promise.all([
    fetchPrometheusAlerts(),
    fetchPrometheusRules(),
    fetchAlertmanagerStatus(),
  ]);

  // Count rules loaded in Prometheus engine
  let rulesLoadedInEngine = 0;
  for (const group of ruleGroups) {
    rulesLoadedInEngine += group.rules ? group.rules.length : 0;
  }

  // Calculate alert severity counts from active alerts
  let firingCount = 0;
  let pendingCount = 0;
  let criticalCount = 0;
  let warningCount = 0;
  let infoCount = 0;

  for (const alert of activeAlerts) {
    if (alert.state === "firing") firingCount++;
    if (alert.state === "pending") pendingCount++;

    const sev = (alert.labels.severity || "").toLowerCase() as AlertSeverity;
    if (sev === "critical") criticalCount++;
    else if (sev === "warning") warningCount++;
    else if (sev === "info") infoCount++;
  }

  const summary: AlertsSummaryStats = {
    totalActive: activeAlerts.length,
    firingCount,
    pendingCount,
    criticalCount,
    warningCount,
    infoCount,
    rulesTotalCount: CANONICAL_ALERT_DEFINITIONS.length,
    rulesLoadedInEngine,
    alertmanagerOnline: alertmanager.connected,
  };

  return {
    activeAlerts,
    ruleGroups,
    canonicalRules: CANONICAL_ALERT_DEFINITIONS,
    alertmanager,
    summary,
    lastUpdated: new Date().toLocaleTimeString(),
  };
}
