import { IncidentItem, CorrelatedIncident, TimelineEvent } from "./types";
import { RecoveryHistoryItem } from "@/lib/autoheal/types";
import { PrometheusAlertItem } from "@/lib/alerts/types";

/**
 * Builds a chronological event timeline for a specific incident.
 */
function buildIncidentTimeline(
  incident: IncidentItem,
  associatedRecoveries: RecoveryHistoryItem[]
): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  // 1. Alert received event
  if (incident.received_time) {
    events.push({
      id: `${incident.incident_id}-received`,
      timestamp: incident.received_time,
      title: `Alert Received: ${incident.alert_name}`,
      eventType: "alert_received",
      source: "Prometheus Alertmanager Webhook",
      description: `Inbound alert received for service '${incident.service}'. Severity: ${incident.severity.toUpperCase()}. Category: ${incident.category}.`,
      status: incident.severity === "critical" ? "critical" : "warning",
      association: "verified_association",
      metadata: {
        fingerprint: incident.fingerprint,
        severity: incident.severity,
      },
    });
  }

  // 2. Incident classified & decision evaluated
  if (incident.received_time) {
    events.push({
      id: `${incident.incident_id}-decision`,
      timestamp: incident.received_time,
      title: `Decision: ${incident.recommended_action}`,
      eventType: "recovery_decision",
      source: "AutoHeal Decision Engine",
      description: `Recommended action '${incident.recommended_action}' with confidence ${(
        incident.confidence * 100
      ).toFixed(0)}%. Reason: ${incident.reason}`,
      status: incident.confidence >= 0.9 ? "healthy" : "warning",
      association: "verified_association",
      metadata: {
        confidence: `${(incident.confidence * 100).toFixed(0)}%`,
        action: incident.recommended_action,
      },
    });
  }

  // 3. Recovery execution / block events from associated recoveries
  for (const rec of associatedRecoveries) {
    const isSimulated = rec.status === "SIMULATED";
    const isBlocked = rec.status.startsWith("SKIPPED_");
    const isFailed = rec.status === "FAILED" || rec.status === "TIMEOUT";

    events.push({
      id: `${incident.incident_id}-rec-${rec.id}`,
      timestamp: rec.start_time,
      title: `Recovery Action: ${rec.action} (${rec.status})`,
      eventType: isBlocked ? "recovery_blocked" : "recovery_executed",
      source: "Ansible Recovery Runner",
      description: rec.details || `Executed ${rec.action} in ${rec.execution_mode} mode.`,
      status: isSimulated ? "healthy" : isBlocked ? "warning" : isFailed ? "critical" : "info",
      association: "verified_association",
      metadata: {
        status: rec.status,
        exitCode: rec.exit_code,
        durationSeconds: rec.duration,
      },
    });
  }

  // Fallback to incident's own recovery fields if no associated recoveries found in history
  if (associatedRecoveries.length === 0 && incident.recovery_status && incident.recovery_status !== "none") {
    events.push({
      id: `${incident.incident_id}-rec-inline`,
      timestamp: incident.recovery_start_time || incident.received_time,
      title: `Recovery Status: ${incident.recovery_status}`,
      eventType: incident.recovery_status.startsWith("SKIPPED_") ? "recovery_blocked" : "recovery_executed",
      source: "AutoHeal Recovery Executor",
      description: incident.failure_reason || `Action: ${incident.recovery_action || incident.recommended_action}`,
      status: incident.recovery_status === "SIMULATED" ? "healthy" : "warning",
      association: "verified_association",
    });
  }

  // 4. Resolution event if resolved
  if (incident.status === "resolved" && incident.resolution_time) {
    events.push({
      id: `${incident.incident_id}-resolved`,
      timestamp: incident.resolution_time,
      title: `Incident Resolved`,
      eventType: "incident_resolved",
      source: "AutoHeal Incident Store",
      description: `Incident cleared and marked resolved by Alertmanager webhook resolution.`,
      status: "healthy",
      association: "verified_association",
    });
  }

  // Sort chronologically ascending
  return events.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}

/**
 * Correlates incident items with recovery history and current Prometheus alerts.
 * Rules:
 * 1. Verified association: Exact UUID match between incident.incident_id and recovery.incident_id.
 * 2. Correlated association: Same service and alert name within a matching time window.
 */
export function correlateIncidents(
  incidents: IncidentItem[],
  recoveries: RecoveryHistoryItem[],
  alerts: PrometheusAlertItem[]
): CorrelatedIncident[] {
  // Index recoveries by incident_id
  const recoveryMap = new Map<string, RecoveryHistoryItem[]>();
  for (const rec of recoveries) {
    if (!rec.incident_id) continue;
    const list = recoveryMap.get(rec.incident_id) || [];
    list.push(rec);
    recoveryMap.set(rec.incident_id, list);
  }

  return incidents.map((inc) => {
    const verifiedRecoveries = recoveryMap.get(inc.incident_id) || [];

    // Check for matching current alert
    const matchingAlert = alerts.find(
      (a) =>
        a.labels.alertname === inc.alert_name ||
        (a.labels.service && a.labels.service.toLowerCase() === inc.service.toLowerCase())
    );

    // Calculate verified duration if both received_time and resolution_time are known
    let durationMinutes: number | null = null;
    if (inc.received_time && inc.resolution_time) {
      const diffMs =
        new Date(inc.resolution_time).getTime() - new Date(inc.received_time).getTime();
      if (diffMs > 0) {
        durationMinutes = Math.round(diffMs / 60000);
      }
    }

    const timeline = buildIncidentTimeline(inc, verifiedRecoveries);

    return {
      incident: inc,
      associatedRecoveries: verifiedRecoveries,
      matchingAlert,
      associationType: verifiedRecoveries.length > 0 ? "verified_association" : "correlated",
      timeline,
      durationMinutes,
    };
  });
}
