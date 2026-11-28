"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { OverviewDemoBanner } from "@/components/overview/OverviewDemoBanner";
import { OverviewKpiCards } from "@/components/overview/OverviewKpiCards";
import { OverviewResourceChart } from "@/components/overview/OverviewResourceChart";
import { OverviewServiceGrid } from "@/components/overview/OverviewServiceGrid";
import { OverviewAlertsFeed } from "@/components/overview/OverviewAlertsFeed";
import { OverviewAutoHealFlow } from "@/components/overview/OverviewAutoHealFlow";
import { OverviewIncidentTimeline } from "@/components/overview/OverviewIncidentTimeline";
import { OverviewQuickNav } from "@/components/overview/OverviewQuickNav";
import {
  fetchPrometheusStatus,
  fetchLiveHostMetrics,
  fetchTargetSummary,
  PrometheusConnectionState,
} from "@/lib/prometheus/client";
import { HostLiveMetrics, TargetSummary } from "@/lib/prometheus/types";

export default function OverviewPage() {
  const [connection, setConnection] = useState<PrometheusConnectionState>({
    connected: false,
    endpoint: "http://localhost:9090",
  });
  const [hostMetrics, setHostMetrics] = useState<HostLiveMetrics | null>(null);
  const [targetSummary, setTargetSummary] = useState<TargetSummary | null>(null);

  const isFetchingRef = useRef(false);

  const loadLiveOverviewData = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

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
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    loadLiveOverviewData();

    // 15s polling
    const interval = setInterval(() => {
      loadLiveOverviewData();
    }, 15000);

    return () => clearInterval(interval);
  }, [loadLiveOverviewData]);

  const isPrometheusLive = connection.connected;

  return (
    <div className="space-y-8 pb-10">
      {/* 1. Header with Title, Subtitle, and dynamic live/demo indicator */}
      <PageHeader
        title="MovieFlow AutoHeal"
        subtitle="Infrastructure observability & self-healing overview"
        badge={
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-apple-pill text-[11px] font-bold uppercase tracking-wider border ${
              isPrometheusLive
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  isPrometheusLive ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isPrometheusLive ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
            </span>
            {isPrometheusLive
              ? "HYBRID MODE · PROMETHEUS LIVE · DEMO ENGINES"
              : "DEMO MODE · SAMPLE DATA · NOT LIVE"}
          </span>
        }
      />

      {/* 2. Top Banner: Apple-styled Demo Mode / Live Telemetry Context Banner */}
      <OverviewDemoBanner connection={connection} />

      {/* 3. Six KPI Cards (Consumes live target count and host metrics when connected) */}
      <OverviewKpiCards
        isPrometheusLive={isPrometheusLive}
        targetSummary={targetSummary}
        hostMetrics={hostMetrics}
      />

      {/* 4. Infrastructure Resource Trends Line Chart (Recharts + 30m/60m/6h selector) */}
      <OverviewResourceChart isPrometheusLive={isPrometheusLive} />

      {/* 5. Service Health Section (11 Platform Services) */}
      <OverviewServiceGrid />

      {/* 6. Multi-Column: Alerts Feed & Incident Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <OverviewAlertsFeed />
        <OverviewIncidentTimeline />
      </div>

      {/* 7. AutoHeal Overview Card & 5-Step Pipeline Flow */}
      <OverviewAutoHealFlow />

      {/* 8. Quick Navigation to all 9 existing sub-dashboards */}
      <OverviewQuickNav />
    </div>
  );
}
