"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { DEMO_SERVICES, ServiceStatusItem } from "@/lib/overview-data";
import {
  AppWindow,
  Server,
  Database,
  Cpu,
  Layers,
  Activity,
  BarChart3,
  Bell,
  Gauge,
  Boxes,
  Crosshair,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";

const SERVICE_ICONS: Record<string, React.ElementType> = {
  frontend: AppWindow,
  backend: Server,
  postgres: Database,
  redis: Database,
  autoheal: Cpu,
  prometheus: Activity,
  grafana: BarChart3,
  alertmanager: Bell,
  "node-exporter": Gauge,
  cadvisor: Boxes,
  "blackbox-exporter": Crosshair,
};

export function OverviewServiceGrid() {
  const [filter, setFilter] = useState<"all" | "healthy" | "warning">("all");

  const filteredServices = DEMO_SERVICES.filter((svc) => {
    if (filter === "healthy") return svc.status === "healthy";
    if (filter === "warning") return svc.status === "warning";
    return true;
  });

  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header and Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Platform Service Health
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
              11 SERVICES (DEMO)
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Simulated operational states for MovieFlow platform and observability components.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto p-1 rounded-apple-pill bg-surface-subtle border border-border">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 text-xs font-medium rounded-apple-pill transition-all ${
              filter === "all"
                ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                : "text-content-secondary hover:text-content-primary"
            }`}
          >
            All (11)
          </button>
          <button
            type="button"
            onClick={() => setFilter("healthy")}
            className={`px-2.5 py-1 text-xs font-medium rounded-apple-pill transition-all ${
              filter === "healthy"
                ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                : "text-content-secondary hover:text-content-primary"
            }`}
          >
            Healthy (10)
          </button>
          <button
            type="button"
            onClick={() => setFilter("warning")}
            className={`px-2.5 py-1 text-xs font-medium rounded-apple-pill transition-all ${
              filter === "warning"
                ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                : "text-content-secondary hover:text-content-primary"
            }`}
          >
            Warning (1)
          </button>
        </div>
      </div>

      {/* Grid of 11 Services */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filteredServices.map((svc: ServiceStatusItem) => {
          const Icon = SERVICE_ICONS[svc.id] || Layers;
          const isHealthy = svc.status === "healthy";
          const isWarning = svc.status === "warning";

          return (
            <div
              key={svc.id}
              className="group relative rounded-xl border border-border bg-surface/50 hover:bg-surface p-3.5 transition-all duration-200 hover:shadow-apple-subtle hover:border-primary/20 flex flex-col justify-between space-y-3"
            >
              {/* Card Top: Icon & Port */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-lg border shrink-0 ${
                      isHealthy
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                        : "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors">
                      {svc.name}
                    </h4>
                    <span className="text-[10px] text-content-muted line-clamp-1">
                      {svc.role}
                    </span>
                  </div>
                </div>

                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-subtle text-content-secondary border border-border-subtle">
                  {svc.port}
                </span>
              </div>

              {/* Status and Uptime Footer */}
              <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isHealthy
                        ? "bg-emerald-500 animate-pulse"
                        : "bg-amber-500 animate-ping"
                    }`}
                  />
                  <span
                    className={`font-semibold ${
                      isHealthy
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {svc.statusLabel}
                  </span>
                </div>

                <span className="text-[10px] text-content-muted font-mono">
                  {svc.uptime}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>Docker Compose service set · 11 containers simulated</span>
        <span className="text-amber-600 dark:text-amber-400 font-medium">
          Live Docker daemon integration scheduled for Phase 5
        </span>
      </div>
    </GlassCard>
  );
}
