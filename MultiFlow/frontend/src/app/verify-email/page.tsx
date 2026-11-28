"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { verifyEmail, resendVerification } from "@/lib/authApi";
import {
  CheckCircle2,
  AlertCircle,
  Mail,
  ArrowRight,
  RefreshCw,
  Clock,
  Film,
} from "lucide-react";

const RESEND_COOLDOWN = 60;

function isSafeRedirect(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  if (!url.startsWith("/")) return false;
  if (url.startsWith("//")) return false;
  if (url.includes("://")) return false;
  return true;
}

type VerifyState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; message: string }
  | { kind: "expired"; message: string }
  | { kind: "already_used"; message: string }
  | { kind: "invalid"; message: string };

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token");
  const emailFromUrl = searchParams.get("email");
  const nextParam = searchParams.get("next") ?? "";

  const [verifyState, setVerifyState] = useState<VerifyState>({ kind: "idle" });
  const [resendEmail, setResendEmail] = useState(emailFromUrl || "");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (tokenFromUrl) {
      handleVerify(tokenFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenFromUrl]);

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const startCooldown = () => {
    setCooldown(RESEND_COOLDOWN);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          cooldownRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleVerify = async (tokenToUse: string) => {
    if (!tokenToUse.trim()) return;
    setVerifyState({ kind: "loading" });
    try {
      const res = await verifyEmail(tokenToUse.trim());
      setVerifyState({
        kind: "success",
        message: res.message || "Your email address has been verified successfully!",
      });
    } catch (err: any) {
      const msg: string = err.message || "Invalid or expired verification token.";
      const msgLower = msg.toLowerCase();
      if (msgLower.includes("expired")) {
        setVerifyState({ kind: "expired", message: msg });
      } else if (msgLower.includes("already been used") || msgLower.includes("already verified")) {
        setVerifyState({ kind: "already_used", message: msg });
      } else {
        setVerifyState({ kind: "invalid", message: msg });
      }
    }
  };

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim() || cooldown > 0) return;

    setResendLoading(true);
    setResendMsg(null);
    try {
      const res = await resendVerification(resendEmail.trim());
      setResendMsg({
        type: "success",
        text: res.message || "A new verification link has been sent if the email exists.",
      });
      startCooldown();
    } catch (err: any) {
      setResendMsg({
        type: "error",
        text: err.message || "Failed to resend verification email.",
      });
    } finally {
      setResendLoading(false);
    }
  };

  const loginHref = isSafeRedirect(nextParam) ? `/login?next=${encodeURIComponent(nextParam)}` : "/login";

  if (verifyState.kind === "success") {
    return (
      <div className="w-full max-w-[420px] sm:max-w-[440px]">
        <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-6 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-[#171923] tracking-tight">Email Verified!</h1>
            <p className="text-sm text-[#8B91A3]">{verifyState.message}</p>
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

  if (verifyState.kind === "already_used") {
    return (
      <div className="w-full max-w-[420px] sm:max-w-[440px]">
        <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-6 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-[#171923] tracking-tight">Already Verified</h1>
            <p className="text-sm text-[#8B91A3]">
              Your email is already verified. You can sign in to your MovieFlow account.
            </p>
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

  if (verifyState.kind === "expired" || verifyState.kind === "invalid") {
    const isExpired = verifyState.kind === "expired";
    return (
      <div className="w-full max-w-[420px] sm:max-w-[440px]">
        <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-6 text-center">
          <div className={`w-16 h-16 rounded-full ${isExpired ? "bg-amber-50 border border-amber-200 text-amber-600" : "bg-red-50 border border-red-200 text-red-600"} mx-auto flex items-center justify-center`}>
            {isExpired ? <Clock className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-[#171923] tracking-tight">
              {isExpired ? "Link Expired" : "Invalid Link"}
            </h1>
            <p className="text-sm text-[#8B91A3]">
              {isExpired
                ? "This verification link has expired. Enter your email below to request a new link."
                : "This verification link is not valid. Enter your email below to request a fresh link."}
            </p>
          </div>

          {resendMsg && (
            <div
              className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 text-left ${
                resendMsg.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-red-50 border-red-200 text-red-600"
              }`}
            >
              {resendMsg.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{resendMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleResend} className="space-y-3.5 text-left">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#171923]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={resendLoading || cooldown > 0}
              className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#2964EE]/25 disabled:opacity-50 transition-all select-none"
            >
              {resendLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : cooldown > 0 ? (
                <span>Resend in {cooldown}s</span>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>Send New Link</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-2">
            <Link
              href="/login"
              className="text-xs text-[#2964EE] hover:underline font-semibold"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (verifyState.kind === "loading") {
    return (
      <div className="w-full max-w-[420px] sm:max-w-[440px]">
        <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-6 text-center">
          <div className="w-16 h-16 rounded-full bg-[#EEF4FF] border border-[#DCE7FD] text-[#2964EE] mx-auto flex items-center justify-center">
            <RefreshCw className="w-8 h-8 animate-spin" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-[#171923] tracking-tight">Verifying…</h1>
            <p className="text-sm text-[#8B91A3]">Confirming your email address, please wait a moment.</p>
          </div>
        </div>
      </div>
    );
  }

  // Idle state
  return (
    <div className="w-full max-w-[420px] sm:max-w-[440px]">
      <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-6 text-center">
        <div className="w-14 h-14 rounded-full bg-[#EEF4FF] border border-[#DCE7FD] text-[#2964EE] mx-auto flex items-center justify-center">
          <Mail className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold text-[#171923] tracking-tight">Verify Your Email</h1>
          <p className="text-sm text-[#8B91A3]">
            Confirm your email to access synchronized rooms and connect with friends.
          </p>
        </div>

        {resendMsg && (
          <div
            className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 text-left ${
              resendMsg.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-red-50 border-red-200 text-red-600"
            }`}
          >
            {resendMsg.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{resendMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleResend} className="space-y-3.5 text-left">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#171923]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                placeholder="Enter your email address"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={resendLoading || cooldown > 0}
            className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#2964EE]/25 disabled:opacity-50 transition-all select-none"
          >
            {resendLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : cooldown > 0 ? (
              <span>Resend in {cooldown}s</span>
            ) : (
              <>
                <Mail className="w-4 h-4" />
                <span>Send Verification Link</span>
              </>
            )}
          </button>
        </form>

        <div className="pt-1">
          <Link
            href="/login"
            className="text-xs text-[#2964EE] hover:underline font-semibold"
          >
            Already verified? Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center p-4 sm:p-6 overflow-x-hidden relative"
      style={{
        backgroundColor: "#F2F4FC",
        backgroundImage:
          "radial-gradient(at 50% 0%, rgba(41, 100, 238, 0.08) 0%, transparent 60%), radial-gradient(at 100% 100%, rgba(139, 92, 246, 0.05) 0%, transparent 50%), radial-gradient(at 0% 100%, rgba(41, 100, 238, 0.04) 0%, transparent 50%)",
      }}
    >
      <Suspense fallback={<div className="text-sm text-[#8B91A3]">Loading…</div>}>
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}
