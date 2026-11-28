"use client";

import React, { useState } from "react";
import { SidebarNavItem } from "./SidebarNavItem";
import {
  LayoutDashboard,
  Server,
  AppWindow,
  Activity,
  Bell,
  HeartPulse,
  Wrench,
  ShieldAlert,
  BarChart3,
  CheckCircle2,
  Settings,
  ChevronLeft,
  ChevronRight,
  Radio,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export function AppSidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: AppSidebarProps) {
  const primaryNav = [
    { href: "/", label: "Overview", icon: LayoutDashboard },
    { href: "/infrastructure", label: "Infrastructure", icon: Server },
    { href: "/applications", label: "Applications", icon: AppWindow },
    { href: "/monitoring", label: "Monitoring", icon: Activity },
    { href: "/alerts", label: "Alerts", icon: Bell },
  ];

  const autohealNav = [
    { href: "/autoheal", label: "AutoHeal", icon: HeartPulse },
    { href: "/recovery", label: "Recovery Automation", icon: Wrench },
    { href: "/incidents", label: "Incidents", icon: ShieldAlert },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/testing", label: "Testing & Evaluation", icon: CheckCircle2 },
  ];

  const systemNav = [
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className={cn("flex items-center justify-between p-4 border-b border-border", collapsed && "justify-center p-3")}>
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center text-white shadow-apple-subtle shrink-0">
            <Radio className="w-4 h-4" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <h2 className="text-sm font-bold tracking-tight text-content-primary truncate">
                MovieFlow AutoHeal
              </h2>
              <p className="text-[10px] font-semibold tracking-wider uppercase text-content-muted truncate">
                INT333 • Control Center
              </p>
            </div>
          )}
        </div>
        
        {/* Mobile close button */}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-1.5 rounded-lg text-content-secondary hover:text-content-primary hover:bg-surface-subtle"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Core SRE Suite */}
        <div>
          {!collapsed && (
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-content-muted">
              Observability
            </p>
          )}
          <nav className="space-y-1">
            {primaryNav.map((item) => (
              <SidebarNavItem
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                collapsed={collapsed}
                onClick={() => setMobileOpen(false)}
              />
            ))}
          </nav>
        </div>

        {/* AutoHeal Operations */}
        <div>
          {!collapsed && (
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-content-muted">
              AutoHeal & Operations
            </p>
          )}
          <nav className="space-y-1">
            {autohealNav.map((item) => (
              <SidebarNavItem
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                collapsed={collapsed}
                onClick={() => setMobileOpen(false)}
              />
            ))}
          </nav>
        </div>

        {/* System & Configuration */}
        <div>
          {!collapsed && (
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-content-muted">
              Configuration
            </p>
          )}
          <nav className="space-y-1">
            {systemNav.map((item) => (
              <SidebarNavItem
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                collapsed={collapsed}
                onClick={() => setMobileOpen(false)}
              />
            ))}
          </nav>
        </div>
      </div>

      {/* Footer / Collapse Toggle */}
      <div className="p-3 border-t border-border flex items-center justify-between">
        {!collapsed && (
          <div className="text-[11px] text-content-muted px-2">
            <span className="font-semibold text-content-secondary">INT333 Dashboard</span>
            <div>UI Foundation v1.0</div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "p-2 rounded-xl text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors hidden md:flex items-center justify-center",
            collapsed && "w-full"
          )}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={cn(
          "hidden md:block shrink-0 bg-surface border-r border-border transition-all duration-200 z-30",
          collapsed ? "w-16" : "w-64"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 w-72 bg-surface border-r border-border z-50 md:hidden transition-transform duration-200 shadow-apple-card",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
