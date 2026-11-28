"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Activity, Radio, RefreshCw, Server, AlertCircle, CheckCircle2, Clock } from "lucide-react";

interface PrometheusConnectionCardProps {
  connected: boolean;
  endpoint: string;
  version?: string;
  latencyMs?: number;
  lastUpdated?: string;
  pollingActive: boolean;
  onTogglePolling: () => void;
  onManualRefresh: () => void;
  refreshing: boolean;
  error?: string;
}

export function PrometheusConnectionCard({
  connected,
  endpoint,
  version,
  latencyMs,
  lastUpdated,
  pollingActive,
  onTogglePolling,
  onManualRefresh,
  refreshing,
  error,
}: PrometheusConnectionCardProps) {
  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Connection Status Badge & Title */}
        <div className="flex items-start gap-3">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              connected
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                : "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400"
            }`}
          >
            {connected ? (
              <CheckCircle2 className="w-5 h-5 animate-pulse" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold tracking-tight text-content-primary">
                Prometheus Telemetry Bridge
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase border ${
                  connected
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    connected ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                {connected ? "LIVE · PROMETHEUS" : "PROMETHEUS DISCONNECTED"}
              </span>
            </div>

            <p className="text-xs text-content-secondary mt-1">
              Read-only server-side proxy route communicating with local TSDB daemon.
            </p>
          </div>
        </div>

        {/* Polling & Refresh Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onTogglePolling}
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
            onClick={onManualRefresh}
            disabled={refreshing}
            className="p-1.5 rounded-apple-pill bg-surface-subtle border border-border text-content-secondary hover:text-content-primary transition-colors disabled:opacity-50"
            title="Manual refresh"
            aria-label="Refresh telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
          </button>
        </div>
      </div>

      {/* Diagnostics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
        <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
            Service Endpoint
          </span>
          <span className="font-mono text-xs font-bold text-content-primary truncate mt-1">
            {endpoint}
          </span>
          <span className="text-[10px] text-content-muted mt-1">Direct loopback proxy</span>
        </div>

        <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
            Prometheus Release
          </span>
          <span className="font-mono text-xs font-bold text-content-primary mt-1">
            {connected && version ? `v${version}` : "--"}
          </span>
          <span className="text-[10px] text-content-muted mt-1">TSDB Engine</span>
        </div>

        <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
            Proxy Roundtrip
          </span>
          <span className="font-mono text-xs font-bold text-content-primary mt-1">
            {connected && latencyMs !== undefined ? `${latencyMs}ms` : "--"}
          </span>
          <span className="text-[10px] text-content-muted mt-1">HTTP GET ping</span>
        </div>

        <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
            Last Successful Query
          </span>
          <span className="font-mono text-xs font-bold text-content-primary mt-1">
            {lastUpdated || "--"}
          </span>
          <span className="text-[10px] text-content-muted mt-1">Client timestamp</span>
        </div>
      </div>

      {/* Error banner if disconnected */}
      {!connected && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold">Prometheus is currently unreachable.</strong>
            <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 mt-0.5">
              {error || "Verify that the Prometheus server is running on " + endpoint + "."}
            </p>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
