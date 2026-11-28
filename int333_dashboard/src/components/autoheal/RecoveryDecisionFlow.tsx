"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  Bell,
  Cpu,
  CheckCircle2,
  Lock,
  Zap,
  Clock,
  ShieldCheck,
  Activity,
  ArrowRight,
  ShieldAlert,
  ChevronRight,
  Info,
} from "lucide-react";

interface DecisionStep {
  step: number;
  title: string;
  sourceFile: string;
  description: string;
  outcome: string;
  safetyCheck: string;
  icon: React.ElementType;
  badge: { status: "healthy" | "warning" | "critical" | "info"; label: string };
}

const DECISION_PIPELINE: DecisionStep[] = [
  {
    step: 1,
    title: "Alert Webhook Ingestion",
    sourceFile: "autoheal/app/webhook.py",
    description: "Receives JSON webhook stream from Prometheus Alertmanager containing active alert alerts list.",
    outcome: "Parses alert payload, status (firing/resolved), and target metadata.",
    safetyCheck: "Rejects empty payloads; resolves existing incidents if status is resolved.",
    icon: Bell,
    badge: { status: "info", label: "PHASE 1" },
  },
  {
    step: 2,
    title: "Incident Classification",
    sourceFile: "autoheal/app/classifier.py",
    description: "Evaluates alert labels, job, and instance to classify category (availability, resource, infrastructure).",
    outcome: "Maps alert to designated service target ('backend', 'frontend', 'redis').",
    safetyCheck: "Identifies whether incident alert is a recognized production alert.",
    icon: Cpu,
    badge: { status: "info", label: "PHASE 2" },
  },
  {
    step: 3,
    title: "Remediation Recommendation",
    sourceFile: "autoheal/app/decision_engine.py",
    description: "Deterministic rule-based engine evaluates alert condition and recommends healing action.",
    outcome: "Generates recommended_action and calculates confidence score (0.0 to 1.0).",
    safetyCheck: "High confidence threshold enforced: Score must be ≥ 0.90 to be eligible for automated execution.",
    icon: Activity,
    badge: { status: "healthy", label: "CONFIDENCE ≥ 0.90" },
  },
  {
    step: 4,
    title: "Service & Action Allowlist",
    sourceFile: "autoheal/app/config.py",
    description: "Validates that target service and recommended action exist strictly within designated allowlists.",
    outcome: "Allows 'restart_backend', 'restart_frontend', 'restart_redis' on stateless containers.",
    safetyCheck: "Any unapproved action is forced to 'manual_investigation' with confidence 0.1.",
    icon: CheckCircle2,
    badge: { status: "healthy", label: "ALLOWLIST ENFORCED" },
  },
  {
    step: 5,
    title: "Stateful Storage Protection Gate",
    sourceFile: "autoheal/app/recovery_executor.py",
    description: "Interprets target service against FORBIDDEN_SERVICES denylist (PostgreSQL, Prometheus, etc.).",
    outcome: "Blocks restart attempts on stateful databases and monitoring telemetry daemons.",
    safetyCheck: "Triggers CRITICAL SECURITY VIOLATION: SKIPPED_FORBIDDEN_SERVICE if targeted.",
    icon: Lock,
    badge: { status: "critical", label: "DENYLIST GATE" },
  },
  {
    step: 6,
    title: "Circuit Breaker & Cooldown Checks",
    sourceFile: "autoheal/app/circuit_breaker.py",
    description: "Evaluates persistent consecutive failure count (max 3) and anti-flap cooldown (300s window).",
    outcome: "Permits execution only if circuit is CLOSED/HALF_OPEN and cooldown remaining is 0.0s.",
    safetyCheck: "Prevents recovery looping: Tripped breaker transitions to OPEN and halts all auto-actions.",
    icon: Zap,
    badge: { status: "warning", label: "LOOP PROTECTION" },
  },
  {
    step: 7,
    title: "Execution Safeguard Routing",
    sourceFile: "autoheal/app/recovery_executor.py",
    description: "Evaluates global EXECUTION_MODE and ENABLE_AUTO_RECOVERY configuration flags.",
    outcome: "Routes execution to Ansible runner with --check simulation flag (DRY_RUN mode active).",
    safetyCheck: "Non-destructive simulation: Containers are not mutated unless multi-stage manual overrides exist.",
    icon: ShieldCheck,
    badge: { status: "info", label: "DRY_RUN (--check)" },
  },
  {
    step: 8,
    title: "Post-Remediation Verification Probe",
    sourceFile: "autoheal/app/recovery_executor.py",
    description: "Initiates automated HTTP health check probe to target service endpoint after recovery action.",
    outcome: "Probes :8000/api/core/health/ or :3000/api/health; records SUCCESS or FAILED in SQLite store.",
    safetyCheck: "Resets circuit breaker failure count upon verified healthy probe; increments failure counter if down.",
    icon: CheckCircle2,
    badge: { status: "healthy", label: "AUTOMATED PROBE" },
  },
];

export function RecoveryDecisionFlow() {
  const [selectedStep, setSelectedStep] = useState<number>(1);
  const activeStep = DECISION_PIPELINE.find((s) => s.step === selectedStep) || DECISION_PIPELINE[0];

  return (
    <GlassCard>
      <SectionHeader
        title="Verified AutoHeal Recovery Decision Pipeline"
        subtitle="End-to-end 8-stage decision and safety verification flow extracted directly from AutoHeal engine source"
      />

      {/* Interactive Step Navigator */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2 mb-6">
        {DECISION_PIPELINE.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedStep === item.step;

          return (
            <button
              key={item.step}
              onClick={() => setSelectedStep(item.step)}
              className={`p-2.5 rounded-xl border text-left transition-all ${
                isSelected
                  ? "bg-primary/10 border-primary shadow-sm"
                  : "bg-surface-subtle border-border-subtle hover:bg-surface-elevated"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold text-content-muted">STAGE {item.step}</span>
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isSelected ? "text-primary" : "text-content-muted"
                  }`}
                />
              </div>
              <p
                className={`text-xs font-semibold line-clamp-2 leading-tight ${
                  isSelected ? "text-primary" : "text-content-primary"
                }`}
              >
                {item.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Step Deep Dive Panel */}
      <div className="p-4 rounded-2xl bg-surface-subtle/70 border border-border-subtle relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/15 text-primary border border-primary/25">
              <activeStep.icon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-content-primary">
                  Stage {activeStep.step}: {activeStep.title}
                </h4>
                <StatusBadge status={activeStep.badge.status} label={activeStep.badge.label} />
              </div>
              <p className="text-xs text-content-muted font-mono mt-0.5">
                Source Code: {activeStep.sourceFile}
              </p>
            </div>
          </div>

          <div className="text-xs font-mono text-content-secondary bg-surface-elevated px-2.5 py-1 rounded-lg border border-border-subtle self-start md:self-auto">
            Execution Mode: DRY_RUN (--check)
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle">
            <span className="font-semibold text-content-primary block mb-1">
              Operational Logic
            </span>
            <p className="text-content-secondary leading-relaxed">
              {activeStep.description}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle">
            <span className="font-semibold text-primary block mb-1">
              Decision Outcome
            </span>
            <p className="text-content-secondary leading-relaxed">
              {activeStep.outcome}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle">
            <span className="font-semibold text-status-warning block mb-1 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              Safety Guardrail
            </span>
            <p className="text-content-secondary leading-relaxed">
              {activeStep.safetyCheck}
            </p>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
