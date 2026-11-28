import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  ShieldCheck,
  Radio,
  FileCode,
  Lock,
  Cpu,
  Server,
  AlertCircle,
  HelpCircle,
} from "lucide-react";

export function AlertDiagnosticsPanel() {
  return (
    <GlassCard>
      <SectionHeader
        title="Observability & Alerting Architecture Diagnostics"
        subtitle="End-to-end telemetry pipeline verification and safety guardrails"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {/* Diagnostic 1: Rule Engine Evaluation */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-primary" />
              Prometheus Engine
            </span>
            <StatusBadge status="healthy" label="EVALUATING" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            Prometheus runs on <code className="font-mono text-content-primary">localhost:9090</code>{" "}
            with a 15-second evaluation loop. PromQL telemetry streams from Node Exporter, cAdvisor,
            and Blackbox HTTP probes.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Evaluation Loop: 15s</span>
            <span>Target Scrapes: 4 active</span>
          </div>
        </div>

        {/* Diagnostic 2: Downstream Alertmanager Dispatch */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-status-critical" />
              Alertmanager Gateway
            </span>
            <StatusBadge status="critical" label="OFFLINE" pulse />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            Alertmanager at <code className="font-mono text-content-primary">localhost:9093</code> is
            currently stopped. Webhook dispatch to AutoHeal orchestrators or notification channels is
            quiesced.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Dispatch Port: 9093</span>
            <span>Webhooks: Suspended</span>
          </div>
        </div>

        {/* Diagnostic 3: Safety Guardrails */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-status-healthy" />
              Observability Isolation
            </span>
            <StatusBadge status="healthy" label="READ-ONLY" />
          </div>
          <p className="text-xs text-content-secondary leading-relaxed">
            The INT333 dashboard uses strictly non-mutative GET queries. No alerts can be silenced,
            acknowledged, or resolved from this dashboard, preventing accidental production state
            changes.
          </p>
          <div className="pt-2 border-t border-border-subtle/50 text-[11px] text-content-muted flex justify-between font-mono">
            <span>Method: GET only</span>
            <span>Container Ops: 0</span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
