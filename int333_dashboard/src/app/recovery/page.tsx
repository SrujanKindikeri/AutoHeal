"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { MetricCard } from "@/components/ui/MetricCard";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CooldownMonitoringPanel } from "@/components/autoheal/CooldownMonitoringPanel";
import { CircuitBreakerPanel } from "@/components/autoheal/CircuitBreakerPanel";
import { RecoveryActivityTable } from "@/components/autoheal/RecoveryActivityTable";
import { fetchCombinedAutoHealData } from "@/lib/autoheal/client";
import { CombinedAutoHealPayload } from "@/lib/autoheal/types";
import { PLAYBOOK_MAPPINGS } from "@/lib/autoheal/configCatalog";
import {
  Wrench,
  Shield,
  CheckCircle,
  Terminal,
  Lock,
  RefreshCw,
  XCircle,
  ShieldAlert,
  Server,
  Zap,
} from "lucide-react";

export default function RecoveryPage() {
  const [data, setData] = useState<CombinedAutoHealPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>("");

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    }
    try {
      const payload = await fetchCombinedAutoHealData();
      setData(payload);
      setLastRefreshedAt(new Date().toLocaleTimeString());
    } catch (err) {
      console.error("Failed to load Recovery status:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  return (
    <div className="space-y-8">
      {/* Page Header with Read-Only Badge */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader
          title="Recovery Automation & Safety Policy"
          subtitle="Containerized Ansible playbooks, safe action mapping, dry-run simulation execution traces, and post-remediation probes."
          badge={
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-status-healthy/15 text-status-healthy border border-status-healthy/30 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-healthy opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-healthy" />
              </span>
              READ-ONLY OBSERVABILITY • SAFETY CONTROLS ENFORCED
            </span>
          }
        />

        <div className="flex items-center gap-2 self-start md:self-center">
          <button
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          {lastRefreshedAt && (
            <span className="text-[11px] text-content-muted hidden sm:inline ml-1 font-mono">
              Updated {lastRefreshedAt}
            </span>
          )}
        </div>
      </div>

      {/* Recovery KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Playbooks Registered"
          value="4"
          subtitle="backend, frontend, redis, health"
          status="info"
          statusLabel="Verified Catalog"
          icon={Wrench}
        />
        <MetricCard
          title="Execution Safeguard"
          value={data?.recoveryStatus?.execution_mode || "DRY_RUN"}
          subtitle="Ansible --check simulation"
          status="info"
          statusLabel="Dry-Run Active"
          icon={Shield}
        />
        <MetricCard
          title="Circuit Breakers"
          value={
            data && data.circuitBreakers.filter((cb) => cb.state === "open").length === 0
              ? "ALL CLOSED"
              : "TRIPPED"
          }
          subtitle="3-consecutive-failure limit"
          status="healthy"
          statusLabel="Normal Permitted"
          icon={Zap}
        />
        <MetricCard
          title="Stateful DB Guard"
          value="BLOCKED"
          subtitle="PostgreSQL deny-list"
          status="healthy"
          statusLabel="Protected Storage"
          icon={Lock}
        />
      </div>

      {/* Playbook Inventory and Denylist Mapping */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Playbook Catalog */}
        <GlassCard>
          <SectionHeader
            title="Safe Playbook Target Mapping"
            subtitle="Deterministic action-to-playbook catalog executed via Ansible Runner"
          />
          <div className="space-y-3 pt-2">
            {PLAYBOOK_MAPPINGS.map((pb) => (
              <div
                key={pb.action}
                className="p-3.5 rounded-xl bg-surface-subtle/60 border border-border-subtle flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-content-primary">{pb.action}</span>
                    <span className="text-[10px] font-mono text-content-muted">
                      ({pb.service})
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-primary mt-0.5">{pb.playbook}</p>
                  <p className="text-[10px] text-content-muted mt-0.5">
                    Target: <code className="font-mono">{pb.container}</code> · Health:{" "}
                    <code className="font-mono">{pb.healthEndpoint}</code>
                  </p>
                </div>
                <StatusBadge status="healthy" label="ALLOWED (CHECK MODE)" />
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Protection Rules & Denylist */}
        <GlassCard>
          <SectionHeader
            title="Protected Services & Safety Denylist"
            subtitle="Services explicitly protected from any automated recovery restart operations"
          />
          <div className="space-y-3 pt-2">
            <div className="p-3.5 rounded-xl bg-status-critical/10 border border-status-critical/20 flex items-start gap-3">
              <Lock className="w-5 h-5 text-status-critical shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-semibold text-status-critical uppercase tracking-wider">
                  PostgreSQL Stateful Storage Lock
                </h4>
                <p className="text-xs text-content-secondary mt-1 leading-relaxed">
                  PostgreSQL database services (<code className="font-mono text-content-primary">postgres</code>,{" "}
                  <code className="font-mono text-content-primary">database</code>,{" "}
                  <code className="font-mono text-content-primary">db</code>) are permanently locked against automated restarts to protect ACID transactions and prevent write-ahead log (WAL) corruption.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-status-warning/10 border border-status-warning/20 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-status-warning shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-semibold text-status-warning uppercase tracking-wider">
                  Telemetry Loop Prevention Lock
                </h4>
                <p className="text-xs text-content-secondary mt-1 leading-relaxed">
                  Monitoring daemons (<code className="font-mono text-content-primary">prometheus</code>,{" "}
                  <code className="font-mono text-content-primary">alertmanager</code>,{" "}
                  <code className="font-mono text-content-primary">grafana</code>,{" "}
                  <code className="font-mono text-content-primary">cadvisor</code>,{" "}
                  <code className="font-mono text-content-primary">autoheal</code>) cannot be restarted by AutoHeal to prevent recursive observability feedback loops.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-content-muted">
              <strong className="text-content-primary">Non-Operational Policy: </strong>
              All manual override action controls are disabled in this dashboard. All display components operate in strictly observational mode.
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Cooldown Monitoring */}
      {data && (
        <CooldownMonitoringPanel
          cooldowns={data.cooldowns}
          defaultCooldownSeconds={data.safetyConfig.cooldownSeconds}
        />
      )}

      {/* Circuit Breaker Status */}
      {data && (
        <CircuitBreakerPanel
          breakers={data.circuitBreakers}
          maxFailures={data.safetyConfig.circuitBreakerMaxFailures}
          resetSeconds={data.safetyConfig.circuitBreakerResetSeconds}
        />
      )}

      {/* Recovery History Log */}
      {data && (
        <RecoveryActivityTable history={data.history} isLoading={isLoading} />
      )}
    </div>
  );
}
