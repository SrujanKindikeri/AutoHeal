"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { loginUser } from "@/lib/authApi";
import { useAuthStore } from "@/store/authStore";
import {
  Film,
  Lock,
  Mail,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";

function isSafeRedirect(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  if (!url.startsWith("/")) return false;
  if (url.startsWith("//")) return false;
  if (url.includes("://")) return false;
  return true;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "";
  const initialIdentifier = searchParams.get("identifier") ?? "";
  const setAuth = useAuthStore((state) => state.setAuth);

  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUnverifiedEmail(null);

    if (!identifier.trim() || !password) {
      setError("Please enter your email or username and password.");
      return;
    }

    setLoading(true);
    try {
      const response = await loginUser({
        identifier: identifier.trim(),
        password,
      });

      setAuth(response.user, response.access, response.refresh);

      const destination = isSafeRedirect(nextParam) ? nextParam : "/";
      window.location.href = destination;
    } catch (err: any) {
      if (err.data?.code === "ACCOUNT_UNVERIFIED") {
        setUnverifiedEmail(err.data.email || identifier);
        setError(err.data?.error || "Please verify your email address before logging in.");
      } else {
        setError(err.message || "Invalid credentials. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px] sm:max-w-[440px]">
      <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-6 text-left">
        {/* 1. MovieFlow logo/icon in a circular soft-blue container */}
        <div className="text-center">
          <div className="w-14 h-14 rounded-full bg-[#EEF4FF] border border-[#DCE7FD] shadow-sm flex items-center justify-center mx-auto mb-3.5 text-[#2964EE]">
            <Film className="w-6 h-6 text-[#2964EE]" />
          </div>

          {/* 2. Heading */}
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#171923] tracking-tight">
            Welcome back
          </h1>

          {/* 3. Subtitle */}
          <p className="text-sm text-[#8B91A3] mt-1 font-medium">
            Sign in to continue to MovieFlow
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50/80 border border-red-200/80 text-red-600 text-xs flex flex-col gap-1.5">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
            {unverifiedEmail && (
              <Link
                href={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                className="ml-6 text-xs text-[#2964EE] hover:underline font-bold"
              >
                Resend verification email &rarr;
              </Link>
            )}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 4. Email label and input with email icon */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#171923]">
              Email or Username
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="name@example.com or username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                className="w-full pl-11 pr-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all duration-200"
                required
              />
            </div>
          </div>

          {/* 5, 6, 7. Password label, lock icon, show/hide icon, forgot password link */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#171923]">
                Password
              </label>
              {/* 7. Forgot password link aligned right */}
              <Link
                href="/forgot-password"
                className="text-xs text-[#2964EE] hover:text-[#1D4ED8] hover:underline font-semibold transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full pl-11 pr-11 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all duration-200"
                required
              />
              {/* 6. Password show/hide icon */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8B91A3] hover:text-[#171923] transition-colors p-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 8. Full-width blue Sign in button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-sm font-bold shadow-md shadow-[#2964EE]/25 transition-all duration-200 flex items-center justify-center gap-2 select-none disabled:opacity-50 mt-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <span>Sign in</span>
            )}
          </button>
        </form>

        {/* 9. Divider with "OR" in the center */}
        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#E8EBF2]" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 text-[#8B91A3] font-semibold tracking-wider">
              OR
            </span>
          </div>
        </div>

        {/* 10. Bottom text: Don't have an account? Sign up */}
        <div className="text-center pt-0.5">
          <p className="text-sm text-[#8B91A3]">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="text-[#2964EE] hover:text-[#1D4ED8] hover:underline font-bold transition-colors"
            >
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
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
        <LoginContent />
      </Suspense>
    </div>
  );
}
