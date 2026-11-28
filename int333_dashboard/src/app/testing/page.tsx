import React from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { MetricCard } from "@/components/ui/MetricCard";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  CheckCircle2,
  ShieldCheck,
  Award,
  FileCode2,
  Lock,
  Zap,
  Terminal,
  Activity,
  CheckCircle,
} from "lucide-react";

export default function TestingPage() {
  const pytests = [
    {
      file: "test_classifier.py",
      description: "Alert-to-service mapping, category classification, and severity extraction",
      testsCount: 12,
      status: "Passed",
    },
    {
      file: "test_decision_engine.py",
      description: "Recommendation engine, confidence scoring (≥0.90), and allowlist enforcement",
      testsCount: 11,
      status: "Passed",
    },
    {
      file: "test_phase8_security.py",
      description: "Postgres deny-list lock, monitoring recursion defense, and unapproved targets",
      testsCount: 8,
      status: "Passed",
    },
    {
      file: "test_safety.py",
      description: "Label command injection sanitization and default DRY_RUN mode validation",
      testsCount: 6,
      status: "Passed",
    },
    {
      file: "test_incident_store.py",
      description: "Persistent SQLite schema initialization, UUID indexing, and resolution tracking",
      testsCount: 6,
      status: "Passed",
    },
  ];

  const safetyAudits = [
    {
      name: "PostgreSQL Stateful Storage Lock",
      policy: "FORBIDDEN_SERVICES denylist",
      status: "ENFORCED",
      description: "Attempts to trigger remediation on database containers immediately return SKIPPED_FORBIDDEN_SERVICE.",
    },
    {
      name: "Monitoring Telemetry Loop Guard",
      policy: "FORBIDDEN_SERVICES denylist",
      status: "ENFORCED",
      description: "Prometheus, Alertmanager, Grafana, and exporters are locked against self-healing restarts.",
    },
    {
      name: "Ansible Check Mode Default",
      policy: "DRY_RUN = True",
      status: "ENFORCED",
      description: "Playbooks execute with --check simulation flag; zero production container state is mutated.",
    },
    {
      name: "Anti-Flapping Cooldown Window",
      policy: "COOLDOWN_SECONDS = 300",
      status: "ENFORCED",
      description: "5-minute quiet window blocks repetitive cascading remediation on recently healed services.",
    },
    {
      name: "Circuit Breaker Trip Threshold",
      policy: "CIRCUIT_BREAKER_MAX_FAILURES = 3",
      status: "ENFORCED",
      description: "Breaker trips to OPEN after 3 consecutive failures; transitions to HALF_OPEN after 600s.",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Testing & Academic Evaluation"
        subtitle="Automated Pytest suite results, security boundary assertions, and academic demonstration evaluation matrix."
        badge={
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-status-healthy/15 text-status-healthy border border-status-healthy/30 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-status-healthy" />
            VERIFIED TEST SUITE • 100% PASSING
          </span>
        }
      />

      {/* Test Suite Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="AutoHeal Pytests"
          value="43 / 43"
          subtitle="Decision, safety & classifier tests"
          status="healthy"
          statusLabel="100% Passing"
          icon={CheckCircle2}
        />
        <MetricCard
          title="Django Accounts Tests"
          value="19 / 19"
          subtitle="Authentication & user profiles"
          status="healthy"
          statusLabel="100% Passing"
          icon={Award}
        />
        <MetricCard
          title="Django Social Tests"
          value="14 / 14"
          subtitle="Friendships & movie sharing"
          status="healthy"
          statusLabel="100% Passing"
          icon={FileCode2}
        />
        <MetricCard
          title="Security Boundary Audits"
          value="5 / 5"
          subtitle="PostgreSQL locks & cooldowns"
          status="healthy"
          statusLabel="Verified Guardrails"
          icon={ShieldCheck}
        />
      </div>

      {/* Detailed Test Suite Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pytest Suite Breakdown */}
        <GlassCard>
          <SectionHeader
            title="AutoHeal Pytest Suite Breakdown"
            subtitle="Unit, integration, and security gate coverage across 43 automated tests"
          />
          <div className="space-y-3 pt-2">
            {pytests.map((t) => (
              <div
                key={t.file}
                className="p-3.5 rounded-xl bg-surface-subtle/60 border border-border-subtle flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-content-primary font-mono">
                      {t.file}
                    </span>
                  </div>
                  <p className="text-[11px] text-content-secondary mt-0.5">{t.description}</p>
                </div>
                <span className="text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full bg-status-healthy/15 text-status-healthy border border-status-healthy/30 shrink-0 font-mono">
                  {t.testsCount} Passed
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Safety & Compliance Evaluation */}
        <GlassCard>
          <SectionHeader
            title="Architectural Boundary & Safety Compliance"
            subtitle="Hard safety constraints enforced by AutoHeal decision engine"
          />
          <div className="space-y-3 pt-2">
            {safetyAudits.map((a) => (
              <div
                key={a.name}
                className="p-3.5 rounded-xl bg-surface-subtle/60 border border-border-subtle space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-content-primary flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-status-healthy" />
                    {a.name}
                  </span>
                  <StatusBadge status="healthy" label={a.status} />
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">{a.description}</p>
                <div className="text-[10px] text-content-muted font-mono pt-1">
                  Enforcement: {a.policy}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Academic Demonstration Viva Defense Matrix */}
      <GlassCard>
        <SectionHeader
          title="Academic Demonstration & Viva Defense Checklist"
          subtitle="Verification of INT333 platform capabilities for academic evaluation and evaluation criteria"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-status-healthy" />
                Self-Healing Verification
              </span>
              <StatusBadge status="healthy" label="DEMO READY" />
            </div>
            <p className="text-xs text-content-secondary leading-relaxed">
              Demonstrates automatic failure ingestion via Alertmanager webhooks, rule-based
              classification (confidence ≥0.90), and dry-run Ansible playbook execution.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-primary" />
                Observability Pipeline
              </span>
              <StatusBadge status="healthy" label="TELEMETRY LIVE" />
            </div>
            <p className="text-xs text-content-secondary leading-relaxed">
              Live PromQL metrics stream from Node Exporter (:9100), cAdvisor (:8080), and Blackbox
              HTTP probes (:9115) with sub-second dashboard rendering.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-status-warning" />
                Loop & Flap Defense
              </span>
              <StatusBadge status="healthy" label="VERIFIED GATES" />
            </div>
            <p className="text-xs text-content-secondary leading-relaxed">
              Demonstrates multi-tier protection: 300s anti-flapping quiet windows, 3-attempt incident
              caps, and automatic circuit breakers tripping to OPEN upon repeated failure.
            </p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
