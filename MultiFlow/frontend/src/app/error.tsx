"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to console for debugging
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#F2F4FC]">
      <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-8 max-w-md w-full shadow-lg text-center space-y-6">
        <div className="w-14 h-14 rounded-full bg-red-50 border border-red-200 text-red-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#171923]">Something went wrong</h2>
          <p className="text-sm text-[#8B91A3] leading-relaxed">
            {error?.message || "An unexpected error occurred while loading this page."}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            onClick={() => reset()}
            className="flex-1 py-3 px-5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Try again
          </button>
          <Link
            href="/login"
            className="flex-1 py-3 px-5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] hover:bg-[#EEF2F6] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4" />
            Return to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
