"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/navigation/AppShell";
import { uploadTrack } from "@/lib/libraryApi";
import {
  Music,
  Upload,
  Globe,
  Users,
  Lock,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  X,
  Play,
  Volume2,
} from "lucide-react";

export default function MusicUploadPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);

  const [trackName, setTrackName] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [genre, setGenre] = useState("Pop");
  const [visibility, setVisibility] = useState<"public" | "friends" | "private">("public");

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?next=/music/upload");
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    };
  }, [audioPreviewUrl, coverPreviewUrl]);

  const handleAudioSelect = (file: File) => {
    if (!file.type.startsWith("audio/")) {
      setError("Please select a valid audio file (MP3, WAV, AAC, FLAC, OGG).");
      return;
    }
    setError(null);
    setAudioFile(file);
    if (!trackName) {
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
      setTrackName(nameWithoutExt);
    }
    const url = URL.createObjectURL(file);
    setAudioPreviewUrl(url);
  };

  const handleCoverSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, WebP).");
      return;
    }
    setError(null);
    setCoverFile(file);
    const url = URL.createObjectURL(file);
    setCoverPreviewUrl(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile) {
      setError("Please select an audio file to upload.");
      return;
    }
    if (!trackName.trim()) {
      setError("Please enter a track name.");
      return;
    }

    setUploading(true);
    setError(null);
    setUploadProgress(15);

    try {
      const formData = new FormData();
      formData.append("audio_file", audioFile);
      formData.append("track_name", trackName.trim());
      formData.append("artist", artist.trim() || "Unknown Artist");
      formData.append("album", album.trim());
      formData.append("genre", genre);
      formData.append("visibility", visibility);
      if (coverFile) formData.append("cover_image", coverFile);

      const progressTimer = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 85) {
            clearInterval(progressTimer);
            return 85;
          }
          return prev + 15;
        });
      }, 250);

      await uploadTrack(formData);
      clearInterval(progressTimer);
      setUploadProgress(100);
      setSuccess(true);

      setTimeout(() => {
        router.push("/music/my-uploads");
      }, 1500);
    } catch (err: any) {
      setError(err?.message || "Failed to upload track. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 space-y-6 text-left">
        {/* Breadcrumb */}
        <Link
          href="/music"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B91A3] hover:text-[#171923] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Music</span>
        </Link>

        {/* Card Header */}
        <div className="bg-white rounded-[32px] p-7 sm:p-9 border border-[#E8EBF2] shadow-[0_12px_44px_-10px_rgba(20,30,60,0.06)] space-y-6">
          <div className="flex items-center gap-3.5 border-b border-[#F0F2F7] pb-5">
            <div className="w-12 h-12 rounded-2xl bg-[#F3EEFF] border border-[#E7DCFD] text-[#8B5CF6] flex items-center justify-center shadow-xs">
              <Music className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#171923] tracking-tight">
                Upload Music
              </h1>
              <p className="text-xs text-[#8B91A3] mt-0.5">
                Upload songs, beats, and podcasts for synchronized listening parties
              </p>
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2.5 font-bold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Music uploaded successfully! Redirecting to your library…</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Audio Drop Zone */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#171923]">
                Audio File <span className="text-red-500">*</span>
              </label>

              {audioPreviewUrl ? (
                <div className="rounded-2xl p-5 bg-[#F8F9FD] border border-[#E8EBF2] space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#8B5CF6]/10 text-[#8B5CF6] flex items-center justify-center">
                        <Volume2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#171923]">{audioFile?.name}</div>
                        <div className="text-[10px] text-[#8B91A3]">
                          {(audioFile!.size / (1024 * 1024)).toFixed(2)} MB · Ready for preview
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setAudioFile(null);
                        setAudioPreviewUrl(null);
                      }}
                      className="p-1.5 rounded-full hover:bg-[#E8EBF2] text-[#8B91A3] hover:text-[#171923] transition"
                      title="Remove Audio"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* HTML5 Audio Preview */}
                  <audio src={audioPreviewUrl} controls className="w-full" />
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.[0]) {
                      handleAudioSelect(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => audioInputRef.current?.click()}
                  className="rounded-3xl border-2 border-dashed border-[#D5DAE6] hover:border-[#8B5CF6] bg-[#F8F9FD] hover:bg-[#F3EEFF]/30 p-8 sm:p-12 text-center cursor-pointer transition space-y-3"
                >
                  <div className="w-14 h-14 rounded-2xl bg-white border border-[#E8EBF2] shadow-xs text-[#8B5CF6] flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-[#171923]">
                      Click or drag audio file here
                    </span>
                    <p className="text-xs text-[#8B91A3] mt-1">
                      MP3, WAV, AAC, FLAC, or OGG up to 200 MB
                    </p>
                  </div>
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleAudioSelect(e.target.files[0]);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Track Name & Artist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#171923]">
                  Track Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midnight Summer Chill"
                  value={trackName}
                  onChange={(e) => setTrackName(e.target.value)}
                  className="w-full px-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#8B5CF6] transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#171923]">Artist</label>
                <input
                  type="text"
                  placeholder="e.g. DJ Eclipse"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  className="w-full px-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#8B5CF6] transition"
                />
              </div>
            </div>

            {/* Album & Genre */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#171923]">Album / Collection</label>
                <input
                  type="text"
                  placeholder="e.g. Sunset Horizons Vol. 1"
                  value={album}
                  onChange={(e) => setAlbum(e.target.value)}
                  className="w-full px-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#8B5CF6] transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#171923]">Genre</label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full px-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:outline-none focus:bg-white focus:border-[#8B5CF6] transition"
                >
                  <option value="Pop">Pop</option>
                  <option value="Hip-Hop">Hip-Hop / Rap</option>
                  <option value="Electronic">Electronic / Dance</option>
                  <option value="Rock">Rock</option>
                  <option value="R&B">R&B / Soul</option>
                  <option value="Indie">Indie / Alternative</option>
                  <option value="Lo-Fi">Lo-Fi / Chillhop</option>
                  <option value="Classical">Classical</option>
                  <option value="Jazz">Jazz</option>
                  <option value="Ambient">Ambient</option>
                  <option value="Podcast">Podcast / Voice</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Cover Artwork Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#171923]">Cover Artwork (Optional)</label>
              <div className="flex items-center gap-4">
                {coverPreviewUrl ? (
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden border border-[#E8EBF2] shadow-xs shrink-0">
                    <img
                      src={coverPreviewUrl}
                      alt="Cover"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCoverFile(null);
                        setCoverPreviewUrl(null);
                      }}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="w-24 h-24 rounded-2xl border-2 border-dashed border-[#D5DAE6] hover:border-[#8B5CF6] bg-[#F8F9FD] flex flex-col items-center justify-center gap-1 text-[#8B91A3] hover:text-[#8B5CF6] transition shrink-0"
                  >
                    <ImageIcon className="w-5 h-5" />
                    <span className="text-[10px] font-bold">Add Cover</span>
                  </button>
                )}
                <div className="text-xs text-[#8B91A3]">
                  Square artwork works best for tracks and albums. JPG, PNG, or WebP under 10 MB.
                </div>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleCoverSelect(e.target.files[0]);
                  }}
                />
              </div>
            </div>

            {/* Privacy Controls */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-[#171923]">
                Privacy & Visibility <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Public */}
                <div
                  onClick={() => setVisibility("public")}
                  className={`p-4 rounded-2xl border text-left cursor-pointer transition ${
                    visibility === "public"
                      ? "bg-white border-[#8B5CF6] ring-2 ring-[#8B5CF6]/20 shadow-xs"
                      : "bg-[#F8F9FD] border-[#E8EBF2] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Globe
                      className={`w-4 h-4 ${
                        visibility === "public" ? "text-[#8B5CF6]" : "text-[#8B91A3]"
                      }`}
                    />
                    <span className="text-xs font-bold text-[#171923]">Public</span>
                  </div>
                  <p className="text-[11px] text-[#8B91A3] leading-relaxed">
                    Visible to everyone on MovieFlow. Can be queued in any public room.
                  </p>
                </div>

                {/* Friends */}
                <div
                  onClick={() => setVisibility("friends")}
                  className={`p-4 rounded-2xl border text-left cursor-pointer transition ${
                    visibility === "friends"
                      ? "bg-white border-[#8B5CF6] ring-2 ring-[#8B5CF6]/20 shadow-xs"
                      : "bg-[#F8F9FD] border-[#E8EBF2] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Users
                      className={`w-4 h-4 ${
                        visibility === "friends" ? "text-[#8B5CF6]" : "text-[#8B91A3]"
                      }`}
                    />
                    <span className="text-xs font-bold text-[#171923]">Friends Only</span>
                  </div>
                  <p className="text-[11px] text-[#8B91A3] leading-relaxed">
                    Only accepted mutual friends can discover and listen to this audio.
                  </p>
                </div>

                {/* Private */}
                <div
                  onClick={() => setVisibility("private")}
                  className={`p-4 rounded-2xl border text-left cursor-pointer transition ${
                    visibility === "private"
                      ? "bg-white border-slate-700 ring-2 ring-slate-400/20 shadow-xs"
                      : "bg-[#F8F9FD] border-[#E8EBF2] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Lock
                      className={`w-4 h-4 ${
                        visibility === "private" ? "text-slate-700" : "text-[#8B91A3]"
                      }`}
                    />
                    <span className="text-xs font-bold text-[#171923]">Private</span>
                  </div>
                  <p className="text-[11px] text-[#8B91A3] leading-relaxed">
                    Only you can view and use this audio in your listen sessions.
                  </p>
                </div>
              </div>
            </div>

            {/* Upload Progress */}
            {uploading && (
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs font-bold text-[#171923]">
                  <span>Uploading audio to server…</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E8EBF2] overflow-hidden">
                  <div
                    className="h-full bg-[#8B5CF6] transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="pt-4 border-t border-[#F0F2F7] flex items-center justify-end gap-3">
              <Link
                href="/music"
                className="px-5 py-2.5 rounded-full border border-[#E8EBF2] hover:bg-[#F8F9FD] text-xs font-bold text-[#171923] transition"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={uploading || success || !audioFile}
                className="px-7 py-3 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-[#8B5CF6]/25 transition duration-200 flex items-center gap-2 disabled:opacity-50 select-none"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Publishing Track…</span>
                  </>
                ) : (
                  <span>Publish Music</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}