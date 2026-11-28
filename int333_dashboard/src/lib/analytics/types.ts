import { TimeSeriesPoint, ApplicationLatencyPoint } from "@/lib/prometheus/types";
import { IncidentItem } from "@/lib/incidents/types";
import { RecoveryHistoryItem } from "@/lib/autoheal/types";
import { PrometheusAlertItem } from "@/lib/alerts/types";

export type AnalyticsTimeRange = "15m" | "30m" | "1h" | "3h" | "6h" | "24h";

export interface AnalyticsOverviewKpis {
  avgHostCpu: number | null;
  peakHostCpu: number | null;
  minHostCpu: number | null;
  avgHostMem: number | null;
  peakHostMem: number | null;
  avgFrontendMs: number | null;
  peakFrontendMs: number | null;
  minFrontendMs: number | null;
  avgBackendMs: number | null;
  peakBackendMs: number | null;
  minBackendMs: number | null;
  frontendAvailabilityPercent: number | null;
  backendAvailabilityPercent: number | null;
  totalIncidents: number;
  firingIncidents: number;
  resolvedIncidents: number;
  totalRecoveryRecords: number;
  simulatedRecoveries: number;
  failedRecoveries: number;
}

export interface AnalyticsInsightItem {
  id: string;
  category: "infrastructure" | "application" | "recovery" | "alert";
  severity: "info" | "warning" | "healthy" | "critical";
  title: string;
  observation: string;
  metricName: string;
  measuredValue: string;
  window: string;
  source: string;
  confidence: string;
}

export interface CombinedAnalyticsPayload {
  kpis: AnalyticsOverviewKpis;
  resourceTrends: TimeSeriesPoint[];
  latencyTrends: ApplicationLatencyPoint[];
  incidents: IncidentItem[];
  recoveries: RecoveryHistoryItem[];
  currentAlerts: PrometheusAlertItem[];
  insights: AnalyticsInsightItem[];
  selectedRange: AnalyticsTimeRange;
  lastUpdated: string;
}
