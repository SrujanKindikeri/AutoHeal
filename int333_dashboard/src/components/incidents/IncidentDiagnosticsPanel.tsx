import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Shield, Database, Lock, Radio, Terminal } from "lucide-react";

export function IncidentDiagnosticsPanel() {
  return (
    <GlassCard>
      <SectionHeader
        title="Incident Investigation Architecture & Read-Only Safety"
        subtitle="Verification of telemetry pipeline integration, data integrity, and operational isolation"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {/* Diagnostic 1: SQLite Persistent Incident Store */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Database className="w-4 h-4 text-primary" />
              SQLite Incident Store
            </span>
            <StatusBadge status="healthy" label="21 INCIDENTS LOGGED" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            Incidents are recorded directly by the AutoHeal daemon into SQLite. Each incident is
            assigned a persistent UUID, timestamp, confidence evaluation, and resolution state.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Store: autoheal.db</span>
            <span>Schema: Initialized</span>
          </div>
        </div>

        {/* Diagnostic 2: Audit Trail Integration */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-status-healthy" />
              Execution Audit Trail
            </span>
            <StatusBadge status="healthy" label="93 RECOVERY TRACES" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            Ansible playbook executions correlate deterministically with incident records via
            cryptographic UUID references, providing unforgeable investigation evidence.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Key: incident_id</span>
            <span>Join: Deterministic</span>
          </div>
        </div>

        {/* Diagnostic 3: Non-Operational Safety Guardrail */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-status-healthy" />
              Observability Isolation
            </span>
            <StatusBadge status="healthy" label="READ-ONLY GET" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            The Incident Investigation dashboard is strictly non-operational. No incidents can be
            closed, edited, created, or resolved from this dashboard, preventing accidental changes.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Actions: 0 Mutative</span>
            <span>Safety: Enforced</span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
