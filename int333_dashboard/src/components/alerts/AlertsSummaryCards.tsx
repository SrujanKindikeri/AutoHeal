import React from "react";
import { MetricCard } from "@/components/ui/MetricCard";
import { AlertsSummaryStats, AlertmanagerStatus } from "@/lib/alerts/types";
import { Bell, AlertCircle, AlertTriangle, ShieldCheck, Radio } from "lucide-react";

interface AlertsSummaryCardsProps {
  summary: AlertsSummaryStats;
  alertmanager: AlertmanagerStatus;
  isLoading?: boolean;
}

export function AlertsSummaryCards({
  summary,
  alertmanager,
  isLoading = false,
}: AlertsSummaryCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-surface-subtle border border-border-subtle" />
        ))}
      </div>
    );
  }

  const isAllClear = summary.totalActive === 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Active Firing Alerts */}
      <MetricCard
        title="Active Firing Alerts"
        value={summary.firingCount.toString()}
        subtitle={
          isAllClear
            ? "No active threshold breaches"
            : `${summary.firingCount} firing, ${summary.pendingCount} pending`
        }
        status={isAllClear ? "healthy" : summary.firingCount > 0 ? "critical" : "warning"}
        statusLabel={isAllClear ? "All Normal" : `${summary.totalActive} Active`}
        icon={isAllClear ? ShieldCheck : Bell}
      />

      {/* Critical Alerts */}
      <MetricCard
        title="Critical Alerts"
        value={summary.criticalCount.toString()}
        subtitle="Availability & service outage"
        status={summary.criticalCount === 0 ? "healthy" : "critical"}
        statusLabel={summary.criticalCount === 0 ? "0 Critical" : "Action Required"}
        icon={AlertCircle}
      />

      {/* Warning Alerts */}
      <MetricCard
        title="Warning Alerts"
        value={summary.warningCount.toString()}
        subtitle="Resource & latency thresholds"
        status={summary.warningCount === 0 ? "healthy" : "warning"}
        statusLabel={summary.warningCount === 0 ? "0 Warning" : `${summary.warningCount} Exceeded`}
        icon={AlertTriangle}
      />

      {/* Alertmanager Router Status */}
      <MetricCard
        title="Alertmanager Router"
        value={alertmanager.connected ? "ONLINE" : "OFFLINE"}
        subtitle={
          alertmanager.connected
            ? `Port :9093 · ${alertmanager.latencyMs}ms latency`
            : "Port :9093 · Dispatch paused"
        }
        status={alertmanager.connected ? "healthy" : "critical"}
        statusLabel={alertmanager.connected ? "Active" : "Disconnected"}
        icon={Radio}
      />
    </div>
  );
}
