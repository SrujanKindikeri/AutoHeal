"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/navigation/AppShell";
import {
  getUploadedMovies,
  updateUploadedMovie,
  deleteUploadedMovie,
  type UploadedMovie,
} from "@/lib/libraryApi";
import { createRoom } from "@/lib/roomApi";
import {
  Film,
  Upload,
  Globe,
  Users,
  Lock,
  Plus,
  Play,
  Video,
  Edit2,
  Trash2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  X,
  Check,
} from "lucide-react";

export default function MyVideoUploadsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  const [movies, setMovies] = useState<UploadedMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Modal State
  const [editingMovie, setEditingMovie] = useState<UploadedMovie | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editGenre, setEditGenre] = useState("");
  const [editVisibility, setEditVisibility] = useState<"public" | "friends" | "private">("public");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [creatingRoomForId, setCreatingRoomForId] = useState<string | null>(null);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?next=/movies/my-uploads");
    }
  }, [authLoading, isAuthenticated, router]);

  const loadUploads = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getUploadedMovies("mine");
      setMovies(res.movies || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load your uploaded videos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadUploads();
    }
  }, [isAuthenticated, loadUploads]);

  // Watch Together handler: creates room and redirects
  const handleWatchTogether = async (movie: UploadedMovie) => {
    try {
      setCreatingRoomForId(movie.id);
      const newRoom = await createRoom({
        name: `${movie.title} Party`,
        roomType: "movie",
        contentType: "personal_movie",
        contentId: movie.id,
        contentTitle: movie.title,
        contentArtworkUrl: movie.poster_url || "",
        visibility: movie.visibility === "private" ? "private" : "public",
      });
      router.push(`/rooms/${newRoom.id}`);
    } catch (err: any) {
      alert(err?.message || "Failed to start room.");
    } finally {
      setCreatingRoomForId(null);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (movie: UploadedMovie) => {
    setEditingMovie(movie);
    setEditTitle(movie.title);
    setEditDescription(movie.description || "");
    setEditGenre(movie.genre || "Action");
    setEditVisibility(movie.visibility);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMovie) return;
    try {
      setSavingEdit(true);
      const updated = await updateUploadedMovie(editingMovie.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        genre: editGenre,
        visibility: editVisibility,
      });
      setMovies((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setEditingMovie(null);
    } catch (err: any) {
      alert(err?.message || "Failed to save changes.");
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete Handler
  const handleDelete = async (movieId: string) => {
    if (!confirm("Are you sure you want to delete this uploaded video? This cannot be undone.")) {
      return;
    }
    try {
      setDeletingId(movieId);
      await deleteUploadedMovie(movieId);
      setMovies((prev) => prev.filter((m) => m.id !== movieId));
    } catch (err: any) {
      alert(err?.message || "Failed to delete video.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6 text-left">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link
                href="/movies"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B91A3] hover:text-[#171923] transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Movies</span>
              </Link>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171923] tracking-tight">
              My Video Uploads
            </h1>
            <p className="text-xs text-[#8B91A3] mt-0.5">
              Manage your personal video library and launch synchronized watch parties
            </p>
          </div>

          <Link
            href="/movies/upload"
            className="px-5 py-2.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-[#2964EE]/20 transition flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Upload New Video</span>
          </Link>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Content Section */}
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#2964EE]" />
            <p className="text-xs text-[#8B91A3]">Loading your uploads…</p>
          </div>
        ) : movies.length === 0 ? (
          /* Empty State */
          <div className="rounded-[32px] bg-white border border-[#E8EBF2] p-12 sm:p-16 text-center space-y-5 shadow-xs">
            <div className="w-16 h-16 rounded-3xl bg-[#EEF4FF] border border-[#DCE7FD] text-[#2964EE] mx-auto flex items-center justify-center shadow-xs">
              <Film className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-sm mx-auto">
              <h3 className="text-lg font-bold text-[#171923]">No uploaded videos yet</h3>
              <p className="text-xs text-[#8B91A3] leading-relaxed">
                Upload your favorite movies or videos to watch together with friends in private or
                public rooms.
              </p>
            </div>
            <Link
              href="/movies/upload"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-[#2964EE]/25 transition"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Your First Video</span>
            </Link>
          </div>
        ) : (
          /* Video Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {movies.map((movie) => {
              const isDeleting = deletingId === movie.id;
              const isStartingRoom = creatingRoomForId === movie.id;
              return (
                <div
                  key={movie.id}
                  className="bg-white rounded-3xl border border-[#E8EBF2] overflow-hidden shadow-xs hover:shadow-md transition duration-200 flex flex-col group"
                >
                  {/* Thumbnail / Poster */}
                  <div className="relative aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
                    {movie.poster_url ? (
                      <img
                        src={movie.poster_url}
                        alt={movie.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <Film className="w-10 h-10 text-slate-500" />
                    )}

                    {/* Visibility Badge */}
                    <div className="absolute top-2.5 left-2.5">
                      {movie.visibility === "public" && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EEF4FF]/95 backdrop-blur-md text-[#2964EE] border border-[#DCE7FD] flex items-center gap-1 shadow-xs">
                          <Globe className="w-3 h-3" />
                          <span>Public</span>
                        </span>
                      )}
                      {movie.visibility === "friends" && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#F3EEFF]/95 backdrop-blur-md text-[#8B5CF6] border border-[#E7DCFD] flex items-center gap-1 shadow-xs">
                          <Users className="w-3 h-3" />
                          <span>Friends</span>
                        </span>
                      )}
                      {movie.visibility === "private" && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-900/80 backdrop-blur-md text-white border border-slate-700 flex items-center gap-1 shadow-xs">
                          <Lock className="w-3 h-3" />
                          <span>Private</span>
                        </span>
                      )}
                    </div>

                    {/* File Size */}
                    <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/70 text-white backdrop-blur-xs">
                      {(movie.file_size / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  </div>

                  {/* Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-[#171923] truncate leading-tight" title={movie.title}>
                        {movie.title}
                      </h3>
                      <p className="text-[11px] text-[#8B91A3] truncate">
                        {movie.genre || "Video"} · {new Date(movie.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Card Actions */}
                    <div className="pt-2 border-t border-[#F0F2F7] flex items-center justify-between gap-1.5">
                      <button
                        onClick={() => handleWatchTogether(movie)}
                        disabled={isStartingRoom}
                        className="flex-1 py-1.5 px-3 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition disabled:opacity-50"
                      >
                        {isStartingRoom ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current" />
                        )}
                        <span>Watch Together</span>
                      </button>

                      <button
                        onClick={() => handleOpenEdit(movie)}
                        className="p-1.5 rounded-full hover:bg-[#F8F9FD] text-[#8B91A3] hover:text-[#171923] border border-[#E8EBF2] transition"
                        title="Edit Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDelete(movie.id)}
                        disabled={isDeleting}
                        className="p-1.5 rounded-full hover:bg-red-50 text-[#8B91A3] hover:text-red-600 border border-[#E8EBF2] transition"
                        title="Delete Video"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-red-600" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Edit Modal */}
        {editingMovie && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[32px] border border-[#E8EBF2] shadow-2xl w-full max-w-lg overflow-hidden text-left animate-in zoom-in-95 duration-200">
              <div className="p-6 border-b border-[#F0F2F7] flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-[#171923]">Edit Video Details</h3>
                  <p className="text-xs text-[#8B91A3] mt-0.5">
                    Update metadata and visibility settings
                  </p>
                </div>
                <button
                  onClick={() => setEditingMovie(null)}
                  className="w-8 h-8 rounded-full bg-[#F8F9FD] hover:bg-[#E8EBF2] flex items-center justify-center text-[#8B91A3] hover:text-[#171923] transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#171923]">Title</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:outline-none focus:bg-white focus:border-[#2964EE]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#171923]">Genre</label>
                  <input
                    type="text"
                    value={editGenre}
                    onChange={(e) => setEditGenre(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:outline-none focus:bg-white focus:border-[#2964EE]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#171923]">Description</label>
                  <textarea
                    rows={2}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-4 py-2 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#171923] focus:outline-none focus:bg-white focus:border-[#2964EE] resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#171923]">Visibility</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditVisibility("public")}
                      className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                        editVisibility === "public"
                          ? "bg-[#EEF4FF] border-[#2964EE] text-[#2964EE]"
                          : "bg-[#F8F9FD] border-[#E8EBF2] text-[#8B91A3]"
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                      <span>Public</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditVisibility("friends")}
                      className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                        editVisibility === "friends"
                          ? "bg-[#F3EEFF] border-[#8B5CF6] text-[#8B5CF6]"
                          : "bg-[#F8F9FD] border-[#E8EBF2] text-[#8B91A3]"
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>Friends</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditVisibility("private")}
                      className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                        editVisibility === "private"
                          ? "bg-slate-100 border-slate-700 text-slate-800"
                          : "bg-[#F8F9FD] border-[#E8EBF2] text-[#8B91A3]"
                      }`}
                    >
                      <Lock className="w-4 h-4" />
                      <span>Private</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F0F2F7] flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingMovie(null)}
                    className="px-4 py-2 rounded-full border border-[#E8EBF2] text-xs font-bold text-[#171923] hover:bg-[#F8F9FD]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-5 py-2 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-sm transition disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}