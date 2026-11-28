"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { DetailedHostMetrics } from "@/lib/prometheus/types";
import { Cpu, HardDrive, Server, ShieldCheck, Activity, Clock } from "lucide-react";

interface HostResourcePanelProps {
  metrics: DetailedHostMetrics | null;
  connected: boolean;
}

export function HostResourcePanel({ metrics, connected }: HostResourcePanelProps) {
  const formatGb = (bytes: number | null): string => {
    if (!bytes) return "Unavailable";
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const cpuPercent = metrics?.cpuUsagePercent ?? null;
  const cpuIdle = metrics?.cpuIdlePercent ?? null;
  const cpuUser = metrics?.cpuUserPercent ?? null;
  const cpuSystem = metrics?.cpuSystemPercent ?? null;
  const memPercent = metrics?.memoryUsagePercent ?? null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Host CPU Telemetry Card */}
      <GlassCard className="p-5 md:p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight text-content-primary">
                Host CPU Architecture & Load
              </h3>
              <p className="text-xs text-content-secondary">
                Hardware processor performance via Node Exporter
              </p>
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            {connected ? "LIVE METRICS" : "OFFLINE"}
          </span>
        </div>

        {/* Primary Usage Stat & Gauge */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold text-content-secondary uppercase tracking-wider">
              CPU Utilization (1m rate)
            </span>
            <span className="text-2xl font-bold tracking-tight text-content-primary font-mono">
              {cpuPercent !== null ? `${cpuPercent}%` : "Unavailable"}
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2.5 rounded-full bg-surface-subtle overflow-hidden border border-border-subtle">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                cpuPercent !== null && cpuPercent > 80
                  ? "bg-amber-500"
                  : "bg-gradient-to-r from-blue-500 to-indigo-500"
              }`}
              style={{ width: `${Math.min(100, Math.max(0, cpuPercent ?? 0))}%` }}
            />
          </div>
        </div>

        {/* Breakdown Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
          <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              Hardware Cores
            </span>
            <span className="font-mono text-base font-bold text-content-primary mt-1">
              {metrics?.cpuCoreCount ?? "Unavailable"}
            </span>
            <span className="text-[10px] text-content-muted">vCPU units</span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              Idle State
            </span>
            <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {cpuIdle !== null ? `${cpuIdle.toFixed(1)}%` : "Unavailable"}
            </span>
            <span className="text-[10px] text-content-muted">Spare capacity</span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              User Space
            </span>
            <span className="font-mono text-base font-bold text-content-primary mt-1">
              {cpuUser !== null ? `${cpuUser.toFixed(1)}%` : "Unavailable"}
            </span>
            <span className="text-[10px] text-content-muted">App processes</span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              Kernel System
            </span>
            <span className="font-mono text-base font-bold text-content-primary mt-1">
              {cpuSystem !== null ? `${cpuSystem.toFixed(1)}%` : "Unavailable"}
            </span>
            <span className="text-[10px] text-content-muted">OS sys load</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
          <span>PromQL: node_cpu_seconds_total</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
            Sampling: Node Exporter :9100
          </span>
        </div>
      </GlassCard>

      {/* 2. Host Memory Telemetry Card */}
      <GlassCard className="p-5 md:p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight text-content-primary">
                Host Physical Memory Allocation
              </h3>
              <p className="text-xs text-content-secondary">
                RAM utilization, available buffers, and working set
              </p>
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            {connected ? "LIVE METRICS" : "OFFLINE"}
          </span>
        </div>

        {/* Primary Usage Stat & Gauge */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold text-content-secondary uppercase tracking-wider">
              RAM Utilization
            </span>
            <span className="text-2xl font-bold tracking-tight text-content-primary font-mono">
              {memPercent !== null ? `${memPercent}%` : "Unavailable"}
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2.5 rounded-full bg-surface-subtle overflow-hidden border border-border-subtle">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                memPercent !== null && memPercent > 85
                  ? "bg-amber-500"
                  : "bg-gradient-to-r from-purple-500 to-indigo-500"
              }`}
              style={{ width: `${Math.min(100, Math.max(0, memPercent ?? 0))}%` }}
            />
          </div>
        </div>

        {/* Breakdown Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
          <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              Total RAM
            </span>
            <span className="font-mono text-sm font-bold text-content-primary mt-1">
              {formatGb(metrics?.memoryTotalBytes ?? null)}
            </span>
            <span className="text-[10px] text-content-muted">Hardware capacity</span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              Used Memory
            </span>
            <span className="font-mono text-sm font-bold text-content-primary mt-1">
              {formatGb(metrics?.memoryUsedBytes ?? null)}
            </span>
            <span className="text-[10px] text-content-muted">Allocated active</span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              Available RAM
            </span>
            <span className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatGb(metrics?.memoryAvailableBytes ?? null)}
            </span>
            <span className="text-[10px] text-content-muted">Instant allocation</span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-content-muted">
              Free Memory
            </span>
            <span className="font-mono text-sm font-bold text-content-primary mt-1">
              {formatGb(metrics?.memoryFreeBytes ?? null)}
            </span>
            <span className="text-[10px] text-content-muted">Unmapped cache</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
          <span>MemTotal - MemAvailable calculation</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
            Linux Kernel Virtual Memory
          </span>
        </div>
      </GlassCard>
    </div>
  );
}
