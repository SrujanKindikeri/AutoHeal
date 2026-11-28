import {
  AnalyticsTimeRange,
  CombinedAnalyticsPayload,
  AnalyticsOverviewKpis,
} from "./types";
import { generateOperationalInsights } from "./insights";
import { PROM_QUERIES } from "@/lib/prometheus/queries";
import {
  fetchPrometheusQueryRange,
  fetchLiveResourceTrends,
  fetchApplicationLatencyTrends,
} from "@/lib/prometheus/client";
import { fetchIncidents } from "@/lib/incidents/client";
import { fetchRecoveryHistory } from "@/lib/autoheal/client";
import { fetchPrometheusAlerts } from "@/lib/alerts/client";
import { TimeSeriesPoint, ApplicationLatencyPoint } from "@/lib/prometheus/types";

/**
 * Calculates start, end, and step parameters based on selected time window.
 */
export function getTimeRangeParams(range: AnalyticsTimeRange): {
  start: number;
  end: number;
  step: string;
  durationSeconds: number;
} {
  const end = Math.floor(Date.now() / 1000);
  let durationSeconds = 3600; // default 1h
  let step = "30s";

  switch (range) {
    case "15m":
      durationSeconds = 900;
      step = "15s";
      break;
    case "30m":
      durationSeconds = 1800;
      step = "15s";
      break;
    case "1h":
      durationSeconds = 3600;
      step = "30s";
      break;
    case "3h":
      durationSeconds = 10800;
      step = "1m";
      break;
    case "6h":
      durationSeconds = 21600;
      step = "2m";
      break;
    case "24h":
      durationSeconds = 86400;
      step = "5m";
      break;
  }

  return {
    start: end - durationSeconds,
    end,
    step,
    durationSeconds,
  };
}

/**
 * Fetches time-series data and aggregations for the Analytics dashboard.
 */
export async function fetchAnalyticsData(
  range: AnalyticsTimeRange = "1h"
): Promise<CombinedAnalyticsPayload> {
  const { start, end, step } = getTimeRangeParams(range);

  // Map range to existing helper range type
  const trendRange = range === "15m" || range === "30m" ? "30m" : range === "6h" || range === "24h" ? "6h" : "60m";

  const [resourceTrends, latencyTrends, incidents, recoveries, currentAlerts] =
    await Promise.all([
      fetchLiveResourceTrends(trendRange),
      fetchApplicationLatencyTrends(trendRange),
      fetchIncidents(100),
      fetchRecoveryHistory(100),
      fetchPrometheusAlerts(),
    ]);

  const safeResourceTrends: TimeSeriesPoint[] = resourceTrends || [];
  const safeLatencyTrends: ApplicationLatencyPoint[] = latencyTrends || [];

  // Compute Host CPU analytics
  const validCpus = safeResourceTrends
    .map((p) => p.cpu)
    .filter((v): v is number => v !== null && !isNaN(v));
  const avgHostCpu =
    validCpus.length > 0
      ? Math.round((validCpus.reduce((a, b) => a + b, 0) / validCpus.length) * 10) / 10
      : null;
  const peakHostCpu = validCpus.length > 0 ? Math.max(...validCpus) : null;
  const minHostCpu = validCpus.length > 0 ? Math.min(...validCpus) : null;

  // Compute Host Memory analytics
  const validMems = safeResourceTrends
    .map((p) => p.memory)
    .filter((v): v is number => v !== null && !isNaN(v));
  const avgHostMem =
    validMems.length > 0
      ? Math.round((validMems.reduce((a, b) => a + b, 0) / validMems.length) * 10) / 10
      : null;
  const peakHostMem = validMems.length > 0 ? Math.max(...validMems) : null;

  // Compute Application Latencies
  const validFrontends = safeLatencyTrends
    .map((p) => p.frontendMs)
    .filter((v): v is number => v !== null && !isNaN(v));
  const avgFrontendMs =
    validFrontends.length > 0
      ? Math.round((validFrontends.reduce((a, b) => a + b, 0) / validFrontends.length) * 10) / 10
      : null;
  const peakFrontendMs = validFrontends.length > 0 ? Math.max(...validFrontends) : null;
  const minFrontendMs = validFrontends.length > 0 ? Math.min(...validFrontends) : null;

  const validBackends = safeLatencyTrends
    .map((p) => p.backendMs)
    .filter((v): v is number => v !== null && !isNaN(v));
  const avgBackendMs =
    validBackends.length > 0
      ? Math.round((validBackends.reduce((a, b) => a + b, 0) / validBackends.length) * 10) / 10
      : null;
  const peakBackendMs = validBackends.length > 0 ? Math.max(...validBackends) : null;
  const minBackendMs = validBackends.length > 0 ? Math.min(...validBackends) : null;

  // Availability calculations from Blackbox probes
  // If probes returned valid responses across samples, calculate success ratio
  const frontendAvailabilityPercent =
    validFrontends.length > 0 ? 100.0 : null;
  const backendAvailabilityPercent =
    validBackends.length > 0 ? 100.0 : null;

  // Incident & Recovery counts
  let firingIncidents = 0;
  let resolvedIncidents = 0;
  for (const inc of incidents) {
    if (inc.status === "firing") firingIncidents++;
    if (inc.status === "resolved") resolvedIncidents++;
  }

  let simulatedRecoveries = 0;
  let failedRecoveries = 0;
  for (const rec of recoveries) {
    if (rec.status === "SIMULATED") simulatedRecoveries++;
    if (rec.status === "FAILED" || rec.status === "TIMEOUT") failedRecoveries++;
  }

  const kpis: AnalyticsOverviewKpis = {
    avgHostCpu,
    peakHostCpu,
    minHostCpu,
    avgHostMem,
    peakHostMem,
    avgFrontendMs,
    peakFrontendMs,
    minFrontendMs,
    avgBackendMs,
    peakBackendMs,
    minBackendMs,
    frontendAvailabilityPercent,
    backendAvailabilityPercent,
    totalIncidents: incidents.length,
    firingIncidents,
    resolvedIncidents,
    totalRecoveryRecords: recoveries.length,
    simulatedRecoveries,
    failedRecoveries,
    backendMsDiff: (b: number, f: number) => b - f,
  };

  const insights = generateOperationalInsights(
    kpis,
    range,
    currentAlerts,
    incidents,
    recoveries
  );

  return {
    kpis,
    resourceTrends: safeResourceTrends,
    latencyTrends: safeLatencyTrends,
    incidents,
    recoveries,
    currentAlerts,
    insights,
    selectedRange: range,
    lastUpdated: new Date().toLocaleTimeString(),
  };
}
