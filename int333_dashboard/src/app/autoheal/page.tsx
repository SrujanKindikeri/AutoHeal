"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { AutoHealOverviewCards } from "@/components/autoheal/AutoHealOverviewCards";
import { AutoHealServiceStatus } from "@/components/autoheal/AutoHealServiceStatus";
import { AutoHealConfigurationPanel } from "@/components/autoheal/AutoHealConfigurationPanel";
import { RecoveryDecisionFlow } from "@/components/autoheal/RecoveryDecisionFlow";
import { CooldownMonitoringPanel } from "@/components/autoheal/CooldownMonitoringPanel";
import { CircuitBreakerPanel } from "@/components/autoheal/CircuitBreakerPanel";
import { RecoveryActivityTable } from "@/components/autoheal/RecoveryActivityTable";
import { RecoveryDiagnosticsPanel } from "@/components/autoheal/RecoveryDiagnosticsPanel";
import { fetchCombinedAutoHealData } from "@/lib/autoheal/client";
import { CombinedAutoHealPayload } from "@/lib/autoheal/types";
import { RefreshCw, HeartPulse, ShieldCheck, Zap } from "lucide-react";

export default function AutoHealPage() {
  const [data, setData] = useState<CombinedAutoHealPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [refreshIntervalSec, setRefreshIntervalSec] = useState<number>(15);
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
      console.error("Failed to load AutoHeal telemetry:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Periodic polling
  useEffect(() => {
    if (refreshIntervalSec <= 0) return;
    const interval = setInterval(() => {
      loadData(false);
    }, refreshIntervalSec * 1000);
    return () => clearInterval(interval);
  }, [refreshIntervalSec, loadData]);

  return (
    <div className="space-y-8">
      {/* Top Header with Live Badge and Refresh Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader
          title="AutoHeal Engine"
          subtitle="FastAPI decision engine, incident classification, confidence scoring, circuit breakers, and safety validation gates."
          badge={
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-status-healthy/15 text-status-healthy border border-status-healthy/30 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-healthy opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-healthy" />
              </span>
              LIVE AUTOHEAL OBSERVABILITY · READ-ONLY
            </span>
          }
        />

        {/* Controls Bar */}
        <div className="flex items-center gap-2 self-start md:self-center">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-content-secondary">
            <span className="text-content-muted">Refresh:</span>
            <select
              value={refreshIntervalSec}
              onChange={(e) => setRefreshIntervalSec(Number(e.target.value))}
              className="bg-transparent font-medium text-content-primary focus:outline-none cursor-pointer"
            >
              <option value={10}>10s</option>
              <option value={15}>15s</option>
              <option value={30}>30s</option>
              <option value={60}>60s</option>
              <option value={0}>Manual</option>
            </select>
          </div>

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

      {/* 1. Summary KPI Cards */}
      {data && (
        <AutoHealOverviewCards
          health={data.health}
          status={data.status}
          recoveryStatus={data.recoveryStatus}
          cooldowns={data.cooldowns}
          circuitBreakers={data.circuitBreakers}
          isLoading={isLoading}
        />
      )}

      {/* 2. AutoHeal Dedicated Service Status Panel */}
      {data && (
        <AutoHealServiceStatus
          health={data.health}
          status={data.status}
          onRefresh={() => loadData(true)}
          isRefreshing={isRefreshing}
        />
      )}

      {/* 3. Recovery Safety Configuration Panel */}
      {data && <AutoHealConfigurationPanel config={data.safetyConfig} />}

      {/* 4. Decision Pipeline Diagram */}
      <RecoveryDecisionFlow />

      {/* 5. Cooldown Observability Panel */}
      {data && (
        <CooldownMonitoringPanel
          cooldowns={data.cooldowns}
          defaultCooldownSeconds={data.safetyConfig.cooldownSeconds}
        />
      )}

      {/* 6. Circuit Breaker Observability Panel */}
      {data && (
        <CircuitBreakerPanel
          breakers={data.circuitBreakers}
          maxFailures={data.safetyConfig.circuitBreakerMaxFailures}
          resetSeconds={data.safetyConfig.circuitBreakerResetSeconds}
        />
      )}

      {/* 7. Recovery Activity & Execution History */}
      {data && (
        <RecoveryActivityTable history={data.history} isLoading={isLoading} />
      )}

      {/* 8. Diagnostics and Observability Safety Guardrails */}
      <RecoveryDiagnosticsPanel />
    </div>
  );
}
