"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { TargetSummary, HostLiveMetrics } from "@/lib/prometheus/types";
import { Target, CheckCircle2, AlertTriangle, ShieldCheck, Cpu, HardDrive } from "lucide-react";

interface MonitoringMetricCardsProps {
  connected: boolean;
  loading: boolean;
  targetSummary: TargetSummary | null;
  hostMetrics: HostLiveMetrics | null;
}

export function MonitoringMetricCards({
  connected,
  loading,
  targetSummary,
  hostMetrics,
}: MonitoringMetricCardsProps) {
  const cards = [
    {
      title: "Total Targets",
      value: connected && targetSummary ? `${targetSummary.total}` : "--",
      subtitle: "Active scrape configurations",
      badge: connected ? "LIVE · PROMETHEUS" : "DISCONNECTED",
      status: connected ? ("info" as const) : ("unknown" as const),
      icon: Target,
      extra: connected && targetSummary ? `${targetSummary.total} scrape jobs` : "Awaiting TSDB",
    },
    {
      title: "UP Targets",
      value: connected && targetSummary ? `${targetSummary.up}` : "--",
      subtitle: "Actively reporting healthy",
      badge: connected ? "LIVE" : "DISCONNECTED",
      status: connected && targetSummary && targetSummary.up > 0 ? ("healthy" as const) : ("unknown" as const),
      icon: CheckCircle2,
      extra: connected && targetSummary ? `${targetSummary.up} of ${targetSummary.total} online` : "--",
    },
    {
      title: "DOWN Targets",
      value: connected && targetSummary ? `${targetSummary.down}` : "--",
      subtitle: "Scrape failures or timeouts",
      badge: connected ? (targetSummary && targetSummary.down > 0 ? "ATTENTION" : "OPTIMAL") : "DISCONNECTED",
      status: connected && targetSummary && targetSummary.down > 0 ? ("warning" as const) : ("healthy" as const),
      icon: AlertTriangle,
      extra: connected && targetSummary && targetSummary.down > 0 ? "Requires inspection" : "Zero scrape failures",
    },
    {
      title: "Target Health",
      value: connected && targetSummary ? `${targetSummary.healthPercentage}%` : "--",
      subtitle: "Exporter availability ratio",
      badge: connected ? "LIVE METRIC" : "DISCONNECTED",
      status:
        connected && targetSummary
          ? targetSummary.healthPercentage >= 90
            ? ("healthy" as const)
            : ("warning" as const)
          : ("unknown" as const),
      icon: ShieldCheck,
      extra: connected && targetSummary ? `${targetSummary.healthPercentage}% scrape success` : "--",
    },
    {
      title: "Host CPU Usage",
      value: connected && hostMetrics?.cpuUsagePercent !== null ? `${hostMetrics?.cpuUsagePercent}%` : "--",
      subtitle: "Node Exporter 1m rate",
      badge: connected ? "LIVE · NODE" : "UNAVAILABLE",
      status:
        connected && hostMetrics && hostMetrics.cpuUsagePercent !== null
          ? hostMetrics.cpuUsagePercent > 80
            ? ("warning" as const)
            : ("healthy" as const)
          : ("unknown" as const),
      icon: Cpu,
      extra: connected && hostMetrics?.cpuUsagePercent !== null ? "Host hardware load" : "--",
    },
    {
      title: "Host Memory Usage",
      value: connected && hostMetrics?.memoryUsagePercent !== null ? `${hostMetrics?.memoryUsagePercent}%` : "--",
      subtitle: "MemTotal vs MemAvailable",
      badge: connected ? "LIVE · NODE" : "UNAVAILABLE",
      status:
        connected && hostMetrics && hostMetrics.memoryUsagePercent !== null
          ? hostMetrics.memoryUsagePercent > 85
            ? ("warning" as const)
            : ("healthy" as const)
          : ("unknown" as const),
      icon: HardDrive,
      extra:
        connected && hostMetrics?.memoryTotalBytes && hostMetrics?.memoryUsedBytes
          ? `${(hostMetrics.memoryUsedBytes / (1024 * 1024 * 1024)).toFixed(1)}GB / ${(
              hostMetrics.memoryTotalBytes /
              (1024 * 1024 * 1024)
            ).toFixed(1)}GB`
          : "--",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        const isHealthy = c.status === "healthy";
        const isWarning = c.status === "warning";
        const isInfo = c.status === "info";

        return (
          <GlassCard
            key={i}
            hoverEffect
            className="flex flex-col justify-between p-4 transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-content-secondary line-clamp-1">
                {c.title}
              </span>
              <div className="p-1.5 rounded-xl bg-surface-subtle text-content-secondary border border-border-subtle shrink-0">
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="my-2">
              <div className="text-2xl font-bold tracking-tight text-content-primary">
                {loading && !connected ? "--" : c.value}
              </div>
              <p className="text-[11px] text-content-muted mt-0.5 line-clamp-1">
                {c.subtitle}
              </p>
            </div>

            <div className="pt-2 border-t border-border-subtle flex flex-col gap-1 text-[10px]">
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    isHealthy
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                      : isWarning
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                      : isInfo
                      ? "bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30"
                      : "bg-surface-subtle text-content-muted border border-border"
                  }`}
                >
                  <span
                    className={`w-1 h-1 rounded-full ${
                      isHealthy
                        ? "bg-emerald-500"
                        : isWarning
                        ? "bg-amber-500"
                        : isInfo
                        ? "bg-blue-500"
                        : "bg-content-muted"
                    }`}
                  />
                  {c.badge}
                </span>
              </div>
              <span className="text-content-muted truncate">{c.extra}</span>
            </div>
          </GlassCard>
        );
      })}
    </div>
  );
}
