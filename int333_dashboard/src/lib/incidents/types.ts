import { RecoveryHistoryItem } from "@/lib/autoheal/types";
import { PrometheusAlertItem } from "@/lib/alerts/types";

export type IncidentSeverity = "critical" | "warning" | "info";
export type IncidentStatus = "firing" | "resolved" | "active";
export type AssociationType = "verified_association" | "correlated" | "unlinked";

export interface IncidentItem {
  incident_id: string;
  fingerprint: string;
  alert_name: string;
  service: string;
  severity: IncidentSeverity;
  category: string;
  status: IncidentStatus;
  received_time: string;
  resolution_time: string | null;
  recommended_action: string;
  reason: string;
  confidence: number;
  execution_mode: string;
  cooldown_until: string | null;
  approval_status: string;
  approval_time: string | null;
  approved_by: string | null;
  recovery_status: string;
  recovery_action: string;
  recovery_start_time: string | null;
  recovery_end_time: string | null;
  recovery_duration: number;
  ansible_exit_code: number;
  ansible_output_summary: string;
  health_verification_result: string;
  cooldown_state: string;
  attempt_number: number;
  circuit_breaker_state: string;
  failure_reason: string;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  title: string;
  eventType:
    | "alert_received"
    | "incident_classified"
    | "recovery_decision"
    | "recovery_executed"
    | "recovery_blocked"
    | "health_verified"
    | "incident_resolved";
  source: string;
  description: string;
  status: "healthy" | "warning" | "critical" | "info";
  association: AssociationType;
  metadata?: Record<string, string | number | null>;
}

export interface CorrelatedIncident {
  incident: IncidentItem;
  associatedRecoveries: RecoveryHistoryItem[];
  matchingAlert?: PrometheusAlertItem;
  associationType: AssociationType;
  timeline: TimelineEvent[];
  durationMinutes: number | null;
}

export interface IncidentSummaryStats {
  totalIncidents: number;
  firingIncidents: number;
  resolvedIncidents: number;
  criticalIncidents: number;
  warningIncidents: number;
  totalRecoveryRecords: number;
  simulatedRecoveries: number;
  skippedCooldownCount: number;
  failedRecoveries: number;
  affectedServices: string[];
}

export interface CombinedIncidentsPayload {
  incidents: IncidentItem[];
  correlatedIncidents: CorrelatedIncident[];
  recoveryHistory: RecoveryHistoryItem[];
  currentAlerts: PrometheusAlertItem[];
  summary: IncidentSummaryStats;
  lastUpdated: string;
}
