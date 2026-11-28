"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/navigation/AppShell";
import { getCommunityOverview, CommunityOverview } from "@/lib/socialApi";
import {
  Globe,
  Users,
  Film,
  Music,
  Radio,
  Play,
  Sparkles,
  Clock,
  ExternalLink,
  UserPlus,
  Check,
  Copy,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  UserCheck,
  Tv,
} from "lucide-react";

type CommunityTab = "all" | "rooms" | "movies" | "music" | "creators" | "activity";

export default function CommunityPage() {
  const router = useRouter();
  const { user: currentUser, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  const [activeTab, setActiveTab] = useState<CommunityTab>("all");
  const [data, setData] = useState<CommunityOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Toast state
  const [toast, setToast] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  // Initialize auth
  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Load community overview data
  const loadCommunityData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCommunityOverview();
      setData(res);
    } catch (err: any) {
      showToast(err.message || "Failed to load community activity", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCommunityData();
  }, [loadCommunityData]);

  // Copy MovieFlow ID helper
  const handleCopyId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    showToast(`Copied ID ${id} to clipboard!`, "success");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatTimestamp = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch {
      return "Recently";
    }
  };

  const moviesCount = data?.public_movies?.length || 0;
  const tracksCount = data?.public_tracks?.length || 0;
  const roomsCount = data?.active_rooms?.length || 0;
  const creatorsCount = data?.featured_creators?.length || 0;
  const activityCount = data?.activity_feed?.length || 0;

  return (
    <AppShell>
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-xl backdrop-blur-xl border transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 ${
            toast.type === "success"
              ? "bg-white border-emerald-300 text-emerald-800"
              : toast.type === "error"
              ? "bg-white border-rose-300 text-rose-800"
              : "bg-white border-[#E5E5EA] text-[#1D1D1F]"
          }`}
        >
          {toast.type === "success" && <Check className="w-5 h-5 text-emerald-600 shrink-0" />}
          {toast.type === "error" && <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
          {toast.type === "info" && <Sparkles className="w-5 h-5 text-[#0071E3] shrink-0" />}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E5E5EA]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-blue-50 text-[#0071E3] border border-blue-200">
                <Globe className="w-5 h-5" />
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1D1D1F]">
                Community Discovery
              </h1>
            </div>
            <p className="text-sm text-[#6E6E73]">
              Explore public movies, music, synchronized watch & listen rooms, and featured creators across MovieFlow.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={loadCommunityData}
              disabled={loading}
              title="Refresh Community Feed"
              className="p-2.5 rounded-2xl bg-white hover:bg-[#F5F5F7] border border-[#E5E5EA] text-[#6E6E73] hover:text-[#1D1D1F] transition shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <Link
              href="/friends/find"
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white hover:bg-[#F5F5F7] border border-[#E5E5EA] text-xs font-semibold text-[#1D1D1F] transition shadow-sm"
            >
              <Users className="w-3.5 h-3.5 text-[#0071E3]" />
              <span>Find Friends</span>
            </Link>
            <Link
              href="/together"
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-semibold transition shadow-sm shadow-[#0071E3]/20"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Create Room</span>
            </Link>
          </div>
        </div>

        {/* Quick Stats Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E5EA] shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0071E3] flex items-center justify-center shrink-0 border border-blue-100">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#1D1D1F]">{roomsCount}</div>
              <div className="text-xs font-medium text-[#6E6E73]">Active Rooms</div>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E5EA] shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#1D1D1F]">{moviesCount}</div>
              <div className="text-xs font-medium text-[#6E6E73]">Public Movies</div>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E5EA] shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#1D1D1F]">{tracksCount}</div>
              <div className="text-xs font-medium text-[#6E6E73]">Public Music</div>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E5EA] shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#1D1D1F]">{creatorsCount}</div>
              <div className="text-xs font-medium text-[#6E6E73]">Featured Creators</div>
            </div>
          </div>
        </div>

        {/* Tab Navigation Filter */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setActiveTab("all")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "all"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Discover All</span>
          </button>

          <button
            onClick={() => setActiveTab("rooms")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "rooms"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Active Rooms</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                activeTab === "rooms" ? "bg-white/20 text-white" : "bg-[#F5F5F7] text-[#86868B]"
              }`}
            >
              {roomsCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("movies")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "movies"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Film className="w-4 h-4" />
            <span>Public Movies</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                activeTab === "movies" ? "bg-white/20 text-white" : "bg-[#F5F5F7] text-[#86868B]"
              }`}
            >
              {moviesCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("music")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "music"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Music className="w-4 h-4" />
            <span>Public Music</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                activeTab === "music" ? "bg-white/20 text-white" : "bg-[#F5F5F7] text-[#86868B]"
              }`}
            >
              {tracksCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("creators")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "creators"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Creators</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                activeTab === "creators" ? "bg-white/20 text-white" : "bg-[#F5F5F7] text-[#86868B]"
              }`}
            >
              {creatorsCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("activity")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "activity"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Activity Feed</span>
          </button>
        </div>

        {/* Content sections */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-4">
            <RefreshCw className="w-8 h-8 text-[#0071E3] animate-spin" />
            <p className="text-sm font-medium text-[#6E6E73]">Gathering public community feeds...</p>
          </div>
        ) : !data ? (
          <div className="p-12 text-center rounded-3xl bg-white border border-[#E5E5EA] shadow-sm space-y-3">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="text-lg font-bold text-[#1D1D1F]">Unable to load community overview</h3>
            <p className="text-sm text-[#6E6E73]">Please check your network connection and try again.</p>
            <button
              onClick={loadCommunityData}
              className="mt-3 px-5 py-2 rounded-xl text-xs font-semibold bg-[#0071E3] text-white hover:bg-[#0077ED] transition"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {/* 1. ACTIVE LIVE ROOMS */}
            {(activeTab === "all" || activeTab === "rooms") && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Active Public Rooms</h2>
                  </div>
                  {activeTab === "all" && roomsCount > 0 && (
                    <button
                      onClick={() => setActiveTab("rooms")}
                      className="text-xs font-semibold text-[#0071E3] hover:underline flex items-center gap-1"
                    >
                      View all ({roomsCount}) <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {data.active_rooms.length === 0 ? (
                  <div className="p-8 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#6E6E73] text-sm">
                    No active public rooms right now. Be the first to start a Watch or Listen Together session!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {data.active_rooms.map((room) => {
                      const joinUrl =
                        room.room_type === "music"
                          ? `/music-rooms/${room.id}`
                          : `/rooms/${room.id}`;
                      return (
                        <div
                          key={room.id}
                          className="p-5 rounded-3xl bg-white border border-[#E5E5EA] shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                                  LIVE
                                </span>
                                <span className="text-xs font-medium text-[#6E6E73] uppercase tracking-wider">
                                  {room.room_type === "music" ? "Listen Together" : "Watch Together"}
                                </span>
                              </div>
                              <h3 className="text-base font-bold text-[#1D1D1F] line-clamp-1">{room.name}</h3>
                              {room.content_title && (
                                <p className="text-xs text-[#0071E3] font-medium flex items-center gap-1.5">
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>{room.content_title}</span>
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F5F5F7] text-xs font-semibold text-[#1D1D1F]">
                              <Users className="w-3.5 h-3.5 text-[#6E6E73]" />
                              <span>{room.participant_count}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-3 border-t border-[#F5F5F7]">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#0071E3] to-[#5856D6] flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden">
                                {room.host_avatar ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={room.host_avatar} alt={room.host_username} className="w-full h-full object-cover" />
                                ) : (
                                  (room.host_full_name?.[0] || room.host_username[0] || "H").toUpperCase()
                                )}
                              </div>
                              <div>
                                <div className="text-xs font-semibold text-[#1D1D1F]">
                                  {room.host_full_name || room.host_username}
                                </div>
                                <div className="text-[10px] text-[#86868B]">Host · {room.host_movieflow_id}</div>
                              </div>
                            </div>

                            <Link
                              href={joinUrl}
                              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0071E3] hover:bg-[#0077ED] text-white shadow-sm transition"
                            >
                              Join Room
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 2. PUBLIC MOVIES SHOWCASE */}
            {(activeTab === "all" || activeTab === "movies") && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Film className="w-5 h-5 text-purple-600" />
                    <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Public Movie Uploads</h2>
                  </div>
                  {activeTab === "all" && moviesCount > 0 && (
                    <button
                      onClick={() => setActiveTab("movies")}
                      className="text-xs font-semibold text-[#0071E3] hover:underline flex items-center gap-1"
                    >
                      View all ({moviesCount}) <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {data.public_movies.length === 0 ? (
                  <div className="p-8 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#6E6E73] text-sm">
                    No public movies have been uploaded yet. Users can publish movies with public visibility in their library!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {data.public_movies.map((movie) => (
                      <div
                        key={movie.id}
                        className="rounded-3xl bg-white border border-[#E5E5EA] overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
                      >
                        {/* Movie Thumbnail / Placeholder */}
                        <div className="relative aspect-video bg-gradient-to-br from-slate-900 to-indigo-950 flex items-center justify-center p-4">
                          {movie.poster_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={movie.poster_url} alt={movie.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-center space-y-2">
                              <Film className="w-10 h-10 text-white/40 mx-auto" />
                              <span className="text-xs font-semibold text-white/70 block uppercase tracking-wider">
                                {movie.genre || "Feature Film"}
                              </span>
                            </div>
                          )}
                          {movie.release_year && (
                            <span className="absolute top-3 right-3 px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-md text-[11px] font-semibold text-white">
                              {movie.release_year}
                            </span>
                          )}
                        </div>

                        {/* Content description */}
                        <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-[#1D1D1F] line-clamp-1" title={movie.title}>
                              {movie.title}
                            </h3>
                            <p className="text-xs text-[#6E6E73] line-clamp-2">
                              {movie.description || "Uploaded to MovieFlow Public Showcase for synchronized viewing."}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#F5F5F7] flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-[#E5E5EA] flex items-center justify-center text-[10px] font-bold text-[#1D1D1F] shrink-0 overflow-hidden">
                                {movie.owner_avatar ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={movie.owner_avatar} alt={movie.owner_username} className="w-full h-full object-cover" />
                                ) : (
                                  movie.owner_username[0].toUpperCase()
                                )}
                              </div>
                              <span className="text-xs text-[#6E6E73] font-medium">@{movie.owner_username}</span>
                            </div>

                            <Link
                              href="/movies"
                              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] transition flex items-center gap-1.5"
                            >
                              <Play className="w-3 h-3 text-[#0071E3] fill-current" />
                              <span>Watch</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 3. PUBLIC MUSIC SHOWCASE */}
            {(activeTab === "all" || activeTab === "music") && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Music className="w-5 h-5 text-emerald-600" />
                    <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Public Music Releases</h2>
                  </div>
                  {activeTab === "all" && tracksCount > 0 && (
                    <button
                      onClick={() => setActiveTab("music")}
                      className="text-xs font-semibold text-[#0071E3] hover:underline flex items-center gap-1"
                    >
                      View all ({tracksCount}) <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {data.public_tracks.length === 0 ? (
                  <div className="p-8 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#6E6E73] text-sm">
                    No public music tracks shared yet. Upload original tracks in Listen Together to appear here!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.public_tracks.map((track) => (
                      <div
                        key={track.id}
                        className="p-4 rounded-3xl bg-white border border-[#E5E5EA] shadow-sm hover:shadow-md transition flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white shrink-0 shadow-sm overflow-hidden">
                            {track.cover_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={track.cover_url} alt={track.track_name} className="w-full h-full object-cover" />
                            ) : (
                              <Music className="w-6 h-6 text-white" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#1D1D1F] truncate" title={track.track_name}>
                              {track.track_name}
                            </h3>
                            <p className="text-xs text-[#6E6E73] truncate">{track.artist || "Independent Artist"}</p>
                            <span className="text-[10px] text-[#86868B]">Shared by @{track.owner_username}</span>
                          </div>
                        </div>

                        <Link
                          href="/music"
                          className="p-2.5 rounded-xl bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#0071E3] transition shrink-0"
                          title="Listen in Music Library"
                        >
                          <Play className="w-4 h-4 fill-current" />
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 4. FEATURED CREATORS */}
            {(activeTab === "all" || activeTab === "creators") && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#0071E3]" />
                    <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Featured Creators</h2>
                  </div>
                  {activeTab === "all" && creatorsCount > 0 && (
                    <button
                      onClick={() => setActiveTab("creators")}
                      className="text-xs font-semibold text-[#0071E3] hover:underline flex items-center gap-1"
                    >
                      View all ({creatorsCount}) <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {data.featured_creators.length === 0 ? (
                  <div className="p-8 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#6E6E73] text-sm">
                    No creators found.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {data.featured_creators.map((creator) => (
                      <div
                        key={creator.id}
                        className="p-5 rounded-3xl bg-white border border-[#E5E5EA] shadow-sm hover:shadow-md transition flex flex-col items-center text-center space-y-3"
                      >
                        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#5856D6] flex items-center justify-center text-xl font-bold text-white shadow-sm overflow-hidden shrink-0">
                          {creator.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={creator.avatar_url} alt={creator.username} className="w-full h-full object-cover" />
                          ) : (
                            (creator.full_name?.[0] || creator.username[0] || "U").toUpperCase()
                          )}
                        </div>

                        <div className="space-y-0.5 w-full">
                          <h3 className="text-sm font-bold text-[#1D1D1F] truncate" title={creator.full_name || creator.username}>
                            {creator.full_name || creator.username}
                          </h3>
                          <p className="text-xs text-[#6E6E73] truncate">@{creator.username}</p>

                          {/* MovieFlow ID with copy */}
                          <button
                            onClick={(e) => handleCopyId(creator.movieflow_id, e)}
                            className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-[#0071E3] bg-blue-50/80 px-2 py-0.5 rounded-md hover:bg-blue-100 transition mt-1"
                            title="Click to copy MovieFlow User ID"
                          >
                            <span>{creator.movieflow_id}</span>
                            {copiedId === creator.movieflow_id ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-[#0071E3]" />
                            )}
                          </button>
                        </div>

                        <div className="w-full pt-2 border-t border-[#F5F5F7] flex items-center justify-between text-xs text-[#6E6E73]">
                          <span>{creator.movie_count} Movies</span>
                          <span>{creator.track_count} Tracks</span>
                        </div>

                        {currentUser && currentUser.id !== creator.id && (
                          <Link
                            href={`/friends/find`}
                            className="w-full py-2 rounded-xl text-xs font-semibold bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] transition flex items-center justify-center gap-1.5"
                          >
                            <UserPlus className="w-3.5 h-3.5 text-[#0071E3]" />
                            <span>Add Friend</span>
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 5. PUBLIC ACTIVITY FEED */}
            {(activeTab === "all" || activeTab === "activity") && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Community Timeline</h2>
                </div>

                {data.activity_feed.length === 0 ? (
                  <div className="p-8 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#6E6E73] text-sm">
                    No community activity recorded yet.
                  </div>
                ) : (
                  <div className="p-6 rounded-3xl bg-white border border-[#E5E5EA] shadow-sm divide-y divide-[#F5F5F7]">
                    {data.activity_feed.map((act) => (
                      <div key={act.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] border border-[#E5E5EA] flex items-center justify-center text-[#1D1D1F] shrink-0">
                            {act.type === "room_opened" ? (
                              <Radio className="w-4 h-4 text-emerald-600" />
                            ) : act.type === "movie_published" ? (
                              <Film className="w-4 h-4 text-purple-600" />
                            ) : (
                              <Music className="w-4 h-4 text-teal-600" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm text-[#1D1D1F]">
                              <span className="font-bold text-[#1D1D1F]">{act.actor_name || act.actor_username}</span>{" "}
                              <span className="text-[#6E6E73]">{act.title}</span>
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-[#86868B] mt-0.5">
                              <span>@{act.actor_username}</span>
                              <span>·</span>
                              <span>{formatTimestamp(act.timestamp)}</span>
                            </div>
                          </div>
                        </div>

                        {act.target_link && (
                          <Link
                            href={act.target_link}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] transition flex items-center gap-1 shrink-0"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3 text-[#6E6E73]" />
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </AppShell>
  );
}

