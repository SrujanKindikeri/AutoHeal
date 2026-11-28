"use client";

import React, { useState } from "react";
import Link from "next/link";
import { forgotPassword } from "@/lib/authApi";
import {
  Lock,
  Mail,
  AlertCircle,
  ArrowLeft,
  Loader2,
} from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setError(null);
    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Failed to submit request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center p-4 sm:p-6 overflow-x-hidden relative"
      style={{
        backgroundColor: "#F2F4FC",
        backgroundImage:
          "radial-gradient(at 50% 0%, rgba(41, 100, 238, 0.08) 0%, transparent 60%), radial-gradient(at 100% 100%, rgba(139, 92, 246, 0.05) 0%, transparent 50%), radial-gradient(at 0% 100%, rgba(41, 100, 238, 0.04) 0%, transparent 50%)",
      }}
    >
      <div className="w-full max-w-[420px] sm:max-w-[440px]">
        <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-6 text-left">
          {submitted ? (
            <div className="text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-[#EEF4FF] border border-[#DCE7FD] text-[#2964EE] mx-auto flex items-center justify-center">
                <Mail className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h1 className="text-2xl font-extrabold text-[#171923] tracking-tight">Check your Email</h1>
                <p className="text-sm text-[#8B91A3]">
                  If an account with <strong className="text-[#171923]">{email}</strong> exists,
                  password reset instructions have been sent.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#8B91A3] text-left space-y-1.5">
                <div>• Password reset links expire after 1 hour.</div>
                <div>• Check your spam or junk folder if you do not receive the email.</div>
              </div>

              <Link
                href="/login"
                className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#2964EE]/25 transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Sign In</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center">
                <div className="w-14 h-14 rounded-full bg-[#EEF4FF] border border-[#DCE7FD] shadow-sm flex items-center justify-center mx-auto mb-3.5 text-[#2964EE]">
                  <Lock className="w-6 h-6 text-[#2964EE]" />
                </div>
                <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#171923] tracking-tight">
                  Reset Password
                </h1>
                <p className="text-sm text-[#8B91A3] mt-1 font-medium">
                  Enter your email address and we&apos;ll send you a recovery link
                </p>
              </div>

              {error && (
                <div className="p-3.5 rounded-2xl bg-red-50/80 border border-red-200/80 text-red-600 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5 text-left">
                  <label className="block text-xs font-semibold text-[#171923]">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all duration-200"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-sm font-bold shadow-md shadow-[#2964EE]/25 transition-all duration-200 flex items-center justify-center gap-2 select-none disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <span>Send Reset Link</span>
                  )}
                </button>
              </form>

              <div className="text-center pt-1 border-t border-[#E8EBF2]">
                <Link
                  href="/login"
                  className="text-xs text-[#2964EE] hover:text-[#1D4ED8] hover:underline font-bold transition-colors inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
