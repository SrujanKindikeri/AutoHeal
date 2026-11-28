import React from "react";
import Link from "next/link";
import { Film } from "lucide-react";

export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-50 bg-[#F2F4FC]/80 border-b border-[#E2E4EB] backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-full bg-white border border-[#E2E4EB] shadow-sm flex items-center justify-center text-[#2964EE] group-hover:scale-105 transition-transform">
            <Film className="w-4 h-4 text-[#2964EE]" />
          </div>
          <span className="font-bold text-base tracking-tight text-[#111111]">MovieFlow</span>
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="px-4 py-1.5 rounded-full text-xs font-semibold text-[#8B91A3] hover:text-[#111111] transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className="px-4 py-1.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
          >
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
}
