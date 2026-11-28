"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { updateProfileMe, uploadAvatar, removeAvatar } from "@/lib/authApi";
import { AppShell } from "@/components/navigation/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import {
  Film,
  Music,
  Sparkles,
  AlertCircle,
  ArrowRight,
  Upload,
  Trash2,
  Calendar,
  Check,
} from "lucide-react";

const MOVIE_GENRES = [
  "Action",
  "Sci-Fi",
  "Drama",
  "Comedy",
  "Thriller",
  "Animation",
  "Horror",
  "Romance",
  "Documentary",
  "Mystery",
  "Adventure",
  "Fantasy",
];

const MUSIC_GENRES = [
  "Electronic",
  "Hip-Hop",
  "Pop",
  "Rock",
  "R&B",
  "Jazz",
  "Classical",
  "Ambient",
  "Indie",
  "Alternative",
  "House",
  "Soul",
];

export default function CompleteProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, updateUser, initAuth } = useAuthStore();

  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [removeExistingAvatar, setRemoveExistingAvatar] = useState(false);
  const [selectedMovieGenres, setSelectedMovieGenres] = useState<string[]>([]);
  const [selectedMusicGenres, setSelectedMusicGenres] = useState<string[]>([]);
  const [dateOfBirth, setDateOfBirth] = useState("");

  const [submitting, setSubmitting] = useState(false);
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
      setFullName(user.full_name || "");
      if (user.profile) {
        setBio(user.profile.bio || "");
        setAvatarPreview(user.profile.avatar_url || null);
        setSelectedMovieGenres(user.profile.preferred_movie_genres || []);
        setSelectedMusicGenres(user.profile.preferred_music_genres || []);
        setDateOfBirth(user.profile.date_of_birth || "");
      }
    }
  }, [user, isAuthenticated, isLoading, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB.");
      return;
    }

    setError(null);
    setAvatarFile(file);
    setRemoveExistingAvatar(false);
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    setRemoveExistingAvatar(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const toggleMovieGenre = (genre: string) => {
    setSelectedMovieGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const toggleMusicGenre = (genre: string) => {
    setSelectedMusicGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    setSubmitting(true);
    try {
      if (avatarFile) {
        await uploadAvatar(avatarFile);
      } else if (removeExistingAvatar) {
        await removeAvatar();
      }

      const updatedUser = await updateProfileMe({
        full_name: fullName,
        bio: bio.trim(),
        preferred_movie_genres: selectedMovieGenres,
        preferred_music_genres: selectedMusicGenres,
        date_of_birth: dateOfBirth || null,
      });

      updateUser(updatedUser);
      router.push("/profile");
    } catch (err: any) {
      setError(err.message || "Failed to update profile. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F4FC] text-[#171923]">
        <div className="text-xs text-[#8B91A3]">Loading profile setup...</div>
      </div>
    );
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 w-full space-y-8 text-left">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2964EE]/10 border border-[#2964EE]/20 text-[#2964EE] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Profile Personalization</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#171923]">
            Customize Your Experience
          </h1>
          <p className="text-xs sm:text-sm text-[#8B91A3] max-w-lg mx-auto">
            Upload your profile picture, set your bio, and select your favorite entertainment genres.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Identity & Profile Photo Upload */}
          <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] space-y-6">
            <h2 className="text-sm font-bold text-[#171923] uppercase tracking-wider font-mono">
              1. Profile Picture & Bio
            </h2>

            {/* Photo Upload Area */}
            <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2]">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white shadow-md bg-white flex items-center justify-center shrink-0">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt={fullName || user.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Avatar name={fullName || user.username} size="lg" />
                )}
              </div>

              <div className="flex-1 space-y-2 text-center sm:text-left">
                <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                    id="avatar-upload-input"
                  />
                  <label
                    htmlFor="avatar-upload-input"
                    className="px-4 py-2 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-sm cursor-pointer flex items-center gap-1.5 transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                  </label>

                  {(avatarPreview || user.profile?.avatar_url) && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="px-4 py-2 rounded-full border border-[#E8EBF2] hover:bg-white text-red-600 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#8B91A3]">
                  JPG, PNG, or WebP under 5MB. If removed, your clean neutral initials will be shown.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#171923]">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] text-xs focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all"
                  placeholder="Your Name"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#171923]">Date of Birth (Optional)</label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#8B91A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] text-xs focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#171923]">Bio</label>
                <span className="text-[10px] text-[#8B91A3] font-mono">{bio.length}/500</span>
              </div>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value.slice(0, 500))}
                rows={3}
                placeholder="Tell friends what movies, directors, or music you love..."
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] text-xs focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition-all resize-none"
              />
            </div>
          </div>

          {/* 2. Movie Genres */}
          <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-[#2964EE]" />
                <h2 className="text-sm font-bold text-[#171923] uppercase tracking-wider font-mono">
                  2. Favorite Movie Genres
                </h2>
              </div>
              <span className="text-xs text-[#2964EE] font-semibold font-mono">
                {selectedMovieGenres.length} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {MOVIE_GENRES.map((genre) => {
                const selected = selectedMovieGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleMovieGenre(genre)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                      selected
                        ? "bg-[#2964EE] text-white shadow-sm shadow-[#2964EE]/25 scale-105"
                        : "bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] hover:bg-[#EEF4FF] hover:border-[#2964EE]/30"
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Music Genres */}
          <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[#8B5CF6]" />
                <h2 className="text-sm font-bold text-[#171923] uppercase tracking-wider font-mono">
                  3. Favorite Music Genres
                </h2>
              </div>
              <span className="text-xs text-[#8B5CF6] font-semibold font-mono">
                {selectedMusicGenres.length} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {MUSIC_GENRES.map((genre) => {
                const selected = selectedMusicGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleMusicGenre(genre)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                      selected
                        ? "bg-[#8B5CF6] text-white shadow-sm shadow-[#8B5CF6]/25 scale-105"
                        : "bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] hover:bg-[#F3E8FF] hover:border-[#8B5CF6]/30"
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center gap-2 shadow-md shadow-[#2964EE]/25 disabled:opacity-50 transition-all select-none"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Save Profile</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
