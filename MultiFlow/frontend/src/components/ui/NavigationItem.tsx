"use client";

import React from "react";
import Link from "next/link";

export interface NavigationItemProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  isActive?: boolean;
  badge?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export const NavigationItem: React.FC<NavigationItemProps> = ({
  href,
  label,
  icon,
  isActive = false,
  badge,
  onClick,
  className = "",
}) => {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={`group flex items-center justify-between px-3.5 py-2.5 min-h-[42px] rounded-2xl text-body-sm transition-all duration-200 select-none ${
        isActive
          ? "bg-[#2964EE]/10 text-[#2964EE] font-bold shadow-sm"
          : "text-[#8B91A3] hover:text-[#171923] hover:bg-[#F4F6FC] font-medium"
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
            isActive ? "text-[#2964EE]" : "text-[#8B91A3] group-hover:text-[#171923]"
          }`}
        >
          {icon}
        </span>
        <span className="truncate text-xs tracking-tight">{label}</span>
      </div>

      {badge && (
        <span
          className={`shrink-0 ml-2 text-[10px] px-2 py-0.5 rounded-full font-mono ${
            isActive
              ? "bg-[#2964EE] text-white font-bold"
              : "bg-[#F0F2F7] text-[#8B91A3] font-medium"
          }`}
        >
          {badge}
        </span>
      )}
    </Link>
  );
};
