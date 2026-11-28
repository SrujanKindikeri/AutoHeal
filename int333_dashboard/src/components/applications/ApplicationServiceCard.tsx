"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { ApplicationHealthItem } from "@/lib/prometheus/types";
import {
  AppWindow,
  Server,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Radio,
  ExternalLink,
  Zap,
} from "lucide-react";

interface ApplicationServiceCardProps {
  app: ApplicationHealthItem | null;
  connected: boolean;
}

export function ApplicationServiceCard({
  app,
  connected,
}: ApplicationServiceCardProps) {
  if (!app) {
    return (
      <GlassCard className="p-5 md:p-6 space-y-4">
        <div className="p-8 text-center text-xs text-content-muted">
          Target not discovered
        </div>
      </GlassCard>
    );
  }

  const isUp = app.status === "up";
  const isDown = app.status === "down";
  const Icon = app.id === "frontend" ? AppWindow : Server;

  // Latency gauge percentage (0ms to 200ms normal window)
  const latencyCap = app.id === "frontend" ? 100 : 250;
  const gaugePercent = app.durationMs !== null ? Math.min(100, Math.max(0, (app.durationMs / latencyCap) * 100)) : 0;

  return (
    <GlassCard className="p-5 md:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between pb-3 border-b border-border-subtle">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              isUp
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                : isDown
                ? "bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400"
                : "bg-surface-subtle border-border text-content-muted"
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold tracking-tight text-content-primary">
                {app.name}
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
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
                {isUp ? "UP · PROBE SUCCESS" : isDown ? "DOWN · PROBE FAILED" : "UNKNOWN"}
              </span>
            </div>
            <span className="font-mono text-xs text-content-muted block mt-0.5 truncate max-w-sm">
              {app.targetUrl}
            </span>
          </div>
        </div>

        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-subtle border border-border-subtle text-content-secondary">
          {app.id === "frontend" ? "UI Container :3000" : "WSGI API :8000"}
        </span>
      </div>

      {/* Latency and Status Code Hero Row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
            HTTP Status Response
          </span>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-xl font-bold ${
                app.httpStatusCode === 200
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {app.httpStatusCode ? `${app.httpStatusCode} OK` : "Unavailable"}
            </span>
          </div>
          <span className="text-[10px] text-content-muted block">
            HTTP_2xx module assertion
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
            Synthetic Probe Latency
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xl font-bold text-content-primary">
              {app.durationMs !== null ? `${app.durationMs} ms` : "Unavailable"}
            </span>
          </div>
          <span className="text-[10px] text-content-muted block">
            Total round-trip time
          </span>
        </div>
      </div>

      {/* Latency Gauge Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-content-secondary font-medium">Response Latency Gauge</span>
          <span className="font-mono text-content-muted text-[11px]">
            {app.durationMs}ms (optimal &lt; {latencyCap}ms)
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden border border-border-subtle">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              app.durationMs && app.durationMs > latencyCap
                ? "bg-amber-500"
                : "bg-gradient-to-r from-emerald-500 to-teal-500"
            }`}
            style={{ width: `${gaugePercent}%` }}
          />
        </div>
      </div>

      {/* Phase Timing Breakdown */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-content-secondary uppercase tracking-wider">
          Probe Phase Timing Breakdown (ms)
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-surface/60 border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] text-content-muted font-bold uppercase">DNS Resolve</span>
            <span className="font-mono font-bold text-content-primary mt-1">
              {app.dnsLookupMs !== null ? `${app.dnsLookupMs} ms` : "--"}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-surface/60 border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] text-content-muted font-bold uppercase">TCP Connect</span>
            <span className="font-mono font-bold text-content-primary mt-1">
              {app.connectMs !== null ? `${app.connectMs} ms` : "--"}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-surface/60 border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] text-content-muted font-bold uppercase">Processing</span>
            <span className="font-mono font-bold text-primary mt-1">
              {app.processingMs !== null ? `${app.processingMs} ms` : "--"}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-surface/60 border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] text-content-muted font-bold uppercase">Transfer</span>
            <span className="font-mono font-bold text-content-primary mt-1">
              {app.transferMs !== null ? `${app.transferMs} ms` : "--"}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>Last probe: {app.lastProbeTime}</span>
        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
          Source: Blackbox Exporter :9115
        </span>
      </div>
    </GlassCard>
  );
}
