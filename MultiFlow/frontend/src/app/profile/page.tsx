"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  getProfileMe,
  updateProfileMe,
  uploadAvatar,
  removeAvatar,
  logoutUser,
} from "@/lib/authApi";
import { AppShell } from "@/components/navigation/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import {
  Film,
  Music,
  User,
  Copy,
  Check,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Calendar,
  Settings,
  Edit3,
  LogOut,
  Upload,
  Trash2,
  Lock,
  Eye,
  Sparkles,
} from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, updateUser, logout, initAuth } = useAuthStore();

  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editFullName, setEditFullName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (user) {
      setEditFullName(user.full_name || "");
      setEditBio(user.profile?.bio || "");
    }
  }, [user, isAuthenticated, isLoading, router]);

  const handleCopyId = () => {
    if (user?.movieflow_id) {
      navigator.clipboard.writeText(user.movieflow_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB.");
      return;
    }

    setError(null);
    setUploadingAvatar(true);
    try {
      const updatedUser = await uploadAvatar(file);
      updateUser(updatedUser);
      setMsg("Profile picture updated successfully.");
    } catch (err: any) {
      setError(err.message || "Failed to upload profile picture.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setError(null);
    setUploadingAvatar(true);
    try {
      const updatedUser = await removeAvatar();
      updateUser(updatedUser);
      setMsg("Profile picture removed. Showing neutral initials avatar.");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err: any) {
      setError(err.message || "Failed to remove profile picture.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      const updated = await updateProfileMe({
        full_name: editFullName,
        bio: editBio,
      });
      updateUser(updated);
      setEditing(false);
      setMsg("Profile information updated successfully.");
    } catch (err: any) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore
    }
    logout();
    router.push("/login");
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F4FC] text-[#171923]">
        <div className="text-xs text-[#8B91A3]">Loading profile...</div>
      </div>
    );
  }

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 w-full space-y-8 text-left">
        {/* Banner Card */}
        <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] relative">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            {/* Avatar with Upload & Remove Actions */}
            <div className="relative group shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-[#E8EBF2] shadow-md bg-white flex items-center justify-center">
                {user.profile?.avatar_url ? (
                  <img
                    src={user.profile.avatar_url}
                    alt={user.full_name || user.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Avatar name={user.full_name || user.username} size="xl" />
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
                id="profile-avatar-input"
              />
              <label
                htmlFor="profile-avatar-input"
                className="absolute bottom-0 right-0 p-2 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white shadow-md cursor-pointer transition-transform hover:scale-110"
                title="Upload Photo (JPG, PNG, WebP)"
              >
                <Upload className="w-3.5 h-3.5" />
              </label>
            </div>

            {/* Profile Info */}
            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171923] tracking-tight flex items-center justify-center sm:justify-start gap-2">
                    <span>{user.full_name || user.username}</span>
                    {user.is_email_verified && (
                      <span title="Verified Account">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      </span>
                    )}
                  </h1>
                  <div className="text-xs text-[#8B91A3] font-mono mt-0.5">@{user.username}</div>
                </div>

                <div className="flex items-center gap-2 justify-center sm:justify-end">
                  {user.profile?.avatar_url && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={uploadingAvatar}
                      className="px-3.5 py-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1.5 transition"
                      title="Remove profile picture"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Photo</span>
                    </button>
                  )}

                  <button
                    onClick={() => setEditing(!editing)}
                    className="px-3.5 py-1.5 rounded-full border border-[#E8EBF2] bg-[#F8F9FD] hover:bg-[#EBF0FC] text-[#171923] text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#2964EE]" />
                    <span>{editing ? "Cancel" : "Edit Profile"}</span>
                  </button>

                  <Link
                    href="/settings/account"
                    className="p-2 rounded-full border border-[#E8EBF2] bg-[#F8F9FD] hover:bg-[#EBF0FC] text-[#8B91A3] hover:text-[#171923] transition"
                    title="Account Settings"
                  >
                    <Settings className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* MovieFlow ID Badge (Immutable & Copyable) */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2]">
                <span className="text-[10px] uppercase font-mono text-[#8B91A3] tracking-wider">
                  MovieFlow ID:
                </span>
                <span className="text-xs font-mono font-bold text-[#2964EE]">
                  {user.movieflow_id}
                </span>
                <button
                  onClick={handleCopyId}
                  className="p-1 rounded-full hover:bg-white text-[#8B91A3] hover:text-[#171923] transition-colors"
                  title="Copy MovieFlow ID"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Bio */}
              <p className="text-xs sm:text-sm text-[#171923] leading-relaxed max-w-2xl">
                {user.profile?.bio || (
                  <span className="italic text-[#8B91A3]">
                    No bio added yet. Click &quot;Edit Profile&quot; to share your taste in cinema and music.
                  </span>
                )}
              </p>

              {/* Metadata */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-[11px] text-[#8B91A3] pt-1 font-mono">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Member since {new Date(user.created_at).toLocaleDateString()}
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {user.is_email_verified ? "Email Verified" : "Unverified"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Notifications & Error alerts */}
        {msg && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{msg}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Inline Edit Form */}
        {editing && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] space-y-4"
          >
            <h3 className="text-sm font-bold text-[#171923]">Edit Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#171923]">Full Name</label>
                <input
                  type="text"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] text-xs focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#171923]">
                  Permanent MovieFlow ID
                </label>
                <input
                  type="text"
                  value={user.movieflow_id}
                  disabled
                  className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-[#8B91A3] text-xs font-mono cursor-not-allowed select-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#171923]">Bio</label>
              <textarea
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                rows={3}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] text-xs focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 rounded-full border border-[#E8EBF2] text-xs font-semibold text-[#8B91A3] hover:text-[#171923] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}

        {/* Interests Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Movie Interests */}
          <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-[#2964EE]" />
                <h3 className="font-bold text-[#171923] text-sm">Movie Interests</h3>
              </div>
              <Link href="/complete-profile" className="text-xs text-[#2964EE] font-semibold hover:underline">
                Customize
              </Link>
            </div>

            {user.profile?.preferred_movie_genres && user.profile.preferred_movie_genres.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {user.profile.preferred_movie_genres.map((genre) => (
                  <span
                    key={genre}
                    className="px-3 py-1.5 rounded-full bg-[#2964EE]/10 border border-[#2964EE]/20 text-[#2964EE] text-xs font-semibold"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#8B91A3]">No movie genres selected yet.</p>
            )}
          </div>

          {/* Music Interests */}
          <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="w-5 h-5 text-[#8B5CF6]" />
                <h3 className="font-bold text-[#171923] text-sm">Music Interests</h3>
              </div>
              <Link href="/complete-profile" className="text-xs text-[#8B5CF6] font-semibold hover:underline">
                Customize
              </Link>
            </div>

            {user.profile?.preferred_music_genres && user.profile.preferred_music_genres.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {user.profile.preferred_music_genres.map((genre) => (
                  <span
                    key={genre}
                    className="px-3 py-1.5 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/20 text-[#8B5CF6] text-xs font-semibold"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#8B91A3]">No music genres selected yet.</p>
            )}
          </div>
        </div>

        {/* Quick Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <Link
            href="/settings/account"
            className="p-5 rounded-[24px] bg-white border border-[#E8EBF2] shadow-sm hover:border-[#2964EE]/40 transition space-y-2 text-left"
          >
            <Lock className="w-5 h-5 text-[#2964EE]" />
            <div className="font-bold text-[#171923] text-sm">Security & Password</div>
            <p className="text-xs text-[#8B91A3]">Update your password and manage active tokens.</p>
          </Link>

          <Link
            href="/history"
            className="p-5 rounded-[24px] bg-white border border-[#E8EBF2] shadow-sm hover:border-[#2964EE]/40 transition space-y-2 text-left"
          >
            <Eye className="w-5 h-5 text-emerald-600" />
            <div className="font-bold text-[#171923] text-sm">Watch History</div>
            <p className="text-xs text-[#8B91A3]">Review your playback history and resume watching.</p>
          </Link>

          <button
            onClick={handleLogout}
            className="p-5 rounded-[24px] bg-white border border-[#E8EBF2] shadow-sm hover:border-red-300 hover:bg-red-50/20 transition space-y-2 text-left"
          >
            <LogOut className="w-5 h-5 text-red-600" />
            <div className="font-bold text-red-600 text-sm">Sign Out</div>
            <p className="text-xs text-[#8B91A3]">Safely log out of your MovieFlow account.</p>
          </button>
        </div>
      </div>
    </AppShell>
  );
}
