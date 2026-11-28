"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ArrowRight } from "lucide-react";

function isSafeRedirect(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  if (!url.startsWith("/")) return false;
  if (url.startsWith("//")) return false;
  if (url.includes("://")) return false;
  return true;
}

function EmailVerificationSuccessContent() {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "";

  const loginHref = isSafeRedirect(nextParam)
    ? `/login?next=${encodeURIComponent(nextParam)}`
    : "/login";

  return (
    <div className="w-full max-w-[420px] sm:max-w-[440px]">
      <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#171923] tracking-tight">
            Email Verified!
          </h1>
          <p className="text-sm text-[#8B91A3] leading-relaxed">
            Your email address has been confirmed. Your MovieFlow account is active and ready to stream.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#8B91A3] space-y-1.5 text-left font-medium">
          <div className="flex items-center gap-2 text-emerald-600">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Identity confirmed</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-600">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Account activated</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-600">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Ready to watch & listen together</span>
          </div>
        </div>

        <Link
          href={loginHref}
          className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#2964EE]/25 transition-all select-none"
        >
          <span>Continue to Sign In</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

export default function EmailVerificationSuccessPage() {
  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center p-4 sm:p-6 overflow-x-hidden relative"
      style={{
        backgroundColor: "#F2F4FC",
        backgroundImage:
          "radial-gradient(at 50% 0%, rgba(41, 100, 238, 0.08) 0%, transparent 60%), radial-gradient(at 100% 100%, rgba(139, 92, 246, 0.05) 0%, transparent 50%), radial-gradient(at 0% 100%, rgba(41, 100, 238, 0.04) 0%, transparent 50%)",
      }}
    >
      <Suspense fallback={<div className="text-xs text-[#8B91A3]">Loading…</div>}>
        <EmailVerificationSuccessContent />
      </Suspense>
    </div>
  );
}
