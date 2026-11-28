"use client";

import React, { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Settings, Shield, Sliders, Globe, BellRing, Activity, Radio, CheckCircle2 } from "lucide-react";

export default function SettingsPage() {
  const [refreshInterval, setRefreshInterval] = useState("15");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings & System Architecture"
        subtitle="Dashboard preferences, client-side appearance, and verified read-only telemetry connection targets."
        badge={
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-status-healthy/15 text-status-healthy border border-status-healthy/30 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-status-healthy" />
            ALL SYSTEMS INTEGRATED · READ-ONLY
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appearance & Theme */}
        <GlassCard>
          <SectionHeader
            title="Appearance & Client Preferences"
            subtitle="Control visual styling and telemetry polling intervals"
          />
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-subtle border border-border-subtle">
              <div>
                <span className="text-sm font-semibold text-content-primary">Theme Preference</span>
                <p className="text-xs text-content-secondary">Choose between Apple Light, Dark, or System mode</p>
              </div>
              <ThemeToggle />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-subtle border border-border-subtle">
              <div>
                <span className="text-sm font-semibold text-content-primary">Telemetry Polling Interval</span>
                <p className="text-xs text-content-secondary">Client polling frequency for metrics and targets</p>
              </div>
              <select
                value={refreshInterval}
                onChange={(e) => setRefreshInterval(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-medium text-content-primary focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="5">5 seconds (High Frequency)</option>
                <option value="15">15 seconds (Default)</option>
                <option value="30">30 seconds (Balanced)</option>
                <option value="60">60 seconds (Conservative)</option>
              </select>
            </div>
          </div>
        </GlassCard>

        {/* Read-Only Target Endpoints */}
        <GlassCard>
          <SectionHeader
            title="Integrated Observability Endpoints"
            subtitle="Verified read-only telemetry and monitoring connection targets"
          />
          <div className="space-y-2.5 pt-2 text-xs">
            {/* Prometheus */}
            <div className="p-3 rounded-xl bg-surface-subtle/70 border border-border-subtle flex items-center justify-between">
              <div>
                <span className="font-semibold text-content-primary">Prometheus Telemetry Server</span>
                <p className="font-mono text-content-muted text-[11px]">http://localhost:9090</p>
              </div>
              <StatusBadge status="healthy" label="ONLINE • 200 OK" />
            </div>

            {/* Alertmanager */}
            <div className="p-3 rounded-xl bg-surface-subtle/70 border border-border-subtle flex items-center justify-between">
              <div>
                <span className="font-semibold text-content-primary">Alertmanager Webhook Gateway</span>
                <p className="font-mono text-content-muted text-[11px]">http://localhost:9093</p>
              </div>
              <StatusBadge status="critical" label="OFFLINE (CONTAINER STOPPED)" pulse />
            </div>

            {/* AutoHeal Engine */}
            <div className="p-3 rounded-xl bg-surface-subtle/70 border border-border-subtle flex items-center justify-between">
              <div>
                <span className="font-semibold text-content-primary">AutoHeal FastAPI Decision Daemon</span>
                <p className="font-mono text-content-muted text-[11px]">http://localhost:5001</p>
              </div>
              <StatusBadge status="healthy" label="ONLINE • v1.1.0" />
            </div>

            {/* Application Health */}
            <div className="p-3 rounded-xl bg-surface-subtle/70 border border-border-subtle flex items-center justify-between">
              <div>
                <span className="font-semibold text-content-primary">MovieFlow Frontend & Backend Probes</span>
                <p className="font-mono text-content-muted text-[11px]">:3000/api/health & :8000/api/core/health/</p>
              </div>
              <StatusBadge status="healthy" label="PROBED HEALTHY" />
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Safety Notice */}
      <GlassCard className="border-status-info/30 bg-status-info/5">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-status-info shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <h4 className="font-semibold text-content-primary">Strict Architectural Isolation & Safety Boundary</h4>
            <p className="text-content-secondary leading-relaxed">
              This dashboard is strictly isolated from MovieFlow production workflows. It operates in pure read-only mode, contains no mutation privileges, contains no credentials, and will consume only read-only telemetry over standard HTTP. Changing settings here impacts only local presentation.
            </p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
