"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Menu, Activity, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface AppHeaderProps {
  onMenuClick: () => void;
}

export function AppHeader({ onMenuClick }: AppHeaderProps) {
  const pathname = usePathname();

  const getPageTitle = (path: string) => {
    switch (path) {
      case "/":
        return "Overview";
      case "/infrastructure":
        return "Infrastructure";
      case "/applications":
        return "Applications";
      case "/monitoring":
        return "Monitoring";
      case "/alerts":
        return "Alerts";
      case "/autoheal":
        return "AutoHeal Engine";
      case "/recovery":
        return "Recovery Automation";
      case "/incidents":
        return "Incident Registry";
      case "/analytics":
        return "Analytics & SRE";
      case "/testing":
        return "Testing & Evaluation";
      case "/settings":
        return "Settings";
      default:
        return "Dashboard";
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-surface/80 backdrop-blur-xl border-b border-border px-4 md:px-8 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-xl text-content-secondary hover:text-content-primary hover:bg-surface-subtle"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs text-content-muted">
          <span className="hidden sm:inline">MovieFlow AutoHeal</span>
          <span className="hidden sm:inline">/</span>
          <span className="font-semibold text-content-primary">
            {getPageTitle(pathname)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Observability Mode Badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-subtle border border-border text-xs text-content-secondary">
          <Activity className="w-3.5 h-3.5 text-primary" />
          <span className="font-medium">Monitoring</span>
          <span className="text-[10px] text-content-muted uppercase tracking-wider pl-1 border-l border-border">
            Phase 2
          </span>
        </div>

        {/* Integration Status Label */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-info/10 border border-status-info/20 text-xs text-status-info">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span className="font-medium">UI Foundation</span>
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />
      </div>
    </header>
  );
}
