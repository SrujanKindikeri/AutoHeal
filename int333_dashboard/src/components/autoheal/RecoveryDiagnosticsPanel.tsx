import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Shield, Lock, Terminal, Radio, HelpCircle } from "lucide-react";

export function RecoveryDiagnosticsPanel() {
  return (
    <GlassCard>
      <SectionHeader
        title="AutoHeal Observability Safety Architecture"
        subtitle="Verification of read-only non-operational boundaries and automated recovery isolation"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {/* Diagnostic 1: Read-Only Proxy Guardrail */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-status-healthy" />
              Non-Operational Access
            </span>
            <StatusBadge status="healthy" label="READ-ONLY GET" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            The INT333 dashboard communicates with AutoHeal strictly through server-side GET proxies.
            No POST/PUT/DELETE requests, approval tokens, or recovery trigger invocations can be
            executed from this UI.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Method: Safe GET only</span>
            <span>Mutations: 0 permitted</span>
          </div>
        </div>

        {/* Diagnostic 2: Ansible Runner Check Mode */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-primary" />
              Ansible Simulation Mode
            </span>
            <StatusBadge status="info" label="DRY_RUN ENFORCED" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            AutoHeal operates in <code className="font-mono text-content-primary">DRY_RUN</code> mode
            by default. Remediation playbooks run with the{" "}
            <code className="font-mono text-primary">--check</code> simulation flag, validating
            syntax without modifying production containers.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Runner Flag: --check</span>
            <span>State Changes: None</span>
          </div>
        </div>

        {/* Diagnostic 3: Multi-Layer Loop Defense */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-status-warning" />
              Cascading Loop Defense
            </span>
            <StatusBadge status="healthy" label="3-TIER ACTIVE" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            The system implements three layers of anti-loop defense: 300-second per-service cooldowns,
            3-attempt incident limits, and circuit breakers that trip to OPEN after 3 consecutive
            failures.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Cooldown: 300s</span>
            <span>Breaker Reset: 600s</span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
