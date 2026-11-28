"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { ContainerObservedItem } from "@/lib/prometheus/types";
import {
  Boxes,
  Search,
  ArrowUpDown,
  AlertCircle,
  Layers,
  Info,
  CheckCircle2,
} from "lucide-react";

interface ContainerResourceTableProps {
  containers: ContainerObservedItem[];
  connected: boolean;
  loading: boolean;
}

export function ContainerResourceTable({
  containers,
  connected,
  loading,
}: ContainerResourceTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"cpu" | "memory">("memory");

  const formatGb = (bytes: number | null): string => {
    if (!bytes) return "Unavailable";
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const filtered = containers
    .filter(
      (c) =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.cgroup.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "cpu") {
        return (b.cpuUsagePercent ?? 0) - (a.cpuUsagePercent ?? 0);
      }
      return (b.memoryWorkingSetBytes ?? 0) - (a.memoryWorkingSetBytes ?? 0);
    });

  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Containers Observed Through cAdvisor Metrics
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              cAdvisor Metric Telemetry
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Workload resource utilization discovered strictly through active cAdvisor metrics. Not a direct Docker socket inventory.
          </p>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-content-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter workload..."
              className="pl-8 pr-3 py-1 text-xs rounded-apple-pill bg-surface-subtle border border-border text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-1 focus:ring-primary w-40 sm:w-48"
            />
          </div>

          {/* Sort Switcher */}
          <div className="inline-flex p-1 rounded-apple-pill bg-surface-subtle border border-border text-xs">
            <button
              type="button"
              onClick={() => setSortBy("memory")}
              className={`px-2.5 py-0.5 font-medium rounded-apple-pill transition-all ${
                sortBy === "memory"
                  ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                  : "text-content-secondary hover:text-content-primary"
              }`}
            >
              Sort Memory
            </button>
            <button
              type="button"
              onClick={() => setSortBy("cpu")}
              className={`px-2.5 py-0.5 font-medium rounded-apple-pill transition-all ${
                sortBy === "cpu"
                  ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                  : "text-content-secondary hover:text-content-primary"
              }`}
            >
              Sort CPU
            </button>
          </div>
        </div>
      </div>

      {/* Observability Boundary Banner */}
      <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-700 dark:text-blue-300 flex items-start gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold text-content-primary">
            Observability Notice: Aggregated Top-Level Container Cgroup
          </p>
          <p className="text-[11px] text-content-secondary leading-relaxed">
            cAdvisor on this host exposes the root container runtime cgroup (<code className="font-mono text-primary">id="/"</code>) which aggregates telemetry across running application and platform containers. In accordance with strict security safety rules, the dashboard communicates only via Prometheus read-only GET requests and does not connect to the Docker daemon socket.
          </p>
        </div>
      </div>

      {/* Table Area */}
      {!connected ? (
        <div className="p-8 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-content-muted mx-auto" />
          <h4 className="text-sm font-semibold text-content-primary">cAdvisor Metrics Offline</h4>
          <p className="text-xs text-content-muted max-w-md mx-auto">
            Unable to poll container metrics because Prometheus on http://localhost:9090 is disconnected.
          </p>
        </div>
      ) : loading && containers.length === 0 ? (
        <div className="p-8 text-center text-xs text-content-muted">
          Loading cAdvisor container metrics...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center text-xs text-content-muted space-y-1">
          <Boxes className="w-6 h-6 text-content-muted mx-auto" />
          <p className="font-medium">No container workloads match the search query.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-content-muted uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Workload / Container Identifier</th>
                <th className="py-2.5 px-3">cgroup Path</th>
                <th className="py-2.5 px-3">CPU Usage</th>
                <th className="py-2.5 px-3">Memory Working Set</th>
                <th className="py-2.5 px-3">Memory % of Limit</th>
                <th className="py-2.5 px-3">Observability Source</th>
                <th className="py-2.5 px-3">Telemetry Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-subtle/50 transition-colors">
                  {/* Name */}
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-surface-subtle text-primary border border-border-subtle">
                        <Layers className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-content-primary block">
                          {item.name}
                        </span>
                        <span className="text-[10px] text-content-muted">
                          id: {item.id}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* cgroup */}
                  <td className="py-3 px-3 font-mono text-[11px] text-content-secondary">
                    {item.cgroup}
                  </td>

                  {/* CPU Usage */}
                  <td className="py-3 px-3">
                    <span className="font-mono font-bold text-content-primary">
                      {item.cpuUsagePercent !== null ? `${item.cpuUsagePercent}%` : "Unavailable"}
                    </span>
                    {item.cpuCores !== null && (
                      <span className="block text-[10px] text-content-muted">
                        {item.cpuCores} core units
                      </span>
                    )}
                  </td>

                  {/* Memory Usage */}
                  <td className="py-3 px-3">
                    <span className="font-mono font-bold text-content-primary">
                      {formatGb(item.memoryWorkingSetBytes)}
                    </span>
                    <span className="block text-[10px] text-content-muted">
                      Resident working set
                    </span>
                  </td>

                  {/* Memory % */}
                  <td className="py-3 px-3">
                    {item.memoryPercent !== null ? (
                      <div className="space-y-1">
                        <span className="font-mono font-semibold text-content-primary">
                          {item.memoryPercent}%
                        </span>
                        <div className="w-20 h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                          <div
                            className="h-full bg-purple-500 rounded-full"
                            style={{ width: `${Math.min(100, item.memoryPercent)}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-content-muted text-[11px]">Unavailable</span>
                    )}
                  </td>

                  {/* Source Badge */}
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      <span className="w-1 h-1 rounded-full bg-emerald-500" />
                      {item.metricAvailability}
                    </span>
                  </td>

                  {/* Note */}
                  <td className="py-3 px-3 text-[11px] text-content-muted max-w-xs truncate">
                    {item.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>Metric absence does not indicate a stopped container</span>
        <span className="font-medium text-amber-600 dark:text-amber-400">
          Docker daemon API disconnected per safety boundaries
        </span>
      </div>
    </GlassCard>
  );
}
