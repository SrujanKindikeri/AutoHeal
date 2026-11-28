import React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  badgeText?: string;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  badgeText = "INTEGRATION PENDING",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-8 text-center rounded-apple-card border border-dashed border-border bg-surface-subtle/50",
        className
      )}
    >
      {Icon && (
        <div className="p-3 mb-3 rounded-2xl bg-surface border border-border shadow-apple-subtle text-content-secondary">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <span className="mb-2 text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-primary-subtle text-primary border border-primary/20">
        {badgeText}
      </span>
      <h3 className="text-sm font-semibold text-content-primary">{title}</h3>
      <p className="max-w-sm mt-1 text-xs text-content-muted">{description}</p>
    </div>
  );
}
