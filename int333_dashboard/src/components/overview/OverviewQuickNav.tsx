"use client";

import React from "react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  Server,
  AppWindow,
  Activity,
  Bell,
  HeartPulse,
  Wrench,
  ShieldAlert,
  BarChart3,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";

interface NavShortcut {
  title: string;
  href: string;
  description: string;
  badge: string;
  icon: React.ElementType;
}

const SHORTCUTS: NavShortcut[] = [
  {
    title: "Infrastructure",
    href: "/infrastructure",
    description: "Host Docker daemon & 11 container runtimes",
    badge: "11 Containers",
    icon: Server,
  },
  {
    title: "Applications",
    href: "/applications",
    description: "MovieFlow Frontend, Backend, Postgres & Redis",
    badge: "4 App Services",
    icon: AppWindow,
  },
  {
    title: "Monitoring",
    href: "/monitoring",
    description: "Prometheus scrape targets & TSDB telemetry",
    badge: "8 Targets",
    icon: Activity,
  },
  {
    title: "Alerts",
    href: "/alerts",
    description: "Alertmanager active alerts & alert rule matrix",
    badge: "2 Active",
    icon: Bell,
  },
  {
    title: "AutoHeal",
    href: "/autoheal",
    description: "Supervisor engine, rule catalog & cooldown limits",
    badge: "Dry-Run",
    icon: HeartPulse,
  },
  {
    title: "Recovery Automation",
    href: "/recovery",
    description: "Ansible playbooks, safe remediation & audits",
    badge: "Disabled",
    icon: Wrench,
  },
  {
    title: "Incidents",
    href: "/incidents",
    description: "Historical incident ledger & remediation traces",
    badge: "4 Events",
    icon: ShieldAlert,
  },
  {
    title: "Analytics",
    href: "/analytics",
    description: "SRE observability, MTTR trends & availability",
    badge: "99.9% SLO",
    icon: BarChart3,
  },
  {
    title: "Testing & Evaluation",
    href: "/testing",
    description: "Chaos validation scenarios & evaluation suite",
    badge: "Evaluation",
    icon: CheckCircle2,
  },
];

export function OverviewQuickNav() {
  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <div>
          <h3 className="text-base font-bold tracking-tight text-content-primary">
            Quick Navigation & Platform Modules
          </h3>
          <p className="text-xs text-content-secondary mt-0.5">
            Direct shortcuts to all 9 specialized MovieFlow AutoHeal sub-dashboards.
          </p>
        </div>
        <span className="text-[11px] font-medium text-content-muted">
          9 Modules Available
        </span>
      </div>

      {/* Grid of 9 Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {SHORTCUTS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group relative rounded-xl border border-border bg-surface/50 hover:bg-surface p-4 transition-all duration-200 hover:shadow-apple-subtle hover:border-primary/40 hover:-translate-y-0.5 flex flex-col justify-between space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-surface-subtle text-content-secondary border border-border-subtle group-hover:bg-primary-subtle group-hover:text-primary transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors flex items-center gap-1">
                      {item.title}
                    </h4>
                    <span className="text-[10px] text-content-muted">
                      {item.badge}
                    </span>
                  </div>
                </div>

                <div className="p-1 rounded-full text-content-muted group-hover:text-primary group-hover:bg-primary-subtle transition-all">
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>

              <p className="text-xs text-content-secondary line-clamp-2">
                {item.description}
              </p>
            </Link>
          );
        })}
      </div>
    </GlassCard>
  );
}
