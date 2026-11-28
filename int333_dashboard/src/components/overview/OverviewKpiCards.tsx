"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatusBadge, StatusType } from "@/components/ui/StatusBadge";
import {
  Server,
  Boxes,
  Crosshair,
  Bell,
  ShieldCheck,
  History,
  TrendingUp,
} from "lucide-react";
import { TargetSummary, HostLiveMetrics } from "@/lib/prometheus/types";

interface OverviewKpiCardsProps {
  isPrometheusLive?: boolean;
  targetSummary?: TargetSummary | null;
  hostMetrics?: HostLiveMetrics | null;
}

export function OverviewKpiCards({
  isPrometheusLive = false,
  targetSummary,
  hostMetrics,
}: OverviewKpiCardsProps) {
  const kpiItems = [
    {
      id: "health",
      title: "Infrastructure Health",
      value:
        isPrometheusLive && targetSummary
          ? `${targetSummary.healthPercentage}%`
          : "91%",
      label:
        isPrometheusLive && targetSummary
          ? "Live target availability"
          : "Demo health score",
      status:
        isPrometheusLive && targetSummary
          ? targetSummary.healthPercentage >= 90
            ? ("healthy" as StatusType)
            : ("warning" as StatusType)
          : ("healthy" as StatusType),
      subtitle:
        isPrometheusLive && targetSummary
          ? `${targetSummary.up} of ${targetSummary.total} targets reporting UP`
          : "Weighted cluster availability",
      icon: Server,
      trend: isPrometheusLive ? "Dynamic Prometheus metric" : "+1.2% simulated",
      sourceBadge: isPrometheusLive ? "LIVE · PROMETHEUS" : "DEMO · SIMULATED",
    },
    {
      id: "containers",
      title: "Containers",
      value: "11 / 11",
      label: "Sample container status",
      status: "healthy" as StatusType,
      subtitle: "11 platform services defined",
      icon: Boxes,
      trend: "Phase 5 Docker integration",
      sourceBadge: "DEMO · PHASE 5",
    },
    {
      id: "targets",
      title: "Monitoring Targets",
      value:
        isPrometheusLive && targetSummary
          ? `${targetSummary.up} / ${targetSummary.total}`
          : "8 / 8",
      label:
        isPrometheusLive && targetSummary
          ? `${targetSummary.up} of ${targetSummary.total} UP targets`
          : "Sample scrape targets",
      status:
        isPrometheusLive && targetSummary
          ? targetSummary.down > 0
            ? ("warning" as StatusType)
            : ("healthy" as StatusType)
          : ("healthy" as StatusType),
      subtitle:
        isPrometheusLive && targetSummary
          ? `${targetSummary.total} scrape jobs registered in TSDB`
          : "Prometheus exporter pool",
      icon: Crosshair,
      trend:
        isPrometheusLive && targetSummary
          ? `${targetSummary.down} target DOWN (alertmanager)`
          : "Zero scrape drops",
      sourceBadge: isPrometheusLive ? "LIVE · PROMETHEUS" : "DEMO · SIMULATED",
    },
    {
      id: "alerts",
      title: "Active Alerts",
      value: "2",
      label: "Demo alerts",
      status: "warning" as StatusType,
      subtitle: "1 Host CPU · 1 Latency",
      icon: Bell,
      trend: "Phase 6 Alertmanager feed",
      sourceBadge: "DEMO · PHASE 6",
    },
    {
      id: "autoheal",
      title: "AutoHeal Status",
      value: "DRY-RUN",
      label: "Execution disabled",
      status: "info" as StatusType,
      subtitle: "Safe audit classification",
      icon: ShieldCheck,
      trend: "Phase 7 daemon telemetry",
      sourceBadge: "DEMO · PHASE 7",
    },
    {
      id: "incidents",
      title: "Incidents Today",
      value: "4",
      label: "Sample incident count",
      status: "warning" as StatusType,
      subtitle: "Logged to simulated ledger",
      icon: History,
      trend: "Phase 8 SQLite registry",
      sourceBadge: "DEMO · PHASE 8",
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold tracking-wider uppercase text-content-muted">
          Observability Key Performance Indicators
        </span>
        <div className="flex items-center gap-2">
          {isPrometheusLive && (
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
              Targets & Telemetry: Live
            </span>
          )}
          <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
            Source Badge Verified
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiItems.map((kpi) => {
          const Icon = kpi.icon;
          const isLive = kpi.sourceBadge.startsWith("LIVE");

          return (
            <GlassCard
              key={kpi.id}
              hoverEffect
              className="flex flex-col justify-between p-4 transition-all duration-200 hover:-translate-y-0.5"
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-content-secondary line-clamp-1">
                  {kpi.title}
                </span>
                <div className="p-1.5 rounded-xl bg-surface-subtle text-content-secondary border border-border-subtle shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Metric Value */}
              <div className="my-2">
                <div className="text-2xl font-bold tracking-tight text-content-primary">
                  {kpi.value}
                </div>
                <p className="text-[11px] text-content-muted mt-0.5 line-clamp-1">
                  {kpi.subtitle}
                </p>
              </div>

              {/* Status, Trend & Source badge */}
              <div className="pt-2 border-t border-border-subtle flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <StatusBadge status={kpi.status} label={kpi.label} />
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span
                    className={`font-semibold uppercase tracking-wider px-1.5 py-0.2 rounded ${
                      isLive
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {kpi.sourceBadge}
                  </span>
                  {kpi.trend && (
                    <span className="text-content-muted truncate ml-1">{kpi.trend}</span>
                  )}
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
