"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { DetailedHostMetrics, TargetSummary } from "@/lib/prometheus/types";
import {
  Server,
  Cpu,
  HardDrive,
  Layers,
  Database,
  Crosshair,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

interface InfrastructureKpiSummaryProps {
  metrics: DetailedHostMetrics | null;
  targetSummary: TargetSummary | null;
  connected: boolean;
  loading: boolean;
}

export function InfrastructureKpiSummary({
  metrics,
  targetSummary,
  connected,
  loading,
}: InfrastructureKpiSummaryProps) {
  // Format uptime
  const formatUptime = (seconds: number | null): string => {
    if (!seconds) return "Unavailable";
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${mins}m`;
  };

  // Memory formatted in GB
  const formatGb = (bytes: number | null): string => {
    if (!bytes) return "Unavailable";
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const isHostOnline = connected && metrics?.nodeExporterStatus === "up";

  const cards = [
    {
      title: "Host Node Status",
      value: !connected
        ? "Disconnected"
        : loading && !metrics
        ? "--"
        : isHostOnline
        ? "ONLINE"
        : "UNREACHABLE",
      subtitle: metrics?.hostUptimeSeconds
        ? `Uptime: ${formatUptime(metrics.hostUptimeSeconds)}`
        : "Host status via Node Exporter",
      badge: connected ? "LIVE · NODE EXPORTER" : "DISCONNECTED",
      status: isHostOnline ? ("healthy" as const) : ("critical" as const),
      icon: Server,
      extra: metrics?.cpuCoreCount
        ? `${metrics.cpuCoreCount} Hardware Cores Detected`
        : "Hardware telemetry pending",
    },
    {
      title: "Host CPU Utilization",
      value:
        connected && metrics?.cpuUsagePercent !== null && metrics?.cpuUsagePercent !== undefined
          ? `${metrics.cpuUsagePercent}%`
          : "Unavailable",
      subtitle:
        metrics?.cpuIdlePercent !== null && metrics?.cpuIdlePercent !== undefined
          ? `Idle: ${metrics.cpuIdlePercent.toFixed(1)}%`
          : "1-minute rate calculation",
      badge: connected ? "LIVE · NODE EXPORTER" : "UNAVAILABLE",
      status:
        connected && metrics?.cpuUsagePercent !== null && metrics?.cpuUsagePercent !== undefined
          ? metrics.cpuUsagePercent > 80
            ? ("warning" as const)
            : ("healthy" as const)
          : ("unknown" as const),
      icon: Cpu,
      extra:
        metrics?.cpuCoreCount !== null && metrics?.cpuCoreCount !== undefined
          ? `Across ${metrics.cpuCoreCount} CPU cores`
          : "Node Exporter active",
    },
    {
      title: "Host Memory Utilization",
      value:
        connected && metrics?.memoryUsagePercent !== null && metrics?.memoryUsagePercent !== undefined
          ? `${metrics.memoryUsagePercent}%`
          : "Unavailable",
      subtitle:
        metrics?.memoryUsedBytes && metrics?.memoryTotalBytes
          ? `${formatGb(metrics.memoryUsedBytes)} / ${formatGb(metrics.memoryTotalBytes)}`
          : "MemTotal vs MemAvailable",
      badge: connected ? "LIVE · NODE EXPORTER" : "UNAVAILABLE",
      status:
        connected && metrics?.memoryUsagePercent !== null && metrics?.memoryUsagePercent !== undefined
          ? metrics.memoryUsagePercent > 85
            ? ("warning" as const)
            : ("healthy" as const)
          : ("unknown" as const),
      icon: HardDrive,
      extra:
        metrics?.memoryAvailableBytes
          ? `${formatGb(metrics.memoryAvailableBytes)} available`
          : "Memory metric stream",
    },
    {
      title: "Container CPU Utilization",
      value:
        connected && metrics?.containerCpuPercent !== null && metrics?.containerCpuPercent !== undefined
          ? `${metrics.containerCpuPercent}%`
          : "Unavailable",
      subtitle:
        metrics?.containerCpuCores !== null && metrics?.containerCpuCores !== undefined
          ? `${metrics.containerCpuCores.toFixed(2)} active core units`
          : "cAdvisor rate over 1m",
      badge: connected ? "LIVE · cAdvisor" : "UNAVAILABLE",
      status:
        connected && metrics?.containerCpuPercent !== null && metrics?.containerCpuPercent !== undefined
          ? ("healthy" as const)
          : ("unknown" as const),
      icon: Layers,
      extra: "Root cgroup / (aggregated)",
    },
    {
      title: "Container Memory Usage",
      value:
        connected && metrics?.containerMemoryWorkingSetBytes
          ? formatGb(metrics.containerMemoryWorkingSetBytes)
          : "Unavailable",
      subtitle:
        metrics?.containerMemoryPercent !== null && metrics?.containerMemoryPercent !== undefined
          ? `${metrics.containerMemoryPercent}% of ${formatGb(metrics.containerMemoryLimitBytes)} limit`
          : "Working set size",
      badge: connected ? "LIVE · cAdvisor" : "UNAVAILABLE",
      status:
        connected && metrics?.containerMemoryWorkingSetBytes
          ? ("healthy" as const)
          : ("unknown" as const),
      icon: Database,
      extra: "Working set (active memory)",
    },
    {
      title: "Monitoring Targets Health",
      value:
        connected && targetSummary
          ? `${targetSummary.up} / ${targetSummary.total} UP`
          : "Unavailable",
      subtitle:
        connected && targetSummary
          ? `${targetSummary.healthPercentage}% scrape availability`
          : "Prometheus exporter pool",
      badge: connected ? "LIVE · PROMETHEUS" : "UNAVAILABLE",
      status:
        connected && targetSummary
          ? targetSummary.down > 0
            ? ("warning" as const)
            : ("healthy" as const)
          : ("unknown" as const),
      icon: Crosshair,
      extra:
        connected && targetSummary && targetSummary.down > 0
          ? `${targetSummary.down} Target DOWN (Alertmanager)`
          : "Zero scrape drops",
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold tracking-wider uppercase text-content-muted">
          Live Infrastructure Telemetry Summary
        </span>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="font-mono text-content-muted">
            {metrics?.lastUpdated ? `Refreshed: ${metrics.lastUpdated}` : ""}
          </span>
          <span className="font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
            Node Exporter & cAdvisor
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map((c, i) => {
          const Icon = c.icon;
          const isHealthy = c.status === "healthy";
          const isWarning = c.status === "warning";
          const isCritical = c.status === "critical";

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
                  {c.value}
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
                        : isCritical
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                        : "bg-surface-subtle text-content-muted border border-border"
                    }`}
                  >
                    <span
                      className={`w-1 h-1 rounded-full ${
                        isHealthy
                          ? "bg-emerald-500"
                          : isWarning
                          ? "bg-amber-500"
                          : isCritical
                          ? "bg-rose-500"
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
    </div>
  );
}
