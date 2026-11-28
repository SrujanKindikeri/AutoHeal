"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { InfrastructureKpiSummary } from "@/components/infrastructure/InfrastructureKpiSummary";
import { HostResourcePanel } from "@/components/infrastructure/HostResourcePanel";
import { ContainerResourceTable } from "@/components/infrastructure/ContainerResourceTable";
import { ContainerResourceRanking } from "@/components/infrastructure/ContainerResourceRanking";
import { InfrastructureResourceCharts } from "@/components/infrastructure/InfrastructureResourceCharts";
import { MonitoringComponentGrid } from "@/components/infrastructure/MonitoringComponentGrid";
import { InfrastructureDiagnosticsPanel } from "@/components/infrastructure/InfrastructureDiagnosticsPanel";
import {
  fetchPrometheusStatus,
  fetchDetailedHostMetrics,
  fetchObservedContainers,
  fetchTargetSummary,
  PrometheusConnectionState,
} from "@/lib/prometheus/client";
import {
  DetailedHostMetrics,
  ContainerObservedItem,
  TargetSummary,
} from "@/lib/prometheus/types";
import { RefreshCw } from "lucide-react";

export default function InfrastructurePage() {
  const [connection, setConnection] = useState<PrometheusConnectionState>({
    connected: false,
    endpoint: "http://localhost:9090",
  });
  const [metrics, setMetrics] = useState<DetailedHostMetrics | null>(null);
  const [containers, setContainers] = useState<ContainerObservedItem[]>([]);
  const [targetSummary, setTargetSummary] = useState<TargetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pollingActive, setPollingActive] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const isFetchingRef = useRef(false);

  const loadInfrastructureData = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setRefreshing(true);

    try {
      const status = await fetchPrometheusStatus();
      setConnection(status);

      if (status.connected) {
        const [detailedHost, observedContainers, targets] = await Promise.all([
          fetchDetailedHostMetrics(),
          fetchObservedContainers(),
          fetchTargetSummary(),
        ]);
        setMetrics(detailedHost);
        setContainers(observedContainers);
        setTargetSummary(targets);
      } else {
        setMetrics(null);
        setContainers([]);
        setTargetSummary(null);
      }
    } catch (err) {
      setConnection({
        connected: false,
        endpoint: "http://localhost:9090",
        error: err instanceof Error ? err.message : "Connection failed",
      });
      setMetrics(null);
      setContainers([]);
      setTargetSummary(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
      isFetchingRef.current = false;
      setRefreshTrigger((prev) => prev + 1);
    }
  }, []);

  useEffect(() => {
    loadInfrastructureData();
  }, [loadInfrastructureData]);

  // 15s auto-polling loop
  useEffect(() => {
    if (!pollingActive) return;

    const interval = setInterval(() => {
      loadInfrastructureData();
    }, 15000);

    return () => clearInterval(interval);
  }, [pollingActive, loadInfrastructureData]);

  return (
    <div className="space-y-8 pb-10">
      {/* 1. Page Header */}
      <PageHeader
        title="Infrastructure Health"
        subtitle="Host telemetry, container workloads, and hardware resource utilization across movieflow_net."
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
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPollingActive(!pollingActive)}
              className={`px-3 py-1.5 rounded-apple-pill text-xs font-semibold border transition-all ${
                pollingActive
                  ? "bg-primary-subtle text-primary border-primary/30"
                  : "bg-surface-subtle text-content-muted border-border"
              }`}
            >
              {pollingActive ? "Auto-Polling: 15s" : "Polling: Paused"}
            </button>

            <button
              type="button"
              onClick={loadInfrastructureData}
              disabled={refreshing}
              className="p-1.5 rounded-apple-pill bg-surface-subtle border border-border text-content-secondary hover:text-content-primary transition-colors disabled:opacity-50"
              title="Manual refresh"
              aria-label="Refresh telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
            </button>
          </div>
        }
      />

      {/* 2. Infrastructure Health Summary KPI Cards */}
      <InfrastructureKpiSummary
        metrics={metrics}
        targetSummary={targetSummary}
        connected={connection.connected}
        loading={loading}
      />

      {/* 3. Host Resource Monitoring (CPU & RAM Breakdown Panels) */}
      <HostResourcePanel
        metrics={metrics}
        connected={connection.connected}
      />

      {/* 4. Infrastructure Resource Trends Time-Series Charts */}
      <InfrastructureResourceCharts
        connected={connection.connected}
        refreshTrigger={refreshTrigger}
      />

      {/* 5. Container Resource Monitoring (cAdvisor Observed Workload Table) */}
      <ContainerResourceTable
        containers={containers}
        connected={connection.connected}
        loading={loading}
      />

      {/* 6. Container Resource Ranking (Top CPU and Memory Consumers) */}
      <ContainerResourceRanking
        containers={containers}
        hostTotalMemoryBytes={metrics?.memoryTotalBytes ?? null}
        connected={connection.connected}
      />

      {/* 7. Monitoring Component Health Grid (Prometheus, Node Exporter, cAdvisor, Blackbox, AutoHeal, Alertmanager) */}
      <MonitoringComponentGrid
        targets={targetSummary?.targets || []}
        connected={connection.connected}
      />

      {/* 8. Infrastructure Diagnostics Panel (Observed Issues, Availability Boundaries, Capacity Thresholds) */}
      <InfrastructureDiagnosticsPanel
        metrics={metrics}
        targetSummary={targetSummary}
        connected={connection.connected}
      />
    </div>
  );
}
