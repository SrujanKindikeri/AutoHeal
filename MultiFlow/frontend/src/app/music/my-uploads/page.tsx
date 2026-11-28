"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/navigation/AppShell";
import {
  getUploadedTracks,
  updateUploadedTrack,
  deleteUploadedTrack,
  type UploadedTrack,
} from "@/lib/libraryApi";
import { createRoom } from "@/lib/roomApi";
import {
  Music,
  Upload,
  Globe,
  Users,
  Lock,
  Plus,
  Play,
  Radio,
  Edit2,
  Trash2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  X,
  Volume2,
} from "lucide-react";

export default function MyMusicUploadsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  const [tracks, setTracks] = useState<UploadedTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Modal State
  const [editingTrack, setEditingTrack] = useState<UploadedTrack | null>(null);
  const [editTrackName, setEditTrackName] = useState("");
  const [editArtist, setEditArtist] = useState("");
  const [editAlbum, setEditAlbum] = useState("");
  const [editGenre, setEditGenre] = useState("");
  const [editVisibility, setEditVisibility] = useState<"public" | "friends" | "private">("public");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [creatingRoomForId, setCreatingRoomForId] = useState<string | null>(null);

  // Audio Preview Player
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?next=/music/my-uploads");
    }
  }, [authLoading, isAuthenticated, router]);

  const loadUploads = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getUploadedTracks("mine");
      setTracks(res.tracks || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load your uploaded tracks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadUploads();
    }
  }, [isAuthenticated, loadUploads]);

  // Listen Together handler: creates room and redirects
  const handleListenTogether = async (track: UploadedTrack) => {
    try {
      setCreatingRoomForId(track.id);
      const newRoom = await createRoom({
        name: `${track.track_name} Listening Room`,
        roomType: "music",
        contentType: "personal_track",
        contentId: track.id,
        contentTitle: track.track_name,
        contentArtworkUrl: track.cover_url || "",
        visibility: track.visibility === "private" ? "private" : "public",
      });
      router.push(`/music-rooms/${newRoom.id}`);
    } catch (err: any) {
      alert(err?.message || "Failed to start room.");
    } finally {
      setCreatingRoomForId(null);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (track: UploadedTrack) => {
    setEditingTrack(track);
    setEditTrackName(track.track_name);
    setEditArtist(track.artist || "");
    setEditAlbum(track.album || "");
    setEditGenre(track.genre || "Pop");
    setEditVisibility(track.visibility);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrack) return;
    try {
      setSavingEdit(true);
      const updated = await updateUploadedTrack(editingTrack.id, {
        track_name: editTrackName.trim(),
        artist: editArtist.trim(),
        album: editAlbum.trim(),
        genre: editGenre,
        visibility: editVisibility,
      });
      setTracks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setEditingTrack(null);
    } catch (err: any) {
      alert(err?.message || "Failed to save changes.");
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete Handler
  const handleDelete = async (trackId: string) => {
    if (!confirm("Are you sure you want to delete this track? This cannot be undone.")) {
      return;
    }
    try {
      setDeletingId(trackId);
      await deleteUploadedTrack(trackId);
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
    } catch (err: any) {
      alert(err?.message || "Failed to delete track.");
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
                href="/music"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B91A3] hover:text-[#171923] transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Music</span>
              </Link>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171923] tracking-tight">
              My Music Uploads
            </h1>
            <p className="text-xs text-[#8B91A3] mt-0.5">
              Manage your personal music library and launch synchronized listening rooms
            </p>
          </div>

          <Link
            href="/music/upload"
            className="px-5 py-2.5 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-[#8B5CF6]/20 transition flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Upload New Music</span>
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
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#8B5CF6]" />
            <p className="text-xs text-[#8B91A3]">Loading your audio tracks…</p>
          </div>
        ) : tracks.length === 0 ? (
          /* Empty State */
          <div className="rounded-[32px] bg-white border border-[#E8EBF2] p-12 sm:p-16 text-center space-y-5 shadow-xs">
            <div className="w-16 h-16 rounded-3xl bg-[#F3EEFF] border border-[#E7DCFD] text-[#8B5CF6] mx-auto flex items-center justify-center shadow-xs">
              <Music className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-sm mx-auto">
              <h3 className="text-lg font-bold text-[#171923]">No uploaded music yet</h3>
              <p className="text-xs text-[#8B91A3] leading-relaxed">
                Upload your songs, playlists, or beats to listen together with friends in synchronized
                rooms.
              </p>
            </div>
            <Link
              href="/music/upload"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-[#8B5CF6]/25 transition"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Your First Track</span>
            </Link>
          </div>
        ) : (
          /* Tracks Table / Cards */
          <div className="space-y-3">
            {tracks.map((track) => {
              const isDeleting = deletingId === track.id;
              const isStartingRoom = creatingRoomForId === track.id;
              const isPlaying = playingTrackId === track.id;

              return (
                <div
                  key={track.id}
                  className="bg-white rounded-2xl border border-[#E8EBF2] p-4 shadow-xs hover:shadow-sm transition flex flex-col md:flex-row md:items-center justify-between gap-4 group"
                >
                  {/* Left: Artwork + Title + Artist */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-14 h-14 rounded-2xl bg-purple-900 text-white overflow-hidden shrink-0 flex items-center justify-center font-bold text-xs uppercase shadow-xs">
                      {track.cover_url ? (
                        <img
                          src={track.cover_url}
                          alt={track.track_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Music className="w-6 h-6 text-purple-300" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[#171923] truncate">
                          {track.track_name}
                        </h3>
                        {/* Visibility Badge */}
                        {track.visibility === "public" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF4FF] text-[#2964EE] border border-[#DCE7FD] flex items-center gap-1 shrink-0">
                            <Globe className="w-2.5 h-2.5" />
                            <span>Public</span>
                          </span>
                        )}
                        {track.visibility === "friends" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F3EEFF] text-[#8B5CF6] border border-[#E7DCFD] flex items-center gap-1 shrink-0">
                            <Users className="w-2.5 h-2.5" />
                            <span>Friends</span>
                          </span>
                        )}
                        {track.visibility === "private" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300 flex items-center gap-1 shrink-0">
                            <Lock className="w-2.5 h-2.5" />
                            <span>Private</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#8B91A3] truncate">
                        {track.artist || "Unknown Artist"} {track.album && `· ${track.album}`} ·{" "}
                        {track.genre || "Music"} · {(track.file_size / (1024 * 1024)).toFixed(1)} MB
                      </p>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    <button
                      onClick={() => handleListenTogether(track)}
                      disabled={isStartingRoom}
                      className="py-2 px-4 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                    >
                      {isStartingRoom ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Radio className="w-3.5 h-3.5" />
                      )}
                      <span>Listen Together</span>
                    </button>

                    <button
                      onClick={() => handleOpenEdit(track)}
                      className="p-2 rounded-full hover:bg-[#F8F9FD] text-[#8B91A3] hover:text-[#171923] border border-[#E8EBF2] transition"
                      title="Edit Track"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDelete(track.id)}
                      disabled={isDeleting}
                      className="p-2 rounded-full hover:bg-red-50 text-[#8B91A3] hover:text-red-600 border border-[#E8EBF2] transition"
                      title="Delete Track"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-red-600" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Edit Modal */}
        {editingTrack && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[32px] border border-[#E8EBF2] shadow-2xl w-full max-w-lg overflow-hidden text-left animate-in zoom-in-95 duration-200">
              <div className="p-6 border-b border-[#F0F2F7] flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-[#171923]">Edit Track Details</h3>
                  <p className="text-xs text-[#8B91A3] mt-0.5">
                    Update metadata and visibility settings
                  </p>
                </div>
                <button
                  onClick={() => setEditingTrack(null)}
                  className="w-8 h-8 rounded-full bg-[#F8F9FD] hover:bg-[#E8EBF2] flex items-center justify-center text-[#8B91A3] hover:text-[#171923] transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#171923]">Track Title</label>
                  <input
                    type="text"
                    required
                    value={editTrackName}
                    onChange={(e) => setEditTrackName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:outline-none focus:bg-white focus:border-[#8B5CF6]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#171923]">Artist</label>
                    <input
                      type="text"
                      value={editArtist}
                      onChange={(e) => setEditArtist(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:outline-none focus:bg-white focus:border-[#8B5CF6]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#171923]">Genre</label>
                    <input
                      type="text"
                      value={editGenre}
                      onChange={(e) => setEditGenre(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:outline-none focus:bg-white focus:border-[#8B5CF6]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#171923]">Album</label>
                  <input
                    type="text"
                    value={editAlbum}
                    onChange={(e) => setEditAlbum(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:outline-none focus:bg-white focus:border-[#8B5CF6]"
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
                          ? "bg-[#F3EEFF] border-[#8B5CF6] text-[#8B5CF6]"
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
                    onClick={() => setEditingTrack(null)}
                    className="px-4 py-2 rounded-full border border-[#E8EBF2] text-xs font-bold text-[#171923] hover:bg-[#F8F9FD]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-5 py-2 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-sm transition disabled:opacity-50 flex items-center gap-1.5"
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