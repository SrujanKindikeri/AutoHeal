"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Music,
  Upload,
  Globe,
  Users,
  Lock,
  Play,
  Pause,
  Radio,
  Search,
  Sparkles,
  Clock,
  Calendar,
  Loader2,
  AlertCircle,
  Disc,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Avatar } from "@/components/ui";
import { getUploadedTracks, type UploadedTrack } from "@/lib/libraryApi";
import { createRoom } from "@/lib/roomApi";

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export default function DiscoverMusicPage() {
  const router = useRouter();
  const [tracks, setTracks] = useState<UploadedTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string>("All");
  const [creatingRoomId, setCreatingRoomId] = useState<string | null>(null);

  // Audio preview playback
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getUploadedTracks("all")
      .then((res) => {
        if (!cancelled) {
          setTracks(res.tracks || []);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setError(err?.message || "Failed to load music tracks.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const genres = useMemo(() => {
    const set = new Set<string>();
    tracks.forEach((t) => {
      if (t.genre) set.add(t.genre);
    });
    return ["All", ...Array.from(set)];
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      const matchesSearch =
        searchQuery === "" ||
        t.track_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.artist && t.artist.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (t.album && t.album.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (t.owner?.username && t.owner.username.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (t.owner?.full_name && t.owner.full_name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesGenre = selectedGenre === "All" || t.genre === selectedGenre;
      return matchesSearch && matchesGenre;
    });
  }, [tracks, searchQuery, selectedGenre]);

  const featuredTrack = useMemo(() => {
    if (tracks.length === 0) return null;
    return tracks.find((t) => t.visibility === "public" && t.cover_url) || tracks[0];
  }, [tracks]);

  const recentlyUploaded = useMemo(() => {
    return [...tracks].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [tracks]);

  const popularWithFriends = useMemo(() => {
    return tracks.filter((t) => t.visibility === "friends");
  }, [tracks]);

  const handleStartListenTogether = async (track: UploadedTrack) => {
    try {
      setCreatingRoomId(track.id);
      const room = await createRoom({
        name: `${track.track_name} Session`,
        roomType: "music",
        contentType: "personal_track",
        contentId: track.id,
        contentTitle: `${track.track_name}${track.artist ? ` — ${track.artist}` : ""}`,
        contentArtworkUrl: track.cover_url || "",
        visibility: track.visibility === "private" ? "private" : "public",
      });
      router.push(`/music-rooms/${room.id}`);
    } catch (err: any) {
      alert(err?.message || "Failed to start listening room.");
    } finally {
      setCreatingRoomId(null);
    }
  };

  const handleTogglePreview = (track: UploadedTrack) => {
    if (previewTrackId === track.id) {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
      setPreviewTrackId(null);
    } else {
      setPreviewTrackId(track.id);
      if (audioPreviewRef.current) {
        const token = typeof window !== "undefined" ? localStorage.getItem("mf_access_token") : null;
        const streamUrl = track.stream_url
          ? token
            ? `${track.stream_url}?token=${encodeURIComponent(token)}`
            : track.stream_url
          : "";
        audioPreviewRef.current.src = streamUrl;
        audioPreviewRef.current.play().catch(() => {});
      }
    }
  };

  const renderVisibilityBadge = (visibility: "public" | "friends" | "private") => {
    switch (visibility) {
      case "public":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Globe className="w-3 h-3 text-emerald-600" />
            <span>Public</span>
          </span>
        );
      case "friends":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#F3EEFF] text-[#8B5CF6] border border-[#E7DCFD]">
            <Users className="w-3 h-3 text-[#8B5CF6]" />
            <span>Friends</span>
          </span>
        );
      case "private":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
            <Lock className="w-3 h-3 text-amber-600" />
            <span>Private</span>
          </span>
        );
    }
  };

  const renderTrackCard = (track: UploadedTrack) => {
    const isPlayingThis = previewTrackId === track.id;
    return (
      <div
        key={track.id}
        className="bg-white rounded-3xl border border-[#E8EBF2] p-4 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group text-left"
      >
        <div>
          {/* Cover Artwork */}
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#F8F9FD] border border-[#E8EBF2] mb-3.5 flex items-center justify-center">
            {track.cover_url ? (
              <img
                src={track.cover_url}
                alt={track.track_name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#8B5CF6]/50 bg-gradient-to-br from-[#F3EEFF] to-[#F8F9FD]">
                <Disc className="w-16 h-16 stroke-[1.2]" />
              </div>
            )}

            {/* Quick Play Preview Overlay */}
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button
                onClick={() => handleTogglePreview(track)}
                className="w-12 h-12 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-110 active:scale-95"
                title={isPlayingThis ? "Pause Preview" : "Play Preview"}
              >
                {isPlayingThis ? (
                  <Pause className="w-5 h-5 fill-white" />
                ) : (
                  <Play className="w-5 h-5 fill-white ml-0.5" />
                )}
              </button>
            </div>

            <div className="absolute top-2.5 left-2.5">
              {renderVisibilityBadge(track.visibility)}
            </div>

            {track.duration_seconds ? (
              <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-mono backdrop-blur-xs">
                {formatDuration(track.duration_seconds)}
              </div>
            ) : null}
          </div>

          {/* Details */}
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#171923] tracking-tight line-clamp-1 group-hover:text-[#8B5CF6] transition-colors">
              {track.track_name}
            </h3>
            <p className="text-xs font-medium text-[#8B91A3] truncate">
              {track.artist || "Unknown Artist"} {track.album ? `• ${track.album}` : ""}
            </p>
          </div>
        </div>

        {/* Footer Info */}
        <div className="pt-3.5 mt-3.5 border-t border-[#F0F2F7] flex items-center justify-between text-xs text-[#8B91A3]">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar
              name={track.owner?.full_name || track.owner?.username || "Artist"}
              src={track.owner?.avatar_url}
              size="sm"
            />
            <span className="font-semibold text-[#171923] truncate">
              @{track.owner?.username || "creator"}
            </span>
          </div>

          <button
            onClick={() => handleStartListenTogether(track)}
            disabled={creatingRoomId === track.id}
            className="px-3 py-1 rounded-full bg-[#F3EEFF] hover:bg-[#8B5CF6] text-[#8B5CF6] hover:text-white text-xs font-bold transition flex items-center gap-1 shrink-0"
          >
            {creatingRoomId === track.id ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Radio className="w-3 h-3" />
            )}
            <span>Listen Together</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-10 text-left">
        {/* Hidden Audio Player for In-Page Previews */}
        <audio
          ref={audioPreviewRef}
          onEnded={() => setPreviewTrackId(null)}
          className="hidden"
        />

        {/* Header with Title and Primary Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6]" />
              <span className="text-xs font-bold text-[#8B91A3] uppercase tracking-wider">
                COMMUNITY MUSIC & AUDIO
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-[#171923] tracking-tight">
              Discover Music
            </h1>
            <p className="text-sm text-[#8B91A3]">
              Listen to genuine songs and tracks uploaded by fellow creators, and invite friends into Listen Together rooms.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/music/my-uploads"
              className="px-4 py-2.5 rounded-full bg-white hover:bg-[#F8F9FD] border border-[#E8EBF2] text-xs font-bold text-[#171923] transition flex items-center gap-2 shadow-xs"
            >
              <Music className="w-4 h-4 text-[#8B91A3]" />
              <span>My Uploads</span>
            </Link>
            <Link
              href="/music/upload"
              className="px-5 py-2.5 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-[#8B5CF6]/20 transition flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Music</span>
            </Link>
          </div>
        </div>

        {/* Search & Genre Filters */}
        <div className="bg-white rounded-3xl border border-[#E8EBF2] p-4 sm:p-5 shadow-sm space-y-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search tracks by song title, artist, album, or creator…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#8B5CF6] focus:ring-4 focus:ring-[#8B5CF6]/10 transition"
            />
          </div>

          {/* Genre Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {genres.map((genre) => (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  selectedGenre === genre
                    ? "bg-[#8B5CF6] text-white shadow-xs"
                    : "bg-[#F8F9FD] border border-[#E8EBF2] text-[#8B91A3] hover:text-[#171923] hover:bg-white"
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>

        {/* Content Section */}
        {loading ? (
          <div className="rounded-[28px] bg-white border border-[#E8EBF2] p-16 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#8B5CF6] animate-spin mx-auto" />
            <p className="text-xs text-[#8B91A3]">Discovering genuine uploaded music tracks…</p>
          </div>
        ) : error ? (
          <div className="rounded-[28px] bg-white border border-[#E8EBF2] p-8 text-center space-y-3 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#171923]">Unable to load music</h3>
            <p className="text-xs text-[#8B91A3]">{error}</p>
          </div>
        ) : tracks.length === 0 ? (
          /* Empty Discovery State */
          <div className="rounded-[32px] bg-white border border-[#E8EBF2] p-12 sm:p-16 text-center space-y-5 shadow-sm max-w-xl mx-auto">
            <div className="w-16 h-16 rounded-full bg-[#F3EEFF] border border-[#E7DCFD] text-[#8B5CF6] mx-auto flex items-center justify-center shadow-xs">
              <Music className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-[#171923] tracking-tight">
                No music available yet
              </h3>
              <p className="text-xs text-[#8B91A3] max-w-md mx-auto leading-relaxed">
                Upload your first track and share it with friends. Enjoy continuous music playback and synchronized listening rooms.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/music/upload"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-[#8B5CF6]/20 transition"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Music</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Featured Track Banner */}
            {!searchQuery && selectedGenre === "All" && featuredTrack && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#8B5CF6]" />
                  <h2 className="text-lg font-bold text-[#171923]">Featured Music</h2>
                </div>

                <div className="relative rounded-[32px] overflow-hidden bg-gradient-to-r from-[#171923] via-[#2A1B4E] to-[#171923] text-white shadow-lg p-6 sm:p-10 border border-[#E8EBF2] flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-6">
                    <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden bg-[#2C2C2E] border-2 border-white/20 shrink-0 shadow-xl flex items-center justify-center">
                      {featuredTrack.cover_url ? (
                        <img
                          src={featuredTrack.cover_url}
                          alt={featuredTrack.track_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Disc className="w-16 h-16 text-[#8B5CF6] stroke-[1.2]" />
                      )}
                    </div>

                    <div className="space-y-2 text-left">
                      <div className="flex items-center gap-2">
                        {renderVisibilityBadge(featuredTrack.visibility)}
                        {featuredTrack.genre && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white uppercase tracking-wider backdrop-blur-xs">
                            {featuredTrack.genre}
                          </span>
                        )}
                      </div>

                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                        {featuredTrack.track_name}
                      </h2>
                      <p className="text-sm text-white/80 font-medium">
                        {featuredTrack.artist || "Unknown Artist"} {featuredTrack.album ? `• ${featuredTrack.album}` : ""}
                      </p>

                      <div className="flex items-center gap-2 text-xs text-white/70 pt-1">
                        <Avatar
                          name={featuredTrack.owner?.full_name || featuredTrack.owner?.username || "Artist"}
                          src={featuredTrack.owner?.avatar_url}
                          size="sm"
                        />
                        <span>
                          Uploaded by <strong>@{featuredTrack.owner?.username || "user"}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                    <button
                      onClick={() => handleTogglePreview(featuredTrack)}
                      className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition flex items-center gap-2"
                    >
                      {previewTrackId === featuredTrack.id ? (
                        <Pause className="w-4 h-4 fill-white" />
                      ) : (
                        <Play className="w-4 h-4 fill-white ml-0.5" />
                      )}
                      <span>{previewTrackId === featuredTrack.id ? "Pause Preview" : "Listen Preview"}</span>
                    </button>

                    <button
                      onClick={() => handleStartListenTogether(featuredTrack)}
                      disabled={creatingRoomId === featuredTrack.id}
                      className="px-6 py-3 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-lg shadow-[#8B5CF6]/30 transition flex items-center gap-2"
                    >
                      {creatingRoomId === featuredTrack.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Radio className="w-4 h-4" />
                      )}
                      <span>Listen Together</span>
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Recently Uploaded Row */}
            {!searchQuery && selectedGenre === "All" && recentlyUploaded.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#8B5CF6]" />
                    <h2 className="text-lg font-bold text-[#171923]">Recently Uploaded</h2>
                  </div>
                  <span className="text-xs text-[#8B91A3] font-medium">
                    {recentlyUploaded.length} tracks
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                  {recentlyUploaded.slice(0, 8).map(renderTrackCard)}
                </div>
              </section>
            )}

            {/* Popular with Friends Section */}
            {!searchQuery && selectedGenre === "All" && popularWithFriends.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#8B5CF6]" />
                    <h2 className="text-lg font-bold text-[#171923]">From Friends</h2>
                  </div>
                  <span className="text-xs text-[#8B91A3] font-medium">
                    {popularWithFriends.length} tracks
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                  {popularWithFriends.map(renderTrackCard)}
                </div>
              </section>
            )}

            {/* Explore All Grid */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#8B5CF6]" />
                  <h2 className="text-lg font-bold text-[#171923]">
                    {searchQuery ? `Search Results (${filteredTracks.length})` : "Explore All Music"}
                  </h2>
                </div>
                <span className="text-xs text-[#8B91A3] font-medium">
                  {filteredTracks.length} tracks
                </span>
              </div>

              {filteredTracks.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E8EBF2] p-8 text-center text-xs text-[#8B91A3]">
                  No music matched your search query.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                  {filteredTracks.map(renderTrackCard)}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
