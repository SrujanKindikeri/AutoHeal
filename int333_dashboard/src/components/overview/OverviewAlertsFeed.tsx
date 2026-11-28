"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { DEMO_ALERTS, DemoAlertItem } from "@/lib/overview-data";
import { Bell, AlertTriangle, CheckCircle2, Clock, ShieldCheck } from "lucide-react";

export function OverviewAlertsFeed() {
  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Alertmanager Event Stream
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
              SAMPLE ALERTS
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Simulated alerts from Prometheus alerting rules.
          </p>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-apple-pill bg-surface-subtle border border-border text-[11px] text-content-secondary">
          <Bell className="w-3.5 h-3.5 text-amber-500" />
          <span className="font-semibold text-content-primary">2 Active</span>
          <span className="text-content-muted">/ 2 Resolved</span>
        </div>
      </div>

      {/* Alert Feed Items */}
      <div className="space-y-2.5">
        {DEMO_ALERTS.map((alert: DemoAlertItem) => {
          const isResolved = alert.status === "resolved";
          const isWarning = alert.severity === "warning";

          return (
            <div
              key={alert.id}
              className={`rounded-xl border p-3.5 transition-all duration-150 ${
                isResolved
                  ? "border-border/60 bg-surface/30 opacity-80 hover:opacity-100"
                  : "border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                {/* Title & Component */}
                <div className="flex items-start gap-2.5">
                  <div
                    className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                      isResolved
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                    }`}
                  >
                    {isResolved ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <AlertTriangle className="w-4 h-4" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-content-primary">
                        {alert.name}
                      </h4>
                      <span
                        className={`px-2 py-0.2 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                          isResolved
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {alert.demoStatusLabel}
                      </span>
                    </div>

                    <p className="text-[11px] text-content-muted mt-0.5">
                      Target: <span className="font-medium text-content-secondary">{alert.component}</span>
                    </p>
                    <p className="text-xs text-content-secondary mt-1">
                      {alert.summary}
                    </p>
                  </div>
                </div>

                {/* Timestamp & Demo Tag */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center shrink-0 text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-border-subtle">
                  <div className="flex items-center gap-1 text-[11px] text-content-muted">
                    <Clock className="w-3 h-3" />
                    <span>{alert.timeAgo}</span>
                  </div>
                  <span className="text-[10px] text-content-muted uppercase tracking-wider font-mono">
                    DEMO SIM
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>Alertmanager rule evaluation window: 15s</span>
        <span className="text-amber-600 dark:text-amber-400 font-medium">
          Live Alertmanager webhook connector scheduled for Phase 6
        </span>
      </div>
    </GlassCard>
  );
}
