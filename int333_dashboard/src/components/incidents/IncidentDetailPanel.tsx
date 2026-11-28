"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CorrelatedIncident, IncidentItem } from "@/lib/incidents/types";
import { IncidentTimeline } from "./IncidentTimeline";
import {
  FileText,
  Fingerprint,
  Activity,
  Terminal,
  Clock,
  ShieldCheck,
  AlertCircle,
  X,
  Server,
  Database,
  ExternalLink,
} from "lucide-react";

interface IncidentDetailPanelProps {
  correlatedIncident: CorrelatedIncident | null;
  onClose?: () => void;
}

export function IncidentDetailPanel({
  correlatedIncident,
  onClose,
}: IncidentDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "timeline" | "recovery">("overview");

  if (!correlatedIncident) {
    return (
      <GlassCard className="h-full flex items-center justify-center p-8 text-center text-xs text-content-muted">
        Select an incident from the registry feed to inspect its full diagnostic dossier, decision traces, and recovery timeline.
      </GlassCard>
    );
  }

  const { incident, associatedRecoveries, timeline, durationMinutes } = correlatedIncident;
  const isFiring = incident.status.toLowerCase() === "firing";

  return (
    <GlassCard className="relative overflow-hidden border border-border-subtle">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-border-subtle">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-surface-subtle text-content-secondary border border-border-subtle">
              {incident.service.toUpperCase()}
            </span>
            <StatusBadge
              status={isFiring ? "critical" : "healthy"}
              label={incident.status.toUpperCase()}
              pulse={isFiring}
            />
            <span className="text-[11px] font-mono text-status-healthy font-medium px-2 py-0.5 rounded bg-status-healthy/10 border border-status-healthy/30 flex items-center gap-1">
              <Fingerprint className="w-3 h-3" />
              Verified UUID Match
            </span>
          </div>

          <h3 className="text-base font-bold text-content-primary">
            {incident.alert_name} — {incident.service}
          </h3>

          <p className="text-xs text-content-muted font-mono mt-0.5">
            UUID: {incident.incident_id}
          </p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-surface-subtle hover:bg-surface-elevated text-content-muted hover:text-content-primary transition-all self-end sm:self-auto"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 my-4 p-1 rounded-xl bg-surface-subtle border border-border-subtle text-xs">
        <button
          onClick={() => setActiveTab("overview")}
          className={`flex-1 py-1.5 rounded-lg font-medium transition-all ${
            activeTab === "overview"
              ? "bg-surface-elevated text-content-primary shadow-sm"
              : "text-content-muted hover:text-content-secondary"
          }`}
        >
          Investigation Dossier
        </button>
        <button
          onClick={() => setActiveTab("timeline")}
          className={`flex-1 py-1.5 rounded-lg font-medium transition-all ${
            activeTab === "timeline"
              ? "bg-surface-elevated text-content-primary shadow-sm"
              : "text-content-muted hover:text-content-secondary"
          }`}
        >
          Timeline ({timeline.length})
        </button>
        <button
          onClick={() => setActiveTab("recovery")}
          className={`flex-1 py-1.5 rounded-lg font-medium transition-all ${
            activeTab === "recovery"
              ? "bg-surface-elevated text-content-primary shadow-sm"
              : "text-content-muted hover:text-content-secondary"
          }`}
        >
          Recovery Traces ({associatedRecoveries.length})
        </button>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === "overview" && (
        <div className="space-y-4 text-xs">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle">
              <span className="text-[10px] text-content-muted block mb-0.5">Received At</span>
              <span className="font-mono text-content-primary font-medium">
                {new Date(incident.received_time).toLocaleTimeString()}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle">
              <span className="text-[10px] text-content-muted block mb-0.5">Resolved At</span>
              <span className="font-mono text-content-primary font-medium">
                {incident.resolution_time
                  ? new Date(incident.resolution_time).toLocaleTimeString()
                  : "Still Active"}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle">
              <span className="text-[10px] text-content-muted block mb-0.5">Verified Duration</span>
              <span className="font-mono text-content-primary font-medium">
                {durationMinutes !== null ? `${durationMinutes}m` : "Active / Unverified"}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle">
              <span className="text-[10px] text-content-muted block mb-0.5">Engine Confidence</span>
              <span className="font-mono text-primary font-bold">
                {(incident.confidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Decision Engine Evaluation */}
          <div className="p-3.5 rounded-xl bg-surface-subtle/70 border border-border-subtle space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-content-primary flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-primary" />
                AutoHeal Decision Engine Assessment
              </span>
              <span className="font-mono text-[11px] text-content-muted">
                Action: {incident.recommended_action}
              </span>
            </div>
            <p className="text-content-secondary leading-relaxed">
              {incident.reason}
            </p>
            <div className="pt-2 border-t border-border-subtle/50 flex flex-wrap gap-2 text-[11px] text-content-muted font-mono">
              <span>Execution Mode: {incident.execution_mode}</span>
              <span>•</span>
              <span>Circuit Breaker: {incident.circuit_breaker_state}</span>
              <span>•</span>
              <span>Cooldown State: {incident.cooldown_state}</span>
            </div>
          </div>

          {/* Recovery Outcome */}
          <div className="p-3.5 rounded-xl bg-surface-subtle/70 border border-border-subtle space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-content-primary flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-primary" />
                Remediation Outcome
              </span>
              <StatusBadge
                status={
                  incident.recovery_status === "SIMULATED"
                    ? "healthy"
                    : incident.recovery_status.startsWith("SKIPPED_")
                    ? "warning"
                    : "critical"
                }
                label={incident.recovery_status}
              />
            </div>
            <p className="text-content-secondary">
              {incident.failure_reason ||
                `Recovery action '${incident.recovery_action}' was evaluated under ${incident.execution_mode} safeguard.`}
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: Chronological Timeline */}
      {activeTab === "timeline" && <IncidentTimeline events={timeline} />}

      {/* Tab 3: Associated Recovery Traces */}
      {activeTab === "recovery" && (
        <div className="space-y-3">
          {associatedRecoveries.length === 0 ? (
            <div className="py-8 text-center text-xs text-content-muted">
              No standalone recovery executions found in audit logs for incident UUID{" "}
              <code className="font-mono">{incident.incident_id}</code>.
            </div>
          ) : (
            associatedRecoveries.map((rec) => (
              <div
                key={rec.id}
                className="p-3.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold font-mono text-content-primary">
                      Execution #{rec.id}
                    </span>
                    <span className="font-mono text-content-secondary">{rec.action}</span>
                  </div>
                  <StatusBadge
                    status={rec.status === "SIMULATED" ? "healthy" : "warning"}
                    label={rec.status}
                  />
                </div>

                <p className="text-content-secondary text-[11px] leading-relaxed">
                  {rec.details}
                </p>

                {rec.output_snippet && (
                  <pre className="p-2 rounded-lg bg-surface-elevated font-mono text-[10px] text-content-secondary overflow-x-auto">
                    {rec.output_snippet}
                  </pre>
                )}

                <div className="flex justify-between text-[10px] text-content-muted font-mono pt-1 border-t border-border-subtle/50">
                  <span>Exit Code: {rec.exit_code}</span>
                  <span>Duration: {rec.duration}s</span>
                  <span>Executed: {new Date(rec.start_time).toLocaleTimeString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </GlassCard>
  );
}
