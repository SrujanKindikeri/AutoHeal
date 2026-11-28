"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/navigation/AppShell";
import { uploadMovie } from "@/lib/libraryApi";
import {
  Film,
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
} from "lucide-react";

export default function VideoUploadPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("Action");
  const [releaseYear, setReleaseYear] = useState(new Date().getFullYear().toString());
  const [visibility, setVisibility] = useState<"public" | "friends" | "private">("public");

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const posterInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?next=/movies/upload");
    }
  }, [authLoading, isAuthenticated, router]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      if (posterPreviewUrl) URL.revokeObjectURL(posterPreviewUrl);
    };
  }, [videoPreviewUrl, posterPreviewUrl]);

  const handleVideoSelect = (file: File) => {
    if (!file.type.startsWith("video/")) {
      setError("Please select a valid video file (MP4, WebM, MOV).");
      return;
    }
    setError(null);
    setVideoFile(file);
    if (!title) {
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
      setTitle(nameWithoutExt);
    }
    const url = URL.createObjectURL(file);
    setVideoPreviewUrl(url);
  };

  const handlePosterSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, WebP).");
      return;
    }
    setError(null);
    setPosterFile(file);
    const url = URL.createObjectURL(file);
    setPosterPreviewUrl(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
      setError("Please select a video file to upload.");
      return;
    }
    if (!title.trim()) {
      setError("Please enter a title for your video.");
      return;
    }

    setUploading(true);
    setError(null);
    setUploadProgress(15);

    try {
      const formData = new FormData();
      formData.append("movie_file", videoFile);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("genre", genre);
      formData.append("visibility", visibility);
      if (releaseYear) formData.append("release_year", releaseYear);
      if (posterFile) formData.append("poster", posterFile);

      // Simulated progress
      const progressTimer = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 85) {
            clearInterval(progressTimer);
            return 85;
          }
          return prev + 15;
        });
      }, 300);

      await uploadMovie(formData);
      clearInterval(progressTimer);
      setUploadProgress(100);
      setSuccess(true);

      setTimeout(() => {
        router.push("/movies/my-uploads");
      }, 1500);
    } catch (err: any) {
      setError(err?.message || "Failed to upload video. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 space-y-6 text-left">
        {/* Breadcrumb */}
        <Link
          href="/movies"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B91A3] hover:text-[#171923] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Movies</span>
        </Link>

        {/* Card Header */}
        <div className="bg-white rounded-[32px] p-7 sm:p-9 border border-[#E8EBF2] shadow-[0_12px_44px_-10px_rgba(20,30,60,0.06)] space-y-6">
          <div className="flex items-center gap-3.5 border-b border-[#F0F2F7] pb-5">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] border border-[#DCE7FD] text-[#2964EE] flex items-center justify-center shadow-xs">
              <Film className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#171923] tracking-tight">
                Upload Video
              </h1>
              <p className="text-xs text-[#8B91A3] mt-0.5">
                Share your personal movies and videos with friends or the community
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
              <span>Video uploaded successfully! Redirecting to your library…</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Drag & Drop Video Zone */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#171923]">
                Video File <span className="text-red-500">*</span>
              </label>

              {videoPreviewUrl ? (
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-[#E8EBF2]">
                  <video
                    src={videoPreviewUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setVideoFile(null);
                      setVideoPreviewUrl(null);
                    }}
                    className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black text-white transition"
                    title="Remove Video"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-[11px] text-white">
                    {videoFile?.name} ({(videoFile!.size / (1024 * 1024)).toFixed(1)} MB)
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.[0]) {
                      handleVideoSelect(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => videoInputRef.current?.click()}
                  className="rounded-3xl border-2 border-dashed border-[#D5DAE6] hover:border-[#2964EE] bg-[#F8F9FD] hover:bg-[#EEF4FF]/30 p-8 sm:p-12 text-center cursor-pointer transition space-y-3"
                >
                  <div className="w-14 h-14 rounded-2xl bg-white border border-[#E8EBF2] shadow-xs text-[#2964EE] flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-[#171923]">
                      Click or drag video file here
                    </span>
                    <p className="text-xs text-[#8B91A3] mt-1">
                      MP4, WebM, or MOV up to 2 GB
                    </p>
                  </div>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleVideoSelect(e.target.files[0]);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Title & Genre */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-[#171923]">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. My Cinematic Trip to Japan"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#171923]">Genre</label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full px-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:outline-none focus:bg-white focus:border-[#2964EE] transition"
                >
                  <option value="Action">Action</option>
                  <option value="Adventure">Adventure</option>
                  <option value="Comedy">Comedy</option>
                  <option value="Drama">Drama</option>
                  <option value="Documentary">Documentary</option>
                  <option value="Family">Family</option>
                  <option value="Music">Music</option>
                  <option value="Sci-Fi">Sci-Fi</option>
                  <option value="Personal">Personal / Vlog</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#171923]">Description</label>
              <textarea
                rows={3}
                placeholder="Add a short description about this video..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] transition resize-none"
              />
            </div>

            {/* Custom Thumbnail Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#171923]">Thumbnail Poster (Optional)</label>
              <div className="flex items-center gap-4">
                {posterPreviewUrl ? (
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden border border-[#E8EBF2] shadow-xs shrink-0">
                    <img
                      src={posterPreviewUrl}
                      alt="Thumbnail"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPosterFile(null);
                        setPosterPreviewUrl(null);
                      }}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => posterInputRef.current?.click()}
                    className="w-24 h-24 rounded-2xl border-2 border-dashed border-[#D5DAE6] hover:border-[#2964EE] bg-[#F8F9FD] flex flex-col items-center justify-center gap-1 text-[#8B91A3] hover:text-[#2964EE] transition shrink-0"
                  >
                    <ImageIcon className="w-5 h-5" />
                    <span className="text-[10px] font-bold">Add Cover</span>
                  </button>
                )}
                <div className="text-xs text-[#8B91A3]">
                  A high quality custom poster helps friends and viewers find your video. JPG, PNG,
                  or WebP under 10 MB.
                </div>
                <input
                  ref={posterInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handlePosterSelect(e.target.files[0]);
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
                      ? "bg-white border-[#2964EE] ring-2 ring-[#2964EE]/20 shadow-xs"
                      : "bg-[#F8F9FD] border-[#E8EBF2] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Globe
                      className={`w-4 h-4 ${
                        visibility === "public" ? "text-[#2964EE]" : "text-[#8B91A3]"
                      }`}
                    />
                    <span className="text-xs font-bold text-[#171923]">Public</span>
                  </div>
                  <p className="text-[11px] text-[#8B91A3] leading-relaxed">
                    Visible to everyone on MovieFlow. Can be streamed by any user.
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
                    Only accepted mutual friends can discover and stream this video.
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
                    Only you can view and use this video in your watch parties.
                  </p>
                </div>
              </div>
            </div>

            {/* Upload Progress */}
            {uploading && (
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs font-bold text-[#171923]">
                  <span>Uploading video to server…</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E8EBF2] overflow-hidden">
                  <div
                    className="h-full bg-[#2964EE] transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="pt-4 border-t border-[#F0F2F7] flex items-center justify-end gap-3">
              <Link
                href="/movies"
                className="px-5 py-2.5 rounded-full border border-[#E8EBF2] hover:bg-[#F8F9FD] text-xs font-bold text-[#171923] transition"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={uploading || success || !videoFile}
                className="px-7 py-3 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-[#2964EE]/25 transition duration-200 flex items-center gap-2 disabled:opacity-50 select-none"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Publishing Video…</span>
                  </>
                ) : (
                  <span>Publish Video</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}