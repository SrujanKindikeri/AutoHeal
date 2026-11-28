"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { DEMO_INCIDENTS, DemoIncidentItem } from "@/lib/overview-data";
import { History, ShieldCheck, Clock, CheckCircle2, AlertTriangle, Info } from "lucide-react";

export function OverviewIncidentTimeline() {
  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Incident Summary & Remediation Audit
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
              SAMPLE TIMELINE
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Historical incident audit log and automated classification traces (simulated SQLite store).
          </p>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-apple-pill bg-surface-subtle border border-border text-[11px] text-content-secondary">
          <History className="w-3.5 h-3.5 text-primary" />
          <span className="font-semibold text-content-primary">4 Events Logged</span>
        </div>
      </div>

      {/* Timeline items */}
      <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-[2px] before:bg-border-subtle">
        {DEMO_INCIDENTS.map((inc: DemoIncidentItem) => {
          const isWarning = inc.severity === "warning";

          return (
            <div key={inc.id} className="relative group">
              {/* Timeline marker node */}
              <div
                className={`absolute -left-6 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-surface border shadow-sm ${
                  isWarning
                    ? "border-amber-500 text-amber-500"
                    : "border-primary text-primary"
                }`}
              >
                {isWarning ? (
                  <AlertTriangle className="w-2.5 h-2.5" />
                ) : (
                  <CheckCircle2 className="w-2.5 h-2.5" />
                )}
              </div>

              {/* Card */}
              <div className="p-3.5 rounded-xl border border-border bg-surface/50 group-hover:bg-surface group-hover:shadow-apple-subtle transition-all duration-150">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-content-primary">
                      {inc.title}
                    </h4>
                    <span
                      className={`px-2 py-0.2 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        isWarning
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                          : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                      }`}
                    >
                      {inc.severity.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[10px] text-content-muted font-mono">
                    <Clock className="w-3 h-3 text-content-muted" />
                    <span>{inc.timestamp}</span>
                  </div>
                </div>

                <p className="text-xs text-content-secondary mt-1.5">
                  {inc.description}
                </p>

                <div className="mt-2.5 pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-content-muted">Target:</span>
                    <span className="font-semibold text-content-primary">{inc.component}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Status: {inc.resolutionStatus}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>SQLite audit database schema v1.0 (Demo Mode)</span>
        <span className="text-amber-600 dark:text-amber-400 font-medium">
          Live SQLite incident registry will connect in Phase 8
        </span>
      </div>
    </GlassCard>
  );
}
