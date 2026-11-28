"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { PrometheusConnectionCard } from "@/components/monitoring/PrometheusConnectionCard";
import { MonitoringMetricCards } from "@/components/monitoring/MonitoringMetricCards";
import { MonitoringResourceCharts } from "@/components/monitoring/MonitoringResourceCharts";
import { MonitoringTargetTable } from "@/components/monitoring/MonitoringTargetTable";
import {
  fetchPrometheusStatus,
  fetchLiveHostMetrics,
  fetchTargetSummary,
  PrometheusConnectionState,
} from "@/lib/prometheus/client";
import { HostLiveMetrics, TargetSummary } from "@/lib/prometheus/types";

export default function MonitoringPage() {
  const [connection, setConnection] = useState<PrometheusConnectionState>({
    connected: false,
    endpoint: "http://localhost:9090",
  });
  const [hostMetrics, setHostMetrics] = useState<HostLiveMetrics | null>(null);
  const [targetSummary, setTargetSummary] = useState<TargetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pollingActive, setPollingActive] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const isFetchingRef = useRef(false);

  const loadAllTelemetry = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setRefreshing(true);

    try {
      const status = await fetchPrometheusStatus();
      setConnection(status);

      if (status.connected) {
        const [metrics, targets] = await Promise.all([
          fetchLiveHostMetrics(),
          fetchTargetSummary(),
        ]);
        setHostMetrics(metrics);
        setTargetSummary(targets);
      } else {
        setHostMetrics(null);
        setTargetSummary(null);
      }
    } catch (err) {
      setConnection({
        connected: false,
        endpoint: "http://localhost:9090",
        error: err instanceof Error ? err.message : "Connection failed",
      });
      setHostMetrics(null);
      setTargetSummary(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
      isFetchingRef.current = false;
      setRefreshTrigger((prev) => prev + 1);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadAllTelemetry();
  }, [loadAllTelemetry]);

  // Polling loop (default: 15s)
  useEffect(() => {
    if (!pollingActive) return;

    const interval = setInterval(() => {
      loadAllTelemetry();
    }, 15000);

    return () => clearInterval(interval);
  }, [pollingActive, loadAllTelemetry]);

  return (
    <div className="space-y-8 pb-10">
      {/* Page Header */}
      <PageHeader
        title="Monitoring"
        subtitle="Prometheus time-series telemetry, exporter status, and scrape target observability."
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
                connection.connected ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
              }`}
            />
            {connection.connected ? "LIVE · PROMETHEUS CONNECTED" : "PROMETHEUS DISCONNECTED"}
          </span>
        }
      />

      {/* 1. Prometheus Telemetry Connection & Diagnostics */}
      <PrometheusConnectionCard
        connected={connection.connected}
        endpoint={connection.endpoint}
        version={connection.version}
        latencyMs={connection.latencyMs}
        lastUpdated={hostMetrics?.lastUpdated || connection.timestamp}
        pollingActive={pollingActive}
        onTogglePolling={() => setPollingActive(!pollingActive)}
        onManualRefresh={loadAllTelemetry}
        refreshing={refreshing}
        error={connection.error}
      />

      {/* 2. Live Metric Cards (Dynamic targets, UP/DOWN, CPU, Memory) */}
      <MonitoringMetricCards
        connected={connection.connected}
        loading={loading}
        targetSummary={targetSummary}
        hostMetrics={hostMetrics}
      />

      {/* 3. Live Resource Trends Chart (CPU, Memory, Container Load via query_range) */}
      <MonitoringResourceCharts
        connected={connection.connected}
        refreshTrigger={refreshTrigger}
      />

      {/* 4. Target Health Table (Live scrape targets, instances, error states) */}
      <MonitoringTargetTable
        targets={targetSummary?.targets || []}
        connected={connection.connected}
        loading={loading}
      />
    </div>
  );
}
