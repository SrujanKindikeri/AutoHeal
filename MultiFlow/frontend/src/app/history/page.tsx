"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/navigation/AppShell";
import { useAuthStore } from "@/store/authStore";
import {
  getWatchHistory,
  deleteWatchHistoryItem,
  clearWatchHistory,
  WatchHistoryItem,
} from "@/lib/historyApi";
import {
  History,
  Play,
  Trash2,
  Clock,
  Film,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Compass,
  RefreshCw,
} from "lucide-react";

export default function HistoryPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();
  const [historyItems, setHistoryItems] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "in_progress" | "completed">("all");

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?next=/history");
    }
  }, [authLoading, isAuthenticated, router]);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getWatchHistory();
      setHistoryItems(data || []);
    } catch {
      // Handled
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchHistory();
    }
  }, [isAuthenticated, fetchHistory]);

  const handleDeleteItem = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteWatchHistoryItem(id);
      setHistoryItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // Ignore
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Are you sure you want to clear your entire watch history?")) return;
    try {
      setActionLoading(true);
      await clearWatchHistory();
      setHistoryItems([]);
    } catch {
      // Ignore
    } finally {
      setActionLoading(false);
    }
  };

  const filteredItems = historyItems.filter((item) => {
    if (activeTab === "in_progress") return item.status === "in_progress";
    if (activeTab === "completed") return item.status === "completed";
    return true;
  });

  const formatSeconds = (sec: number) => {
    if (!sec || isNaN(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 text-left">
        {/* Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E8EBF2] rounded-[28px] p-6 sm:p-7 shadow-[0_10px_30px_rgba(20,30,60,0.04)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] flex items-center justify-center text-[#2964EE]">
                <History className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#171923] tracking-tight">
                Watch History
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F8F9FD] text-[#8B91A3] border border-[#E8EBF2]">
                {historyItems.length} titles
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#8B91A3]">
              Resume watching your movies and shows right where you left off.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {historyItems.length > 0 && (
              <button
                onClick={handleClearAll}
                disabled={actionLoading}
                className="px-4 py-2 rounded-full border border-red-200 bg-red-50/50 hover:bg-red-50 text-xs font-semibold text-red-600 transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear history</span>
              </button>
            )}
            <button
              onClick={fetchHistory}
              disabled={loading}
              className="p-2 rounded-full border border-[#E8EBF2] bg-[#F8F9FD] hover:bg-[#EEF2FA] text-[#8B91A3] hover:text-[#171923] transition"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-[#E8EBF2] pb-2">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              activeTab === "all"
                ? "bg-[#2964EE] text-white shadow-sm"
                : "text-[#8B91A3] hover:text-[#171923] hover:bg-white"
            }`}
          >
            All ({historyItems.length})
          </button>
          <button
            onClick={() => setActiveTab("in_progress")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              activeTab === "in_progress"
                ? "bg-[#2964EE] text-white shadow-sm"
                : "text-[#8B91A3] hover:text-[#171923] hover:bg-white"
            }`}
          >
            In Progress ({historyItems.filter((i) => i.status === "in_progress").length})
          </button>
          <button
            onClick={() => setActiveTab("completed")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              activeTab === "completed"
                ? "bg-[#2964EE] text-white shadow-sm"
                : "text-[#8B91A3] hover:text-[#171923] hover:bg-white"
            }`}
          >
            Completed ({historyItems.filter((i) => i.status === "completed").length})
          </button>
        </div>

        {/* Content Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-44 rounded-[24px] bg-white border border-[#E8EBF2] animate-pulse"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white border border-[#E8EBF2] rounded-[28px] p-12 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-full bg-[#EEF4FF] flex items-center justify-center mx-auto text-[#2964EE]">
              <Film className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#171923]">No Watch History Yet</h2>
              <p className="text-xs text-[#8B91A3] max-w-sm mx-auto">
                Explore our catalog of movies and shows. When you start streaming, your progress and completed titles will appear here.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/movies"
                className="px-5 py-2.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm shadow-blue-500/20"
              >
                <Compass className="w-4 h-4" />
                <span>Explore Movies</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const watchHref = `/movies/${item.content_id}/watch?pos=${Math.floor(
                item.current_position_seconds || 0
              )}`;
              const pct = Math.min(100, Math.round(item.completion_percentage || 0));

              return (
                <div
                  key={item.id}
                  className="group bg-white border border-[#E8EBF2] hover:border-[#2964EE]/30 rounded-[24px] overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                >
                  <div className="flex gap-3.5 p-4">
                    {/* Poster thumbnail */}
                    <div className="relative w-20 h-28 shrink-0 rounded-xl overflow-hidden bg-[#F2F4FC] border border-[#E8EBF2]">
                      {item.content_artwork_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.content_artwork_url}
                          alt={item.content_title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#8B91A3]">
                          <Film className="w-6 h-6 opacity-40" />
                        </div>
                      )}
                      {item.status === "completed" && (
                        <div className="absolute top-1.5 right-1.5 p-1 rounded-full bg-emerald-500 text-white shadow-xs">
                          <CheckCircle2 className="w-3 h-3" />
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-1.5 text-left">
                      <span className="text-[10px] uppercase font-bold text-[#8B91A3] tracking-wider">
                        {item.content_type === "tv_show" ? "TV Series" : "Movie"}
                      </span>
                      <h3 className="text-sm font-bold text-[#171923] truncate leading-tight">
                        {item.content_title}
                      </h3>
                      {item.series_title && (
                        <p className="text-[11px] text-[#8B91A3] truncate">
                          {item.series_title} S{item.season_number}E{item.episode_number}
                        </p>
                      )}
                      <div className="text-[10px] text-[#8B91A3] flex items-center gap-1 pt-1">
                        <Clock className="w-3 h-3 opacity-60" />
                        <span>
                          {formatSeconds(item.current_position_seconds)} /{" "}
                          {formatSeconds(item.duration_seconds)} ({pct}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar and actions */}
                  <div className="px-4 pb-4 pt-1 space-y-3">
                    <div className="w-full h-1.5 bg-[#F2F4FC] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2964EE] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        href={watchHref}
                        className="px-3.5 py-1.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm shadow-blue-500/20 transition"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Resume</span>
                      </Link>

                      <button
                        onClick={(e) => handleDeleteItem(e, item.id)}
                        className="p-1.5 rounded-full hover:bg-red-50 text-[#8B91A3] hover:text-red-600 transition"
                        title="Remove from history"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
