"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { IncidentSummaryCards } from "@/components/incidents/IncidentSummaryCards";
import { IncidentCorrelationPanel } from "@/components/incidents/IncidentCorrelationPanel";
import { IncidentFeedTable } from "@/components/incidents/IncidentFeedTable";
import { IncidentDetailPanel } from "@/components/incidents/IncidentDetailPanel";
import { IncidentMetricsDistribution } from "@/components/incidents/IncidentMetricsDistribution";
import { IncidentDiagnosticsPanel } from "@/components/incidents/IncidentDiagnosticsPanel";
import { fetchCombinedIncidentData } from "@/lib/incidents/client";
import { CombinedIncidentsPayload, CorrelatedIncident } from "@/lib/incidents/types";
import { RefreshCw, ShieldAlert, Fingerprint } from "lucide-react";

export default function IncidentsPage() {
  const [data, setData] = useState<CombinedIncidentsPayload | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<CorrelatedIncident | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [refreshIntervalSec, setRefreshIntervalSec] = useState<number>(15);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>("");

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    }
    try {
      const payload = await fetchCombinedIncidentData();
      setData(payload);
      setLastRefreshedAt(new Date().toLocaleTimeString());

      // Retain or set selected incident
      if (payload.correlatedIncidents.length > 0) {
        setSelectedIncident((prev) => {
          if (!prev) return payload.correlatedIncidents[0];
          const found = payload.correlatedIncidents.find(
            (c) => c.incident.incident_id === prev.incident.incident_id
          );
          return found || payload.correlatedIncidents[0];
        });
      }
    } catch (err) {
      console.error("Failed to load Incident investigation data:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Periodic polling
  useEffect(() => {
    if (refreshIntervalSec <= 0) return;
    const interval = setInterval(() => {
      loadData(false);
    }, refreshIntervalSec * 1000);
    return () => clearInterval(interval);
  }, [refreshIntervalSec, loadData]);

  return (
    <div className="space-y-8">
      {/* Top Header with Live Badge and Refresh Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader
          title="Incident Investigation & Audit Trail"
          subtitle="Persistent SQLite incident store, verified Ansible recovery executions, decision dossiers, and chronological timelines."
          badge={
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-status-healthy/15 text-status-healthy border border-status-healthy/30 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-healthy opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-healthy" />
              </span>
              LIVE INCIDENT INVESTIGATION · READ-ONLY
            </span>
          }
        />

        {/* Controls Bar */}
        <div className="flex items-center gap-2 self-start md:self-center">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-content-secondary">
            <span className="text-content-muted">Refresh:</span>
            <select
              value={refreshIntervalSec}
              onChange={(e) => setRefreshIntervalSec(Number(e.target.value))}
              className="bg-transparent font-medium text-content-primary focus:outline-none cursor-pointer"
            >
              <option value={10}>10s</option>
              <option value={15}>15s</option>
              <option value={30}>30s</option>
              <option value={60}>60s</option>
              <option value={0}>Manual</option>
            </select>
          </div>

          <button
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>

          {lastRefreshedAt && (
            <span className="text-[11px] text-content-muted hidden sm:inline ml-1 font-mono">
              Updated {lastRefreshedAt}
            </span>
          )}
        </div>
      </div>

      {/* 1. Incident KPI Summary Cards */}
      {data && <IncidentSummaryCards summary={data.summary} isLoading={isLoading} />}

      {/* 2. Incident Correlation Methodology */}
      <IncidentCorrelationPanel />

      {/* 3. Incident Feed & Selected Dossier Split View */}
      {data && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Feed Table (7 cols on xl) */}
          <div className="xl:col-span-7">
            <IncidentFeedTable
              correlatedIncidents={data.correlatedIncidents}
              selectedIncidentId={selectedIncident?.incident.incident_id || null}
              onSelectIncident={(inc) => setSelectedIncident(inc)}
              isLoading={isLoading}
            />
          </div>

          {/* Detailed Investigation Dossier & Timeline (5 cols on xl) */}
          <div className="xl:col-span-5 sticky top-6">
            <IncidentDetailPanel
              correlatedIncident={selectedIncident}
              onClose={() => setSelectedIncident(null)}
            />
          </div>
        </div>
      )}

      {/* 4. Incident Analytics & Recovery Outcome Distribution */}
      {data && (
        <IncidentMetricsDistribution
          summary={data.summary}
          incidents={data.correlatedIncidents}
          recoveries={data.recoveryHistory}
        />
      )}

      {/* 5. Observability Diagnostics & Non-Operational Safety Architecture */}
      <IncidentDiagnosticsPanel />
    </div>
  );
}
