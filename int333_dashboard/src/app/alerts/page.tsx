"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { AlertsSummaryCards } from "@/components/alerts/AlertsSummaryCards";
import { AlertmanagerConnectionCard } from "@/components/alerts/AlertmanagerConnectionCard";
import { AlertSeverityDistribution } from "@/components/alerts/AlertSeverityDistribution";
import { ActiveAlertsTable } from "@/components/alerts/ActiveAlertsTable";
import { PrometheusRulesTable } from "@/components/alerts/PrometheusRulesTable";
import { AlertDiagnosticsPanel } from "@/components/alerts/AlertDiagnosticsPanel";
import { fetchCombinedAlertsData } from "@/lib/alerts/client";
import { CombinedAlertsPayload } from "@/lib/alerts/types";
import { RefreshCw, Radio, Bell, ShieldCheck } from "lucide-react";

export default function AlertsPage() {
  const [data, setData] = useState<CombinedAlertsPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [refreshIntervalSec, setRefreshIntervalSec] = useState<number>(15);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>("");

  const loadAlertsData = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    }
    try {
      const payload = await fetchCombinedAlertsData();
      setData(payload);
      setLastRefreshedAt(new Date().toLocaleTimeString());
    } catch (err) {
      console.error("Failed to load alerts data:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadAlertsData(false);
  }, [loadAlertsData]);

  // Polling interval
  useEffect(() => {
    if (refreshIntervalSec <= 0) return;
    const interval = setInterval(() => {
      loadAlertsData(false);
    }, refreshIntervalSec * 1000);
    return () => clearInterval(interval);
  }, [refreshIntervalSec, loadAlertsData]);

  return (
    <div className="space-y-8">
      {/* Top Page Header with Live Badge and Refresh Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader
          title="Alerts"
          subtitle="Real-time Prometheus alert evaluation stream, threshold rules catalog, and Alertmanager routing state."
          badge={
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-status-healthy/15 text-status-healthy border border-status-healthy/30 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-healthy opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-healthy" />
              </span>
              LIVE OBSERVABILITY · READ-ONLY
            </span>
          }
        />

        {/* Refresh and Controls Bar */}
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
            onClick={() => loadAlertsData(true)}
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

      {/* Alert KPI Summary Cards */}
      {data && (
        <AlertsSummaryCards
          summary={data.summary}
          alertmanager={data.alertmanager}
          isLoading={isLoading}
        />
      )}

      {/* Alertmanager Gateway Status Card */}
      {data && (
        <AlertmanagerConnectionCard
          status={data.alertmanager}
          onRefresh={() => loadAlertsData(true)}
          isRefreshing={isRefreshing}
        />
      )}

      {/* Active Alert Severity & Rules Category Distribution */}
      {data && (
        <AlertSeverityDistribution
          summary={data.summary}
          canonicalRules={data.canonicalRules}
        />
      )}

      {/* Active Firing Alerts Feed */}
      {data && (
        <ActiveAlertsTable alerts={data.activeAlerts} isLoading={isLoading} />
      )}

      {/* Standardized Prometheus Alert Rules Catalog */}
      {data && <PrometheusRulesTable rules={data.canonicalRules} />}

      {/* Architecture Diagnostics & Observability Safety Panel */}
      <AlertDiagnosticsPanel />
    </div>
  );
}
