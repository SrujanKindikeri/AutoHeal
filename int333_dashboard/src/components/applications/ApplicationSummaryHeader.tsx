"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { ApplicationSummaryData } from "@/lib/prometheus/types";
import {
  AppWindow,
  Server,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Radio,
  RefreshCw,
  Sparkles,
} from "lucide-react";

interface ApplicationSummaryHeaderProps {
  summary: ApplicationSummaryData | null;
  connected: boolean;
  loading: boolean;
  pollingActive: boolean;
  onTogglePolling: () => void;
  onManualRefresh: () => void;
  refreshing: boolean;
}

export function ApplicationSummaryHeader({
  summary,
  connected,
  loading,
  pollingActive,
  onTogglePolling,
  onManualRefresh,
  refreshing,
}: ApplicationSummaryHeaderProps) {
  const isHealthy = summary?.allHealthy ?? false;
  const frontend = summary?.frontend;
  const backend = summary?.backend;

  const cards = [
    {
      title: "App Stack Status",
      value: !connected
        ? "Disconnected"
        : loading && !summary
        ? "--"
        : isHealthy
        ? "ALL PROBES UP"
        : "ATTENTION",
      subtitle: isHealthy ? "HTTP 200 OK verified" : "Probes reporting failure",
      badge: connected ? "LIVE · BLACKBOX" : "DISCONNECTED",
      status: isHealthy ? ("healthy" as const) : ("warning" as const),
      icon: CheckCircle2,
      extra: "Frontend & Backend HTTP probes",
    },
    {
      title: "Frontend Latency",
      value:
        connected && frontend?.durationMs !== null && frontend?.durationMs !== undefined
          ? `${frontend.durationMs} ms`
          : "Unavailable",
      subtitle: frontend?.httpStatusCode ? `HTTP ${frontend.httpStatusCode} OK` : "Endpoint: :3000/api/health",
      badge: connected ? "LIVE · BLACKBOX" : "UNAVAILABLE",
      status:
        connected && frontend?.durationMs !== null && frontend?.durationMs !== undefined
          ? frontend.durationMs > 500
            ? ("warning" as const)
            : ("healthy" as const)
          : ("unknown" as const),
      icon: AppWindow,
      extra: frontend?.processingMs !== null && frontend?.processingMs !== undefined ? `Server render: ${frontend.processingMs}ms` : "--",
    },
    {
      title: "Backend Core Latency",
      value:
        connected && backend?.durationMs !== null && backend?.durationMs !== undefined
          ? `${backend.durationMs} ms`
          : "Unavailable",
      subtitle: backend?.httpStatusCode ? `HTTP ${backend.httpStatusCode} OK` : "Endpoint: :8000/api/core/health/",
      badge: connected ? "LIVE · BLACKBOX" : "UNAVAILABLE",
      status:
        connected && backend?.durationMs !== null && backend?.durationMs !== undefined
          ? backend.durationMs > 1000
            ? ("warning" as const)
            : ("healthy" as const)
          : ("unknown" as const),
      icon: Server,
      extra: backend?.processingMs !== null && backend?.processingMs !== undefined ? `Django WSGI: ${backend.processingMs}ms` : "--",
    },
    {
      title: "Blackbox Prober",
      value: connected && summary?.blackboxExporterUp ? "ACTIVE (:9115)" : "OFFLINE",
      subtitle: "Synthetic HTTP_2xx module",
      badge: connected ? "LIVE · PROMETHEUS" : "DISCONNECTED",
      status: connected && summary?.blackboxExporterUp ? ("healthy" as const) : ("critical" as const),
      icon: Radio,
      extra: "15s scrape & probe interval",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-apple-card border border-border bg-surface/60 backdrop-blur-md shadow-apple-subtle">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              isHealthy
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"
            }`}
          >
            {isHealthy ? (
              <CheckCircle2 className="w-5 h-5 animate-pulse" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-content-primary">
                MovieFlow Application Synthetic Observability
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                LIVE · PROMETHEUS BLACKBOX
              </span>
            </div>
            <p className="text-xs text-content-secondary mt-0.5">
              Synthetic Blackbox probes actively test HTTP status code, TLS, DNS resolve, and network latency every 15 seconds.
            </p>
          </div>
        </div>

        {/* Polling & Refresh Actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
          <span className="text-content-muted font-mono hidden md:inline">
            {summary?.lastUpdated ? `Updated: ${summary.lastUpdated}` : ""}
          </span>

          <button
            type="button"
            onClick={onTogglePolling}
            className={`px-3 py-1.5 rounded-apple-pill font-semibold border transition-all ${
              pollingActive
                ? "bg-primary-subtle text-primary border-primary/30"
                : "bg-surface-subtle text-content-muted border-border"
            }`}
          >
            {pollingActive ? "Auto-Polling: 15s" : "Polling: Paused"}
          </button>

          <button
            type="button"
            onClick={onManualRefresh}
            disabled={refreshing}
            className="p-1.5 rounded-apple-pill bg-surface-subtle border border-border text-content-secondary hover:text-content-primary transition-colors disabled:opacity-50"
            title="Manual refresh"
            aria-label="Refresh application telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
