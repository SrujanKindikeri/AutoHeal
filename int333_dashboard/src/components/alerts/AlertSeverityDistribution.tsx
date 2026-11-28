"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { AlertsSummaryStats, SystemAlertDefinition } from "@/lib/alerts/types";
import { ShieldCheck, AlertCircle, AlertTriangle, Layers } from "lucide-react";

interface AlertSeverityDistributionProps {
  summary: AlertsSummaryStats;
  canonicalRules: SystemAlertDefinition[];
}

export function AlertSeverityDistribution({
  summary,
  canonicalRules,
}: AlertSeverityDistributionProps) {
  // Category breakdown from canonical rules
  const availabilityRules = canonicalRules.filter((r) => r.category === "availability").length;
  const resourceRules = canonicalRules.filter((r) => r.category === "resource").length;
  const infraRules = canonicalRules.filter((r) => r.category === "infrastructure").length;

  const totalRules = canonicalRules.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Active Alerts State & Severity */}
      <GlassCard>
        <SectionHeader
          title="Active Alert Severity Breakdown"
          subtitle="Real-time incident severity classification from Prometheus"
        />

        <div className="space-y-4 pt-2">
          {summary.totalActive === 0 ? (
            <div className="p-4 rounded-xl bg-status-healthy/10 border border-status-healthy/20 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-status-healthy/20 text-status-healthy">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-content-primary">
                  100% Nominal Fleet State
                </h4>
                <p className="text-xs text-content-muted mt-0.5">
                  No active Critical or Warning alerts are currently firing across monitored services.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Critical Bar */}
              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="flex items-center gap-1.5 text-status-critical">
                    <AlertCircle className="w-3.5 h-3.5" /> Critical Availability Breaches
                  </span>
                  <span className="text-content-primary font-mono">{summary.criticalCount}</span>
                </div>
                <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-status-critical h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${(summary.criticalCount / Math.max(summary.totalActive, 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Warning Bar */}
              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="flex items-center gap-1.5 text-status-warning">
                    <AlertTriangle className="w-3.5 h-3.5" /> Warning Threshold Breaches
                  </span>
                  <span className="text-content-primary font-mono">{summary.warningCount}</span>
                </div>
                <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-status-warning h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${(summary.warningCount / Math.max(summary.totalActive, 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-border-subtle">
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle/50 text-center">
              <span className="text-[11px] font-medium text-content-muted block">Firing State</span>
              <span className="text-base font-bold text-content-primary font-mono">
                {summary.firingCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle/50 text-center">
              <span className="text-[11px] font-medium text-content-muted block">Pending State</span>
              <span className="text-base font-bold text-content-primary font-mono">
                {summary.pendingCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle/50 text-center">
              <span className="text-[11px] font-medium text-content-muted block">All Nominal</span>
              <span className="text-base font-bold text-status-healthy font-mono">
                {summary.totalActive === 0 ? "YES" : "NO"}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Configured Rules Category Distribution */}
      <GlassCard>
        <SectionHeader
          title="Rule Catalog Distribution"
          subtitle="7 standardized Prometheus alert rules categorized by operational domain"
        />

        <div className="space-y-4 pt-2">
          {/* Availability Category */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-content-secondary flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-status-critical" /> Availability & Health (Blackbox / Scrape)
              </span>
              <span className="text-content-primary font-mono font-semibold">
                {availabilityRules} rules ({Math.round((availabilityRules / totalRules) * 100)}%)
              </span>
            </div>
            <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
              <div
                className="bg-status-critical h-full rounded-full"
                style={{ width: `${(availabilityRules / totalRules) * 100}%` }}
              />
            </div>
          </div>

          {/* Resource Category */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-content-secondary flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-status-warning" /> Resource Saturation (Host / Container)
              </span>
              <span className="text-content-primary font-mono font-semibold">
                {resourceRules} rules ({Math.round((resourceRules / totalRules) * 100)}%)
              </span>
            </div>
            <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
              <div
                className="bg-status-warning h-full rounded-full"
                style={{ width: `${(resourceRules / totalRules) * 100}%` }}
              />
            </div>
          </div>

          {/* Infrastructure Category */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-content-secondary flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-primary" /> Target Scrape Infrastructure
              </span>
              <span className="text-content-primary font-mono font-semibold">
                {infraRules} rule ({Math.round((infraRules / totalRules) * 100)}%)
              </span>
            </div>
            <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${(infraRules / totalRules) * 100}%` }}
              />
            </div>
          </div>

          {/* Catalog Metadata */}
          <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border-subtle flex items-center justify-between text-xs text-content-muted">
            <span className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-primary" />
              Source: <code className="font-mono text-content-secondary">alert_rules.yml</code>
            </span>
            <span className="font-mono font-medium text-content-primary">
              7 Production Rules
            </span>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
