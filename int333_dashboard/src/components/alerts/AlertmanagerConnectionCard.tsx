import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AlertmanagerStatus } from "@/lib/alerts/types";
import { Radio, ShieldAlert, CheckCircle2, RefreshCw, Info, ExternalLink } from "lucide-react";

interface AlertmanagerConnectionCardProps {
  status: AlertmanagerStatus;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function AlertmanagerConnectionCard({
  status,
  onRefresh,
  isRefreshing = false,
}: AlertmanagerConnectionCardProps) {
  return (
    <GlassCard className="border border-border-subtle relative overflow-hidden">
      {/* Background Accent Gradient */}
      <div
        className={`absolute top-0 right-0 w-80 h-32 blur-3xl opacity-10 pointer-events-none ${
          status.connected ? "bg-status-healthy" : "bg-status-critical"
        }`}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-2xl border ${
              status.connected
                ? "bg-status-healthy/10 border-status-healthy/30 text-status-healthy"
                : "bg-status-critical/10 border-status-critical/30 text-status-critical"
            }`}
          >
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-content-primary">
                Alertmanager Gateway Status
              </h3>
              <StatusBadge
                status={status.connected ? "healthy" : "critical"}
                label={status.connected ? "ONLINE" : "DISCONNECTED"}
                pulse={!status.connected}
              />
            </div>
            <p className="text-xs text-content-muted mt-0.5">
              Target endpoint:{" "}
              <code className="px-1.5 py-0.5 rounded bg-surface-subtle text-content-secondary font-mono">
                {status.endpoint}
              </code>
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
              Check Status
            </button>
          )}
        </div>
      </div>

      {/* Status Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
        {/* Metric 1: Connection Health */}
        <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-border-subtle/70">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>HTTP Probe Status</span>
            {status.connected ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-status-healthy" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-status-critical" />
            )}
          </div>
          <div className="text-sm font-semibold text-content-primary">
            {status.connected ? `200 OK (${status.latencyMs}ms)` : "Connection Refused / Timed Out"}
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            {status.connected
              ? "Receiving alert payload groups"
              : status.error || "No response received on port 9093"}
          </p>
        </div>

        {/* Metric 2: Alertmanager Route Ingestion */}
        <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-border-subtle/70">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>Routing Pipeline</span>
            <span className="text-[11px] font-mono text-content-muted">/api/v2/alerts</span>
          </div>
          <div className="text-sm font-semibold text-content-primary">
            {status.connected ? "Webhook Routing Active" : "Dispatch Pipeline Suspended"}
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            {status.connected
              ? `${status.alerts.length} active alerts registered in Alertmanager`
              : "No outbound webhooks or paging triggers dispatched"}
          </p>
        </div>

        {/* Metric 3: Architectural Impact */}
        <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-border-subtle/70">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>Observability Scope</span>
            <Info className="w-3.5 h-3.5 text-status-info" />
          </div>
          <div className="text-sm font-semibold text-content-primary">
            Prometheus Engine Isolated
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            Prometheus continues internal rule evaluation independently on port 9090
          </p>
        </div>
      </div>

      {/* Safety Notice Banner */}
      {!status.connected && (
        <div className="mt-4 p-3 rounded-xl bg-status-critical/10 border border-status-critical/20 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-status-critical shrink-0 mt-0.5" />
          <div className="text-xs text-content-secondary leading-relaxed">
            <strong className="text-status-critical font-medium">Read-Only Safety Boundary: </strong>
            The Alertmanager container is detected as stopped/unreachable. In accordance with strict
            observability guardrails, the INT333 dashboard reports this verified diagnostic without
            attempting container restarts, container modification, or simulated payloads.
          </div>
        </div>
      )}
    </GlassCard>
  );
}
