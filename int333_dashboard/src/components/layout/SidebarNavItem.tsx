"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarNavItemProps {
  href: string;
  label: string;
  icon: LucideIcon;
  collapsed?: boolean;
  badge?: string;
  onClick?: () => void;
}

export function SidebarNavItem({
  href,
  label,
  icon: Icon,
  collapsed = false,
  badge,
  onClick,
}: SidebarNavItemProps) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/" && pathname?.startsWith(href));

  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "group relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150",
        isActive
          ? "bg-primary text-white shadow-apple-subtle"
          : "text-content-secondary hover:text-content-primary hover:bg-surface-subtle",
        collapsed && "justify-center px-2"
      )}
      title={collapsed ? label : undefined}
    >
      <Icon className={cn("w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105", isActive ? "text-white" : "text-content-secondary")} />
      
      {!collapsed && (
        <span className="truncate flex-1 tracking-tight">
          {label}
        </span>
      )}

      {!collapsed && badge && (
        <span
          className={cn(
            "text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border",
            isActive
              ? "bg-white/20 text-white border-white/30"
              : "bg-surface-subtle text-content-muted border-border"
          )}
        >
          {badge}
        </span>
      )}

      {/* Floating tooltip when collapsed */}
      {collapsed && (
        <div className="absolute left-full ml-3 px-2.5 py-1 rounded-lg bg-surface-elevated text-content-primary text-xs font-medium border border-border shadow-apple-card whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity z-50">
          {label}
        </div>
      )}
    </Link>
  );
}
