"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resetPassword } from "@/lib/authApi";
import {
  Lock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token") || "";

  const [token, setToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token.trim()) {
      setError("Reset token is missing. Please check your reset link.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword({
        token: token.trim(),
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Failed to reset password. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px] sm:max-w-[440px]">
      <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-6 text-left">
        {success ? (
          <div className="text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#171923] tracking-tight">
                Password Reset Successfully
              </h1>
              <p className="text-sm text-[#8B91A3]">
                Your password has been updated. You can now sign in with your new credentials.
              </p>
            </div>

            <Link
              href="/login"
              className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#2964EE]/25 transition-all select-none"
            >
              <span>Sign In with New Password</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-[#EEF4FF] border border-[#DCE7FD] shadow-sm flex items-center justify-center mx-auto mb-3.5 text-[#2964EE]">
                <Lock className="w-6 h-6 text-[#2964EE]" />
              </div>
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#171923] tracking-tight">
                Set New Password
              </h1>
              <p className="text-sm text-[#8B91A3] mt-1 font-medium">
                Choose a strong, unique password for your account
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-red-50/80 border border-red-200/80 text-red-600 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!tokenFromUrl && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#171923]">
                    Reset Token
                  </label>
                  <input
                    type="text"
                    placeholder="Enter reset token from email"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full px-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] font-mono placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all"
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#171923]">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-11 pr-11 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8B91A3] hover:text-[#171923] transition-colors p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#171923]">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-sm font-bold shadow-md shadow-[#2964EE]/25 transition-all flex items-center justify-center gap-2 select-none disabled:opacity-50 mt-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <span>Update Password</span>
                )}
              </button>
            </form>

            <div className="text-center pt-1 border-t border-[#E8EBF2]">
              <Link
                href="/login"
                className="text-xs text-[#2964EE] hover:underline font-bold transition-colors"
              >
                Return to Sign In
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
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
        <ResetPasswordContent />
      </Suspense>
    </div>
  );
}
