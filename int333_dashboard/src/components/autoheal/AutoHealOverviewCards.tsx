import React from "react";
import { MetricCard } from "@/components/ui/MetricCard";
import {
  AutoHealHealth,
  AutoHealStatus,
  AutoHealRecoveryStatus,
  CircuitBreakerItem,
  CooldownItem,
} from "@/lib/autoheal/types";
import {
  HeartPulse,
  ShieldCheck,
  Zap,
  Clock,
  Radio,
  Lock,
  Layers,
  Terminal,
} from "lucide-react";

interface AutoHealOverviewCardsProps {
  health: AutoHealHealth;
  status: AutoHealStatus | null;
  recoveryStatus: AutoHealRecoveryStatus | null;
  cooldowns: CooldownItem[];
  circuitBreakers: CircuitBreakerItem[];
  isLoading?: boolean;
}

export function AutoHealOverviewCards({
  health,
  status,
  recoveryStatus,
  cooldowns,
  circuitBreakers,
  isLoading = false,
}: AutoHealOverviewCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-surface-subtle border border-border-subtle" />
        ))}
      </div>
    );
  }

  const activeCooldownsCount = cooldowns.filter((c) => c.is_in_cooldown).length;
  const openBreakersCount = circuitBreakers.filter((cb) => cb.state === "open").length;
  const isHealthy = health.connected && health.status === "ok";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Engine Connection & Health */}
      <MetricCard
        title="AutoHeal Engine Status"
        value={health.connected ? "ONLINE" : "OFFLINE"}
        subtitle={
          health.connected
            ? `v${health.version} · ${health.latencyMs}ms latency`
            : "Port :5001 unreachable"
        }
        status={isHealthy ? "healthy" : "critical"}
        statusLabel={isHealthy ? "Live API (Port 5001)" : "Disconnected"}
        icon={HeartPulse}
      />

      {/* 2. Execution Safeguard Mode */}
      <MetricCard
        title="Execution Safeguard"
        value={recoveryStatus?.execution_mode || "DRY_RUN"}
        subtitle="Simulated Ansible --check mode"
        status="info"
        statusLabel="Safety Enforced"
        icon={ShieldCheck}
      />

      {/* 3. Circuit Breaker Fleet State */}
      <MetricCard
        title="Circuit Breakers"
        value={openBreakersCount === 0 ? "ALL CLOSED" : `${openBreakersCount} TRIPPED`}
        subtitle={`${circuitBreakers.length} services monitored (3-failure limit)`}
        status={openBreakersCount === 0 ? "healthy" : "critical"}
        statusLabel={openBreakersCount === 0 ? "Normal • Closed" : "Open • Halting"}
        icon={Zap}
      />

      {/* 4. Service Cooldown Status */}
      <MetricCard
        title="Service Cooldowns"
        value={activeCooldownsCount === 0 ? "ELIGIBLE" : `${activeCooldownsCount} ACTIVE`}
        subtitle="300s anti-flapping guardrail"
        status={activeCooldownsCount === 0 ? "healthy" : "warning"}
        statusLabel={activeCooldownsCount === 0 ? "All Idle • Ready" : "Cooldown Active"}
        icon={Clock}
      />
    </div>
  );
}
