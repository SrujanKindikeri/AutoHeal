"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { ApplicationSummaryHeader } from "@/components/applications/ApplicationSummaryHeader";
import { ApplicationServiceCard } from "@/components/applications/ApplicationServiceCard";
import { ApplicationResponseTimeChart } from "@/components/applications/ApplicationResponseTimeChart";
import { ApplicationAvailabilityPanel } from "@/components/applications/ApplicationAvailabilityPanel";
import { ApplicationHttpDiagnostics } from "@/components/applications/ApplicationHttpDiagnostics";
import { ApplicationComparisonPanel } from "@/components/applications/ApplicationComparisonPanel";
import { ApplicationIncidentSignals } from "@/components/applications/ApplicationIncidentSignals";
import {
  fetchPrometheusStatus,
  fetchApplicationHealthData,
  PrometheusConnectionState,
} from "@/lib/prometheus/client";
import { ApplicationSummaryData } from "@/lib/prometheus/types";

export default function ApplicationsPage() {
  const [connection, setConnection] = useState<PrometheusConnectionState>({
    connected: false,
    endpoint: "http://localhost:9090",
  });
  const [summary, setSummary] = useState<ApplicationSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pollingActive, setPollingActive] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const isFetchingRef = useRef(false);

  const loadApplicationTelemetry = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setRefreshing(true);

    try {
      const status = await fetchPrometheusStatus();
      setConnection(status);

      if (status.connected) {
        const appData = await fetchApplicationHealthData();
        setSummary(appData);
      } else {
        setSummary(null);
      }
    } catch (err) {
      setConnection({
        connected: false,
        endpoint: "http://localhost:9090",
        error: err instanceof Error ? err.message : "Connection failed",
      });
      setSummary(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
      isFetchingRef.current = false;
      setRefreshTrigger((prev) => prev + 1);
    }
  }, []);

  useEffect(() => {
    loadApplicationTelemetry();
  }, [loadApplicationTelemetry]);

  // 15s auto-polling loop
  useEffect(() => {
    if (!pollingActive) return;

    const interval = setInterval(() => {
      loadApplicationTelemetry();
    }, 15000);

    return () => clearInterval(interval);
  }, [pollingActive, loadApplicationTelemetry]);

  const isAllHealthy = summary?.allHealthy ?? false;

  return (
    <div className="space-y-8 pb-10">
      {/* 1. Page Header */}
      <PageHeader
        title="Applications Health"
        subtitle="Live MovieFlow application availability and performance across frontend and backend tiers."
        badge={
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-apple-pill text-[11px] font-bold uppercase tracking-wider border ${
              connection.connected
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connection.connected
                  ? isAllHealthy
                    ? "bg-emerald-500 animate-pulse"
                    : "bg-amber-500"
                  : "bg-rose-500"
              }`}
            />
            {connection.connected ? "LIVE · PROMETHEUS BLACKBOX" : "PROMETHEUS DISCONNECTED"}
          </span>
        }
      />

      {/* 2. Top Summary & KPI Header */}
      <ApplicationSummaryHeader
        summary={summary}
        connected={connection.connected}
        loading={loading}
        pollingActive={pollingActive}
        onTogglePolling={() => setPollingActive(!pollingActive)}
        onManualRefresh={loadApplicationTelemetry}
        refreshing={refreshing}
      />

      {/* 3. Primary Application Service Cards (Frontend & Backend) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ApplicationServiceCard
          app={summary?.frontend ?? null}
          connected={connection.connected}
        />
        <ApplicationServiceCard
          app={summary?.backend ?? null}
          connected={connection.connected}
        />
      </div>

      {/* 4. Response Time Comparison Chart (Frontend vs Backend ms over time) */}
      <ApplicationResponseTimeChart
        connected={connection.connected}
        refreshTrigger={refreshTrigger}
      />

      {/* 5. Application Availability Panel */}
      <ApplicationAvailabilityPanel
        summary={summary}
        connected={connection.connected}
      />

      {/* 6. Synthetic HTTP Diagnostics Table (Triple-Signal Audit) */}
      <ApplicationHttpDiagnostics
        summary={summary}
        connected={connection.connected}
      />

      {/* 7. Performance Tier Comparison Matrix */}
      <ApplicationComparisonPanel
        summary={summary}
        connected={connection.connected}
      />

      {/* 8. Application Incident Signals Panel */}
      <ApplicationIncidentSignals
        summary={summary}
        connected={connection.connected}
      />
    </div>
  );
}
