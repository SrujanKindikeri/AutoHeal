"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { registerUser } from "@/lib/authApi";
import { useAuthStore } from "@/store/authStore";
import {
  Film,
  Lock,
  Mail,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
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

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "";
  const setAuth = useAuthStore((state) => state.setAuth);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredUser, setRegisteredUser] = useState<{
    email: string;
    username: string;
    movieflow_id: string;
  } | null>(null);

  const hasMinLength = formData.password.length >= 8;
  const hasLetters = /[a-zA-Z]/.test(formData.password);
  const hasNumbers = /[0-9]/.test(formData.password);
  const passwordsMatch =
    formData.password.length > 0 && formData.password === formData.confirmPassword;
  const isStrong = hasMinLength && hasLetters && hasNumbers;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!formData.email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    const usernameClean = formData.username.trim();
    if (!usernameClean) {
      setError("Please choose a username.");
      return;
    }
    if (usernameClean.length < 3) {
      setError("Username must be at least 3 characters long.");
      return;
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(usernameClean)) {
      setError("Username may only contain letters, numbers, underscores (_), dots (.), and hyphens (-). Special characters like '!' are not allowed.");
      return;
    }
    if (!isStrong) {
      setError("Password must be at least 8 characters long and contain both letters and numbers.");
      return;
    }
    if (!passwordsMatch) {
      setError("Passwords do not match.");
      return;
    }
    if (!formData.termsAccepted) {
      setError("You must accept the terms and privacy conditions.");
      return;
    }

    setLoading(true);
    try {
      const response = await registerUser({
        full_name: formData.fullName,
        email: formData.email,
        username: formData.username,
        password: formData.password,
        confirm_password: formData.confirmPassword,
        terms_accepted: formData.termsAccepted,
      });

      // If backend issued tokens (seamless direct auth), authenticate immediately and redirect
      if (response.access && response.refresh) {
        setAuth(response.user, response.access, response.refresh);
        const destination = isSafeRedirect(nextParam) ? nextParam : "/";
        window.location.href = destination;
        return;
      }

      setRegisteredUser({
        email: response.user.email,
        username: response.user.username,
        movieflow_id: response.user.movieflow_id,
      });
    } catch (err: any) {
      setError(err.message || "Failed to create account. Please check your details.");
    } finally {
      setLoading(false);
    }
  };

  const verifyHref = (() => {
    const base = `/verify-email?email=${encodeURIComponent(registeredUser?.email ?? "")}`;
    if (nextParam) return `${base}&next=${encodeURIComponent(nextParam)}`;
    return base;
  })();

  return (
    <div className="w-full max-w-[440px]">
      {registeredUser ? (
        <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold text-[#171923] tracking-tight">
              Welcome to MovieFlow
            </h2>
            <p className="text-sm text-[#8B91A3] leading-relaxed">
              Your account has been created. Please check your email and verify your email address before logging in.
            </p>
            <div className="text-sm font-semibold text-[#171923] bg-[#F8F9FD] py-2 px-3 rounded-xl border border-[#E8EBF2] inline-block font-mono mt-1">
              {registeredUser.email}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-left space-y-1">
            <div className="text-[11px] font-mono uppercase text-[#8B91A3] tracking-wider">
              Permanent MovieFlow ID
            </div>
            <div className="text-xl font-bold text-[#2964EE] font-mono tracking-wider">
              {registeredUser.movieflow_id}
            </div>
            <div className="text-xs text-[#8B91A3]">
              Friends can discover and invite you to synchronized rooms with this ID.
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <Link
              href={verifyHref}
              className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#2964EE]/25 transition-all"
            >
              <span>Verify Email Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/login"
              className="w-full py-3 rounded-full border border-[#E8EBF2] hover:bg-[#F8F9FD] text-[#171923] text-sm font-semibold flex items-center justify-center gap-2 transition-all"
            >
              <span>Go to Sign In</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E8EBF2] rounded-[32px] p-7 sm:p-9 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.08),0_4px_16px_-4px_rgba(20,30,60,0.03)] space-y-5 text-left">
          {/* Brand Icon & Heading */}
          <div className="text-center">
            <div className="w-14 h-14 rounded-full bg-[#EEF4FF] border border-[#DCE7FD] shadow-sm flex items-center justify-center mx-auto mb-3.5 text-[#2964EE]">
              <Film className="w-6 h-6 text-[#2964EE]" />
            </div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#171923] tracking-tight">
              Create your account
            </h1>
            <p className="text-sm text-[#8B91A3] mt-1 font-medium">
              Join MovieFlow and discover your next favorite movie
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="p-3.5 rounded-2xl bg-red-50/80 border border-red-200/80 text-red-600 text-xs flex flex-col gap-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
              {(error.toLowerCase().includes("already exists") ||
                error.toLowerCase().includes("already taken") ||
                error.toLowerCase().includes("taken")) && (
                <div className="pt-1.5 border-t border-red-200/60 flex items-center justify-between text-xs">
                  <span className="text-[#171923] font-medium">Already registered?</span>
                  <Link
                    href={`/login${formData.username || formData.email ? `?identifier=${encodeURIComponent(formData.username || formData.email)}` : ""}`}
                    className="text-[#2964EE] font-bold hover:underline inline-flex items-center gap-1"
                  >
                    Sign in with this account &rarr;
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#171923]">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Jane Doe"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all duration-200"
                  required
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#171923]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  placeholder="jane@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all duration-200"
                  required
                />
              </div>
            </div>

            {/* Username */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#171923]">
                Username
              </label>
              <div className="relative">
                <span className="text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 text-xs font-mono select-none">@</span>
                <input
                  type="text"
                  placeholder="janedoe"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full pl-9 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all duration-200"
                  required
                />
              </div>
              {formData.username.length > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-0.5 text-[11px]">
                  {/^[a-zA-Z0-9_.-]{3,}$/.test(formData.username.trim()) ? (
                    <span className="text-emerald-600 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3 h-3" /> Valid username format
                    </span>
                  ) : (
                    <span className="text-amber-600 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3 h-3" /> Letters, numbers, _, ., - only (no &apos;!&apos; or spaces)
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#171923]">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full pl-11 pr-11 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all duration-200"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8B91A3] hover:text-[#171923] transition-colors p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {formData.password.length > 0 && (
                <div className="pt-0.5 flex items-center gap-3 text-[10px] text-[#8B91A3] font-mono">
                  <span className={hasMinLength ? "text-emerald-600 font-semibold" : ""}>• 8+ chars</span>
                  <span className={hasLetters ? "text-emerald-600 font-semibold" : ""}>• Letters</span>
                  <span className={hasNumbers ? "text-emerald-600 font-semibold" : ""}>• Numbers</span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#171923]">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, confirmPassword: e.target.value })
                  }
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all duration-200"
                  required
                />
              </div>
            </div>

            {/* Terms checkbox */}
            <div className="flex items-start gap-2.5 pt-1">
              <input
                type="checkbox"
                id="terms"
                checked={formData.termsAccepted}
                onChange={(e) =>
                  setFormData({ ...formData, termsAccepted: e.target.checked })
                }
                className="mt-0.5 rounded border-[#E8EBF2] text-[#2964EE] focus:ring-0"
                required
              />
              <label htmlFor="terms" className="text-xs text-[#8B91A3] leading-tight text-left cursor-pointer select-none">
                I agree to the MovieFlow Terms of Service and Privacy Policy.
              </label>
            </div>

            {/* Blue Pill Create Account Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-sm font-bold shadow-md shadow-[#2964EE]/25 transition-all duration-200 flex items-center justify-center gap-2 select-none disabled:opacity-50 mt-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <span>Create account</span>
              )}
            </button>
          </form>

          {/* Divider with "OR" */}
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

          {/* Bottom Switch Link */}
          <div className="text-center pt-0.5">
            <p className="text-sm text-[#8B91A3]">
              Already have an account?{" "}
              <Link href="/login" className="text-[#2964EE] hover:text-[#1D4ED8] hover:underline font-bold transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RegisterPage() {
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
        <RegisterContent />
      </Suspense>
    </div>
  );
}
