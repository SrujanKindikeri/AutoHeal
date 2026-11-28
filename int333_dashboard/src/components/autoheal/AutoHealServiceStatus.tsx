import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AutoHealHealth, AutoHealStatus } from "@/lib/autoheal/types";
import {
  HeartPulse,
  Database,
  Clock,
  Radio,
  CheckCircle2,
  AlertCircle,
  Shield,
  Layers,
  Activity,
  RefreshCw,
} from "lucide-react";

interface AutoHealServiceStatusProps {
  health: AutoHealHealth;
  status: AutoHealStatus | null;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function AutoHealServiceStatus({
  health,
  status,
  onRefresh,
  isRefreshing = false,
}: AutoHealServiceStatusProps) {
  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${mins}m`;
  };

  return (
    <GlassCard className="border border-border-subtle relative overflow-hidden">
      {/* Subtle Glow */}
      <div
        className={`absolute top-0 right-0 w-72 h-28 blur-3xl opacity-10 pointer-events-none ${
          health.connected ? "bg-status-healthy" : "bg-status-critical"
        }`}
      />

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-2xl border ${
              health.connected
                ? "bg-status-healthy/10 border-status-healthy/30 text-status-healthy"
                : "bg-status-critical/10 border-status-critical/30 text-status-critical"
            }`}
          >
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-content-primary">
                MovieFlow AutoHeal Engine Service
              </h3>
              <StatusBadge
                status={health.connected ? "healthy" : "critical"}
                label={health.connected ? `HEALTHY • v${health.version}` : "DISCONNECTED"}
                pulse={health.connected}
              />
            </div>
            <p className="text-xs text-content-muted mt-0.5">
              Service daemon:{" "}
              <code className="px-1.5 py-0.5 rounded bg-surface-subtle text-content-secondary font-mono">
                {health.endpoint}
              </code>{" "}
              · Fast HTTP/JSON probe · Uvicorn ASGI Server
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-surface-subtle hover:bg-surface-elevated text-content-secondary border border-border-subtle transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              Test API Probe
            </button>
          )}
        </div>
      </div>

      {/* Health Diagnostic Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-4">
        {/* Metric 1: Health Probe */}
        <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-border-subtle/70">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>API Health Check</span>
            {health.connected ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-status-healthy" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-status-critical" />
            )}
          </div>
          <div className="text-sm font-semibold text-content-primary">
            {health.connected ? `HTTP 200 OK (${health.latencyMs}ms)` : "Endpoint Unreachable"}
          </div>
          <p className="text-[11px] text-content-muted mt-1 font-mono">
            {health.connected ? `Status: ${health.status}` : health.error || "No response received"}
          </p>
        </div>

        {/* Metric 2: Persistent Incident Store */}
        <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-border-subtle/70">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>SQLite Incident Store</span>
            <Database className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="text-sm font-semibold text-content-primary">
            {health.databaseConnected ? "Connected & Schema Initialized" : "Store Disconnected"}
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            {status ? `${status.totalIncidents} total incidents tracked` : "Database schema verified"}
          </p>
        </div>

        {/* Metric 3: Daemon Uptime */}
        <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-border-subtle/70">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>Service Uptime</span>
            <Clock className="w-3.5 h-3.5 text-content-muted" />
          </div>
          <div className="text-sm font-semibold text-content-primary">
            {status ? formatUptime(status.uptimeSeconds) : "N/A"}
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            {status ? `${status.uptimeSeconds.toFixed(0)}s continuous runtime` : "Standby"}
          </p>
        </div>

        {/* Metric 4: Incident Breakdown */}
        <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-border-subtle/70">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>Incident Stream</span>
            <Activity className="w-3.5 h-3.5 text-status-info" />
          </div>
          <div className="text-sm font-semibold text-content-primary">
            {status ? `${status.firingIncidents} Firing / ${status.resolvedIncidents} Resolved` : "N/A"}
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            Webhook ingest from Alertmanager
          </p>
        </div>
      </div>
    </GlassCard>
  );
}
