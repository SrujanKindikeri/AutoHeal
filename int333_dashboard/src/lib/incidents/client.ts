import {
  IncidentItem,
  CombinedIncidentsPayload,
  IncidentSummaryStats,
} from "./types";
import { correlateIncidents } from "./correlation";
import { fetchRecoveryHistory } from "@/lib/autoheal/client";
import { fetchPrometheusAlerts } from "@/lib/alerts/client";

/**
 * Fetches all incidents from AutoHeal SQLite store through our secure server proxy.
 */
export async function fetchIncidents(limit: number = 100): Promise<IncidentItem[]> {
  try {
    const res = await fetch(`/api/autoheal/incidents?limit=${limit}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("fetchIncidents error:", err);
    return [];
  }
}

/**
 * Aggregates all incident investigation data into a unified payload.
 */
export async function fetchCombinedIncidentData(): Promise<CombinedIncidentsPayload> {
  const [incidents, recoveries, currentAlerts] = await Promise.all([
    fetchIncidents(100),
    fetchRecoveryHistory(100),
    fetchPrometheusAlerts(),
  ]);

  const correlatedIncidents = correlateIncidents(incidents, recoveries, currentAlerts);

  // Calculate summary metrics strictly from real data
  let firingCount = 0;
  let resolvedCount = 0;
  let criticalCount = 0;
  let warningCount = 0;
  const affectedServicesSet = new Set<string>();

  for (const inc of incidents) {
    if (inc.status === "firing") firingCount++;
    if (inc.status === "resolved") resolvedCount++;
    if (inc.severity === "critical") criticalCount++;
    if (inc.severity === "warning") warningCount++;
    if (inc.service) affectedServicesSet.add(inc.service.toLowerCase());
  }

  let simulatedRecoveries = 0;
  let skippedCooldownCount = 0;
  let failedRecoveries = 0;

  for (const rec of recoveries) {
    if (rec.status === "SIMULATED") simulatedRecoveries++;
    if (rec.status === "SKIPPED_COOLDOWN") skippedCooldownCount++;
    if (rec.status === "FAILED" || rec.status === "TIMEOUT") failedRecoveries++;
  }

  const summary: IncidentSummaryStats = {
    totalIncidents: incidents.length,
    firingIncidents: firingCount,
    resolvedIncidents: resolvedCount,
    criticalIncidents: criticalCount,
    warningIncidents: warningCount,
    totalRecoveryRecords: recoveries.length,
    simulatedRecoveries,
    skippedCooldownCount,
    failedRecoveries,
    affectedServices: Array.from(affectedServicesSet),
  };

  return {
    incidents,
    correlatedIncidents,
    recoveryHistory: recoveries,
    currentAlerts,
    summary,
    lastUpdated: new Date().toLocaleTimeString(),
  };
}
