"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { AUTOHEAL_FLOW_STAGES } from "@/lib/overview-data";
import {
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Lock,
  Timer,
  Terminal,
  Activity,
  CheckCircle2,
} from "lucide-react";

export function OverviewAutoHealFlow() {
  const safetyMetrics = [
    { label: "Execution Mode", value: "DRY-RUN", status: "info", badge: "Safety Lock" },
    { label: "Automatic Recovery", value: "DISABLED", status: "warning", badge: "Manual Only" },
    { label: "Circuit Breaker", value: "CLOSED (DEMO)", status: "healthy", badge: "Healthy" },
    { label: "Cooldown Interval", value: "300s (CONFIGURED)", status: "info", badge: "Enforced" },
    { label: "Recovery Attempts", value: "0 REAL EXECUTIONS", status: "healthy", badge: "Zero Drift" },
  ];

  return (
    <GlassCard className="p-5 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              AutoHeal Engine Status & Safety Controls
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25">
              DRY-RUN SUPERVISOR
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Deterministic remediation supervisor with multi-layer safety execution guards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-apple-pill bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
            <Lock className="w-3 h-3" />
            Remediation Guard: ACTIVE
          </span>
        </div>
      </div>

      {/* Safety Control Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {safetyMetrics.map((item, idx) => (
          <div
            key={idx}
            className="p-3 rounded-xl border border-border bg-surface/40 flex flex-col justify-between space-y-2"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              {item.label}
            </span>
            <div className="font-mono text-sm font-bold text-content-primary">
              {item.value}
            </div>
            <div className="pt-1.5 border-t border-border-subtle flex items-center justify-between text-[10px]">
              <span className="text-content-muted font-medium">{item.badge}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            </div>
          </div>
        ))}
      </div>

      {/* 5-Step Visual Pipeline Flow */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
            Deterministic Pipeline Architecture (Visual Simulation Only)
          </span>
          <span className="text-[10px] text-content-muted font-mono">
            Pipeline Step 1 through 5
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 relative">
          {AUTOHEAL_FLOW_STAGES.map((stg, index) => (
            <div
              key={stg.step}
              className="relative flex flex-col justify-between p-3.5 rounded-xl border border-border bg-surface-subtle/50 transition-all hover:bg-surface hover:shadow-apple-subtle"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                    {stg.step}
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    STAGE {stg.step}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-content-primary">
                  {stg.name}
                </h4>
                <p className="text-[10px] text-content-muted mt-1 leading-tight">
                  {stg.desc}
                </p>
              </div>

              {index < AUTOHEAL_FLOW_STAGES.length - 1 && (
                <div className="hidden md:flex absolute -right-2 top-1/2 -translate-y-1/2 z-10 w-4 h-4 rounded-full bg-surface border border-border items-center justify-center text-content-muted shadow-sm">
                  <ArrowRight className="w-2.5 h-2.5" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span className="flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
          Ansible execution daemon is sandboxed · Live playbook triggering is disabled in demo mode
        </span>
        <span className="text-amber-600 dark:text-amber-400 font-medium">
          AutoHeal daemon telemetry integration in Phase 7
        </span>
      </div>
    </GlassCard>
  );
}
