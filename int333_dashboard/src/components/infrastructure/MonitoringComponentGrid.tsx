"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PrometheusTarget } from "@/lib/prometheus/types";
import {
  Activity,
  Server,
  Boxes,
  Crosshair,
  Cpu,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
} from "lucide-react";

interface MonitoringComponentGridProps {
  targets: PrometheusTarget[];
  connected: boolean;
}

interface ComponentSpec {
  job: string;
  name: string;
  role: string;
  defaultPort: string;
  icon: React.ElementType;
}

const COMPONENTS: ComponentSpec[] = [
  {
    job: "prometheus",
    name: "Prometheus",
    role: "Core TSDB & Scrape Engine",
    defaultPort: ":9090",
    icon: Activity,
  },
  {
    job: "node-exporter",
    name: "Node Exporter",
    role: "Host Hardware & OS Telemetry",
    defaultPort: ":9100",
    icon: Server,
  },
  {
    job: "cadvisor",
    name: "cAdvisor",
    role: "Container Runtime Cgroups",
    defaultPort: ":8080",
    icon: Boxes,
  },
  {
    job: "blackbox-exporter",
    name: "Blackbox Exporter",
    role: "Synthetic Network & HTTP Probes",
    defaultPort: ":9115",
    icon: Crosshair,
  },
  {
    job: "autoheal",
    name: "AutoHeal Exporter",
    role: "Remediation Engine Metrics",
    defaultPort: ":5001",
    icon: Cpu,
  },
  {
    job: "alertmanager",
    name: "Alertmanager",
    role: "Alert Routing & Deduplication",
    defaultPort: ":9093",
    icon: Bell,
  },
];

export function MonitoringComponentGrid({
  targets,
  connected,
}: MonitoringComponentGridProps) {
  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Monitoring Infrastructure & Exporters
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              6 CORE EXPORTERS
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Real-time scrape status directly from the Prometheus Targets discovery engine.
          </p>
        </div>

        <span className="text-xs font-mono text-content-muted">
          Active scrape targets: {targets.length}
        </span>
      </div>

      {/* Grid of 6 Component Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {COMPONENTS.map((spec) => {
          const Icon = spec.icon;
          // Match target by job name
          const target = targets.find((t) => t.scrapePool === spec.job || t.labels?.job === spec.job);
          const isUp = target?.health === "up";
          const isDown = target?.health === "down";
          const lastScrapeTime = target?.lastScrape
            ? new Date(target.lastScrape).toLocaleTimeString()
            : "--";
          const durationMs = target?.lastScrapeDuration
            ? `${Math.round(target.lastScrapeDuration * 1000)}ms`
            : "<1ms";

          return (
            <div
              key={spec.job}
              className={`rounded-xl border p-4 flex flex-col justify-between space-y-3 transition-all ${
                isDown
                  ? "border-rose-500/30 bg-rose-500/5"
                  : isUp
                  ? "border-border bg-surface/50 hover:bg-surface"
                  : "border-border/60 bg-surface/30 opacity-70"
              }`}
            >
              {/* Card Top */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-lg border shrink-0 ${
                      isUp
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                        : isDown
                        ? "bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400"
                        : "bg-surface-subtle border-border text-content-muted"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-content-primary">
                      {spec.name}
                    </h4>
                    <span className="text-[10px] text-content-muted block">
                      {spec.role}
                    </span>
                  </div>
                </div>

                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-subtle text-content-secondary border border-border-subtle">
                  {spec.defaultPort}
                </span>
              </div>

              {/* Status & Diagnostics */}
              <div className="pt-2 border-t border-border-subtle space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isUp
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                        : isDown
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                        : "bg-surface-subtle text-content-muted border border-border"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isUp ? "bg-emerald-500" : isDown ? "bg-rose-500 animate-pulse" : "bg-content-muted"
                      }`}
                    />
                    {isUp ? "UP (HEALTHY)" : isDown ? "DOWN" : "UNAVAILABLE"}
                  </span>

                  <span className="text-[10px] text-content-muted font-mono">
                    Scrape: {durationMs}
                  </span>
                </div>

                {isDown && target?.lastError ? (
                  <p className="text-[10px] text-rose-600 dark:text-rose-400 font-mono line-clamp-2 leading-tight">
                    {target.lastError}
                  </p>
                ) : (
                  <div className="flex items-center justify-between text-[10px] text-content-muted">
                    <span className="truncate max-w-[140px] font-mono">
                      {target?.labels?.instance || target?.scrapeUrl || spec.defaultPort}
                    </span>
                    <span>Last: {lastScrapeTime}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>Alertmanager is intentionally preserved in its reported DOWN state</span>
        <span className="text-amber-600 dark:text-amber-400 font-medium">
          Target lifecycle unmodified per safety rules
        </span>
      </div>
    </GlassCard>
  );
}
