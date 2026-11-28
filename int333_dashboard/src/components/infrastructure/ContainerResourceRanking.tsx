"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { ContainerObservedItem } from "@/lib/prometheus/types";
import { Cpu, HardDrive, Layers, ArrowUpRight } from "lucide-react";

interface ContainerResourceRankingProps {
  containers: ContainerObservedItem[];
  hostTotalMemoryBytes: number | null;
  connected: boolean;
}

export function ContainerResourceRanking({
  containers,
  hostTotalMemoryBytes,
  connected,
}: ContainerResourceRankingProps) {
  const formatGb = (bytes: number | null): string => {
    if (!bytes) return "Unavailable";
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  // Sort by CPU
  const topCpu = [...containers]
    .filter((c) => c.cpuUsagePercent !== null)
    .sort((a, b) => (b.cpuUsagePercent ?? 0) - (a.cpuUsagePercent ?? 0))
    .slice(0, 5);

  // Sort by Memory
  const topMem = [...containers]
    .filter((c) => c.memoryWorkingSetBytes !== null)
    .sort((a, b) => (b.memoryWorkingSetBytes ?? 0) - (a.memoryWorkingSetBytes ?? 0))
    .slice(0, 5);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Top CPU Consumers */}
      <GlassCard className="p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-content-primary">
                Top CPU Consumers
              </h4>
              <p className="text-[11px] text-content-secondary">
                Workloads ranked by measured cAdvisor CPU usage
              </p>
            </div>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-content-muted">
            1-Min Rate
          </span>
        </div>

        {topCpu.length === 0 ? (
          <div className="p-6 text-center text-xs text-content-muted">
            {connected ? "No workload CPU metrics available" : "Prometheus disconnected"}
          </div>
        ) : (
          <div className="space-y-3">
            {topCpu.map((item, idx) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-surface-subtle border border-border-subtle space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono text-[10px] font-bold">
                      #{idx + 1}
                    </span>
                    <span className="font-semibold text-xs text-content-primary truncate max-w-[200px] sm:max-w-xs">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-xs text-content-primary">
                    {item.cpuUsagePercent !== null ? `${item.cpuUsagePercent}%` : "Unavailable"}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, item.cpuUsagePercent ?? 0)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-content-muted">
                  <span>cgroup: {item.cgroup}</span>
                  {item.cpuCores !== null && <span>{item.cpuCores} active core units</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* 2. Top Memory Consumers */}
      <GlassCard className="p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-content-primary">
                Top Memory Consumers
              </h4>
              <p className="text-[11px] text-content-secondary">
                Workloads ranked by active resident working set
              </p>
            </div>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-content-muted">
            Working Set
          </span>
        </div>

        {topMem.length === 0 ? (
          <div className="p-6 text-center text-xs text-content-muted">
            {connected ? "No workload memory metrics available" : "Prometheus disconnected"}
          </div>
        ) : (
          <div className="space-y-3">
            {topMem.map((item, idx) => {
              // Calculate percent of host total memory if valid denominator exists
              const percentOfHost =
                item.memoryWorkingSetBytes && hostTotalMemoryBytes && hostTotalMemoryBytes > 0
                  ? Math.round((item.memoryWorkingSetBytes / hostTotalMemoryBytes) * 1000) / 10
                  : null;

              return (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-surface-subtle border border-border-subtle space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 font-mono text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                      <span className="font-semibold text-xs text-content-primary truncate max-w-[200px] sm:max-w-xs">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-xs text-content-primary">
                      {formatGb(item.memoryWorkingSetBytes)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                    <div
                      className="h-full bg-purple-500 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, percentOfHost ?? item.memoryPercent ?? 0)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-content-muted">
                    <span>cgroup: {item.cgroup}</span>
                    {percentOfHost !== null ? (
                      <span>{percentOfHost}% of {formatGb(hostTotalMemoryBytes)} physical RAM</span>
                    ) : item.memoryPercent !== null ? (
                      <span>{item.memoryPercent}% of spec limit</span>
                    ) : (
                      <span>Working set</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
