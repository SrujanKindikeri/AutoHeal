import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  Link2,
  CheckCircle2,
  GitBranch,
  Layers,
  HelpCircle,
  FileCheck,
  Shield,
  Fingerprint,
} from "lucide-react";

export function IncidentCorrelationPanel() {
  return (
    <GlassCard>
      <SectionHeader
        title="Incident Correlation & Evidence Association Methodology"
        subtitle="Transparent taxonomy distinguishing verified cryptographic UUID links from heuristic service correlations"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {/* Tier 1: Verified Association */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Fingerprint className="w-4 h-4 text-status-healthy" />
              Verified Association
            </span>
            <StatusBadge status="healthy" label="EXACT UUID MATCH" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            Directly linked via identical <code className="font-mono text-content-primary">incident_id</code>{" "}
            UUID shared between the AutoHeal persistent SQLite incident store and Ansible execution
            audit logs.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted space-y-1 font-mono">
            <div>Key: incident.incident_id === recovery.incident_id</div>
            <div>Confidence: 100% Deterministic</div>
          </div>
        </div>

        {/* Tier 2: Heuristic Correlation */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <GitBranch className="w-4 h-4 text-primary" />
              Correlated Incident Group
            </span>
            <StatusBadge status="info" label="SERVICE & PROBE MATCH" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            Associated by matching target service identifier (<code className="font-mono text-content-primary">backend</code>,{" "}
            <code className="font-mono text-content-primary">frontend</code>) and Prometheus Alertmanager alert fingerprint within a contiguous temporal evaluation window.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted space-y-1 font-mono">
            <div>Key: alert_name + target_service</div>
            <div>Confidence: Heuristic Contextual</div>
          </div>
        </div>

        {/* Tier 3: Unlinked Telemetry */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-status-warning" />
              Unlinked Event
            </span>
            <StatusBadge status="warning" label="INDEPENDENT TELEMETRY" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            Standalone Blackbox health probes or synthetic test executions without an active
            inbound Alertmanager incident record. Evaluated independently without false data joins.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted space-y-1 font-mono">
            <div>Key: Isolated telemetry source</div>
            <div>Integrity: Zero manufactured joins</div>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
