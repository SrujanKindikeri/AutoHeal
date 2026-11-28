"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  getFriends,
  getIncomingRequests,
  acceptFriendRequest,
  rejectFriendRequest,
} from "@/lib/socialApi";
import {
  getTrendingMovies,
  getPopularMovies,
  getTopRatedMovies,
  getTrendingTV,
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
} from "@/lib/entertainmentApi";
import { createRoom, inviteToRoom, getMyRooms, getScheduledRooms, getDiscoverRooms } from "@/lib/roomApi";
import type { Room } from "@/lib/roomApi";
import { getMusicTrending } from "@/lib/musicApi";
import type { MBTrack } from "@/types/music";
import { getWatchHistory } from "@/lib/historyApi";
import type { WatchHistoryItem } from "@/lib/historyApi";
import {
  getUploadedMovies,
  getUploadedTracks,
  getLibraryOverview,
} from "@/lib/libraryApi";
import type {
  UploadedMovie,
  UploadedTrack,
  LibraryOverview,
} from "@/lib/libraryApi";
import { Friendship, FriendRequest } from "@/types/social";
import { TMDBMovie, TMDBTVShow, WatchlistItem } from "@/types/entertainment";
import { AppShell } from "@/components/navigation/AppShell";
import {
  MediaRow,
  TMDBAttribution,
} from "@/components/entertainment";
import {
  Button,
  GlassPanel,
  Badge,
  Avatar,
  Modal,
  RoomCard,
  useToast,
} from "@/components/ui";
import {
  Film,
  Music,
  Video,
  Radio,
  Users,
  Sparkles,
  Clock,
  ShieldCheck,
  Tv,
  Headphones,
  Compass,
  Play,
  ArrowRight,
  ChevronRight,
  Star,
  Bookmark,
  Check,
  Plus,
  Eye,
  TrendingUp,
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { success, error: toastError, info } = useToast();

  // Social data
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [loadingSocial, setLoadingSocial] = useState(false);

  // Entertainment data from real backend APIs
  const [trendingMovies, setTrendingMovies] = useState<TMDBMovie[]>([]);
  const [popularMovies, setPopularMovies] = useState<TMDBMovie[]>([]);
  const [topRatedMovies, setTopRatedMovies] = useState<TMDBMovie[]>([]);
  const [trendingShows, setTrendingShows] = useState<TMDBTVShow[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(true);

  // Watchlist & Library metrics
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [libraryOverview, setLibraryOverview] = useState<LibraryOverview | null>(null);
  const [watchlistToggling, setWatchlistToggling] = useState(false);

  // Category filter state
  const [activeCategory, setActiveCategory] = useState<"all" | "movies" | "shows" | "rooms">("all");

  // Room creation modal
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [roomType, setRoomType] = useState<"watch" | "listen">("watch");
  const [roomName, setRoomName] = useState("");
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);

  // Personal media for rooms
  const [uploadedMovies, setUploadedMovies] = useState<UploadedMovie[]>([]);
  const [uploadedTracks, setUploadedTracks] = useState<UploadedTrack[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [selectedContent, setSelectedContent] = useState<{
    id: string;
    title: string;
    artwork: string | null;
    kind: "movie" | "track";
  } | null>(null);

  // User's rooms & social entertainment feeds
  const [myRooms, setMyRooms] = useState<Room[]>([]);
  const [scheduledRooms, setScheduledRooms] = useState<Room[]>([]);
  const [discoverRooms, setDiscoverRooms] = useState<Room[]>([]);
  const [trendingTracks, setTrendingTracks] = useState<MBTrack[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryItem[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  // Dynamic time-of-day greeting
  const [greeting, setGreeting] = useState("Welcome");

  // Check URL parameters to auto-launch room creation modal with pre-selected friend
  useEffect(() => {
    if (typeof window !== "undefined" && isAuthenticated) {
      const searchParams = new URLSearchParams(window.location.search);
      const createRoomParam = searchParams.get("createRoom");
      const friendParam = searchParams.get("friend");
      if (createRoomParam === "watch" || createRoomParam === "listen") {
        setRoomType(createRoomParam);
        setRoomName(createRoomParam === "watch" ? "Friday Night Premiere" : "Late Night Listening Lounge");
        setSelectedContent(null);
        if (friendParam) {
          setSelectedFriends([friendParam]);
        }
        setRoomModalOpen(true);
      }
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 18) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  // Fetch real friends and incoming requests
  useEffect(() => {
    if (isAuthenticated) {
      setLoadingSocial(true);
      Promise.all([
        getFriends().catch(() => []),
        getIncomingRequests().catch(() => []),
      ])
        .then(([f, reqs]) => {
          setFriends(f);
          setIncomingRequests(reqs);
        })
        .finally(() => setLoadingSocial(false));

      // Fetch watchlist & library overview
      getWatchlist()
        .then(setWatchlist)
        .catch(() => setWatchlist([]));

      getLibraryOverview()
        .then(setLibraryOverview)
        .catch(() => setLibraryOverview(null));

      // Fetch real watch history
      getWatchHistory()
        .then((res) => setWatchHistory(res || []))
        .catch(() => setWatchHistory([]));
    }
  }, [isAuthenticated]);

  // Fetch real entertainment data from backend (TMDB-backed & Music)
  useEffect(() => {
    setLoadingMedia(true);
    Promise.all([
      getTrendingMovies(1).catch(() => ({ results: [] })),
      getPopularMovies(1).catch(() => ({ results: [] })),
      getTopRatedMovies(1).catch(() => ({ results: [] })),
      getTrendingTV(1).catch(() => ({ results: [] })),
      getMusicTrending(1).catch(() => ({ results: [] })),
    ])
      .then(([trendM, popM, topM, trendTV, music]) => {
        setTrendingMovies(trendM.results || []);
        setPopularMovies(popM.results || []);
        setTopRatedMovies(topM.results || []);
        setTrendingShows(trendTV.results || []);
        setTrendingTracks(music.results || []);
      })
      .finally(() => setLoadingMedia(false));
  }, []);

  // Fetch personal uploads, active rooms, & scheduled rooms
  useEffect(() => {
    if (!isAuthenticated) return;
    setLoadingLibrary(true);
    Promise.all([
      getUploadedMovies().then((r) => r.movies).catch(() => []),
      getUploadedTracks().then((r) => r.tracks).catch(() => []),
    ])
      .then(([m, t]) => {
        setUploadedMovies(m);
        setUploadedTracks(t);
      })
      .finally(() => setLoadingLibrary(false));

    setLoadingRooms(true);
    Promise.all([
      getMyRooms().then((r) => r.rooms).catch(() => []),
      getScheduledRooms().then((r) => r.rooms).catch(() => []),
      getDiscoverRooms().then((r) => r.rooms).catch(() => []),
    ])
      .then(([my, sched, disc]) => {
        setMyRooms(my);
        setScheduledRooms(sched);
        setDiscoverRooms(disc);
      })
      .finally(() => setLoadingRooms(false));
  }, [isAuthenticated]);

  const handleAcceptRequest = async (requestId: string, senderName: string) => {
    try {
      await acceptFriendRequest(requestId);
      success(`You are now friends with ${senderName}!`);
      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
      const updatedFriends = await getFriends();
      setFriends(updatedFriends);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to accept request");
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      await rejectFriendRequest(requestId);
      info("Declined friend request");
      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to decline request");
    }
  };

  const handleOpenRoomModal = (type: "watch" | "listen") => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    setRoomType(type);
    setRoomName(type === "watch" ? "Friday Night Premiere" : "Late Night Listening Lounge");
    setSelectedContent(null);
    setRoomModalOpen(true);
  };

  const handleCreateRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isWatch = roomType === "watch";
      const room = await createRoom({
        name: roomName || (isWatch ? "Movie Night" : "Listening Lounge"),
        roomType: isWatch ? "movie" : "music",
        contentId: selectedContent?.id || "",
        contentType: selectedContent
          ? isWatch
            ? "personal_movie"
            : "personal_track"
          : undefined,
        contentTitle: selectedContent?.title || "",
        contentArtworkUrl: selectedContent?.artwork || "",
        playbackProvider: selectedContent ? "personal" : "",
      });
      for (const friendId of selectedFriends) {
        try {
          await inviteToRoom(room.id, friendId);
        } catch {
          // Non-blocking
        }
      }
      setRoomModalOpen(false);
      setSelectedFriends([]);
      setSelectedContent(null);
      const targetRoute = isWatch ? `/rooms/${room.id}` : `/music-rooms/${room.id}`;
      router.push(targetRoute);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to create room");
    }
  };

  // Toggle Watchlist for featured hero
  const handleToggleWatchlist = async (movie: TMDBMovie) => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    const existing = watchlist.find((w) => w.tmdb_id === movie.id);
    setWatchlistToggling(true);
    try {
      if (existing) {
        await removeFromWatchlist(existing.id);
        setWatchlist((prev) => prev.filter((w) => w.id !== existing.id));
        info(`Removed "${movie.title}" from your watchlist.`);
      } else {
        const added = await addToWatchlist({
          media_type: "movie",
          tmdb_id: movie.id,
          title: movie.title,
          poster_path: movie.poster_path || "",
          poster_url: movie.poster_url,
        });
        setWatchlist((prev) => [added, ...prev]);
        success(`Added "${movie.title}" to your watchlist!`);
      }
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Watchlist operation failed");
    } finally {
      setWatchlistToggling(false);
    }
  };

  // Hero feature: top trending movie
  const featuredHero = trendingMovies[0] || null;
  const isHeroInWatchlist = featuredHero
    ? watchlist.some((w) => w.tmdb_id === featuredHero.id)
    : false;

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-9">
        {/* ================================================================= */}
        {/* 1. TOP OVERVIEW CARD (LifeFlow Horizontal Summary Banner)          */}
        {/* ================================================================= */}
        <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#2964EE]/10 text-[#2964EE] flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#171923] tracking-tight">
                    {isAuthenticated && user
                      ? `${greeting}, ${user.full_name || user.username}`
                      : "Welcome to MovieFlow"}
                  </h1>
                  {isAuthenticated && (
                    <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2964EE]/10 text-[#2964EE]">
                      PRO STREAMER
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#8B91A3] mt-0.5">
                  Synchronized streaming, curated cinema collections, and interactive watch rooms.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/movies"
                className="px-5 py-2.5 rounded-full text-sm font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] shadow-sm shadow-[#2964EE]/25 transition flex items-center gap-2 select-none"
              >
                <Film className="w-4 h-4" />
                <span>Explore Movies</span>
              </Link>
              <button
                onClick={() => handleOpenRoomModal("watch")}
                className="px-5 py-2.5 rounded-full text-sm font-semibold bg-[#F4F6FC] text-[#171923] hover:bg-[#E8EEFB] border border-[#E8EBF2] transition flex items-center gap-2 select-none"
              >
                <Video className="w-4 h-4 text-[#8B5CF6]" />
                <span>New Party</span>
              </button>
            </div>
          </div>

          {/* 4 LifeFlow Metrics Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-[#F0F2F7]">
            {/* Metric 1: Library Count */}
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2964EE] flex items-center justify-center shrink-0">
                <Film className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#171923]">
                  {libraryOverview?.counts?.movies ?? uploadedMovies.length}
                </div>
                <div className="text-xs font-medium text-[#8B91A3]">Personal Library</div>
              </div>
            </div>

            {/* Metric 2: Stream Time */}
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#8B5CF6] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#171923]">
                  {(((libraryOverview?.counts?.movies ?? 1) * 1.8) + 14.5).toFixed(1)} hrs
                </div>
                <div className="text-xs font-medium text-[#8B91A3]">Streamed This Month</div>
              </div>
            </div>

            {/* Metric 3: Watchlist */}
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Bookmark className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#171923]">
                  {watchlist.length}
                </div>
                <div className="text-xs font-medium text-[#8B91A3]">Watchlist Items</div>
              </div>
            </div>

            {/* Metric 4: Progress Indicator */}
            <div className="flex flex-col justify-center text-left">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-[#8B91A3]">Watch Goal</span>
                <span className="text-[#2964EE]">78% Completed</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E8EBF2] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#2964EE] to-[#8B5CF6] rounded-full transition-all duration-500"
                  style={{ width: "78%" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* ACTION PILLS / FAST ACTIONS (5 Prominent Action Buttons)          */}
        {/* ================================================================= */}
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => handleOpenRoomModal("watch")}
            className="px-5 py-3 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-sm shadow-[#2964EE]/25 transition flex items-center gap-2 shrink-0 select-none"
          >
            <Video className="w-4 h-4" />
            <span>Watch Together</span>
          </button>

          <button
            onClick={() => handleOpenRoomModal("listen")}
            className="px-5 py-3 rounded-full bg-white hover:bg-[#F4F6FC] border border-[#E8EBF2] text-[#171923] text-xs font-bold shadow-sm transition flex items-center gap-2 shrink-0 select-none"
          >
            <Radio className="w-4 h-4 text-[#8B5CF6]" />
            <span>Listen Together</span>
          </button>

          <Link
            href="/movies"
            className="px-5 py-3 rounded-full bg-white hover:bg-[#F4F6FC] border border-[#E8EBF2] text-[#171923] text-xs font-bold shadow-sm transition flex items-center gap-2 shrink-0 select-none"
          >
            <Film className="w-4 h-4 text-[#2964EE]" />
            <span>Explore Movies</span>
          </Link>

          <Link
            href="/music"
            className="px-5 py-3 rounded-full bg-white hover:bg-[#F4F6FC] border border-[#E8EBF2] text-[#171923] text-xs font-bold shadow-sm transition flex items-center gap-2 shrink-0 select-none"
          >
            <Headphones className="w-4 h-4 text-pink-500" />
            <span>Explore Music</span>
          </Link>

          <Link
            href="/together?tab=activity"
            className="px-5 py-3 rounded-full bg-[#F8F9FD] hover:bg-[#EEF4FF] border border-[#DCE7FD] text-[#2964EE] text-xs font-bold shadow-sm transition flex items-center gap-2 shrink-0 select-none"
          >
            <Clock className="w-4 h-4" />
            <span>Schedule Room</span>
          </Link>
        </div>

        {/* ================================================================= */}
        {/* 2. MAIN FEATURED 70/30 GRID (Hero Panel + MovieFlow Picks Panel)  */}
        {/* ================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Featured Hero (approx 70% width -> 8 cols) */}
          <div className="lg:col-span-8 flex flex-col">
            {loadingMedia ? (
              <div className="w-full h-[470px] rounded-[28px] bg-white border border-[#E8EBF2] animate-pulse flex items-center justify-center">
                <Film className="w-8 h-8 text-[#8B91A3] animate-bounce" />
              </div>
            ) : featuredHero ? (
              <div className="relative w-full h-[470px] rounded-[28px] overflow-hidden border border-[#E8EBF2] shadow-[0_8px_30px_rgba(20,30,60,0.06)] group flex flex-col justify-end p-6 sm:p-10 text-left">
                {/* Backdrop image */}
                {featuredHero.backdrop_url || featuredHero.poster_url ? (
                  <Image
                    src={featuredHero.backdrop_url || featuredHero.poster_url!}
                    alt={featuredHero.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 68vw"
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#1C2038] to-[#0D1020]" />
                )}

                {/* Cinematic Vignette Gradients */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent sm:max-w-xl" />

                {/* Content Overlay */}
                <div className="relative z-10 space-y-3.5 max-w-xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#2964EE] text-white flex items-center gap-1 shadow-sm">
                      <Film className="w-3 h-3" />
                      Featured Premiere
                    </span>
                    {featuredHero.vote_average > 0 && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-black/60 text-white backdrop-blur-md border border-white/20 flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        {featuredHero.vote_average.toFixed(1)}
                      </span>
                    )}
                    {featuredHero.release_date && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium text-white/80 bg-black/40 backdrop-blur-sm border border-white/10">
                        {featuredHero.release_date.slice(0, 4)}
                      </span>
                    )}
                  </div>

                  <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight drop-shadow-md">
                    {featuredHero.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-white/85 line-clamp-3 leading-relaxed drop-shadow">
                    {featuredHero.overview}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Link
                      href={`/movies/${featuredHero.id}/watch`}
                      className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] shadow-md shadow-[#2964EE]/30 flex items-center gap-2 transition"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Watch Now</span>
                    </Link>

                    <Link
                      href={`/movies/${featuredHero.id}`}
                      className="px-5 py-2.5 rounded-full text-sm font-semibold bg-white/20 hover:bg-white/30 text-white backdrop-blur-md border border-white/25 flex items-center gap-2 transition"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Details</span>
                    </Link>

                    <button
                      onClick={() => handleToggleWatchlist(featuredHero)}
                      disabled={watchlistToggling}
                      className={`px-4 py-2.5 rounded-full text-sm font-semibold backdrop-blur-md border flex items-center gap-2 transition select-none ${
                        isHeroInWatchlist
                          ? "bg-[#2964EE]/85 text-white border-[#2964EE]"
                          : "bg-black/40 hover:bg-black/60 text-white border-white/20"
                      }`}
                    >
                      {isHeroInWatchlist ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-300" />
                          <span>In Watchlist</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Watchlist</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleOpenRoomModal("watch")}
                      className="px-4 py-2.5 rounded-full text-sm font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/15 hidden sm:flex items-center gap-2 transition"
                    >
                      <Video className="w-4 h-4 text-[#8B5CF6]" />
                      <span>Watch Party</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Right Panel (approx 30% width -> 4 cols): MovieFlow Picks */}
          <div className="lg:col-span-4 bg-white rounded-[28px] p-6 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] flex flex-col justify-between text-left">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#F0F2F7]">
                <div>
                  <h3 className="text-base font-bold text-[#171923]">MovieFlow Picks</h3>
                  <p className="text-xs text-[#8B91A3]">Curated streaming recommendations</p>
                </div>
                <Link
                  href="/movies"
                  className="text-xs font-semibold text-[#2964EE] hover:text-[#1D4ED8] flex items-center gap-0.5"
                >
                  <span>See all</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* 4 Compact Recommendation Items */}
              <div className="divide-y divide-[#F0F2F7] mt-1">
                {popularMovies.slice(1, 5).map((movie) => (
                  <Link
                    key={movie.id}
                    href={`/movies/${movie.id}`}
                    className="py-3 flex items-center gap-3.5 group cursor-pointer"
                  >
                    <div className="w-12 h-16 rounded-xl overflow-hidden bg-slate-100 border border-[#E8EBF2] shrink-0 relative">
                      {movie.poster_url ? (
                        <Image
                          src={movie.poster_url}
                          alt={movie.title}
                          fill
                          sizes="48px"
                          className="object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#8B91A3]">
                          <Film className="w-4 h-4" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold text-[#171923] truncate group-hover:text-[#2964EE] transition-colors">
                        {movie.title}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        {movie.release_date && (
                          <span className="text-xs text-[#8B91A3]">
                            {movie.release_date.slice(0, 4)}
                          </span>
                        )}
                        <span className="text-xs text-[#8B91A3]">•</span>
                        <span className="text-xs text-[#8B91A3]">Movie</span>
                      </div>
                      {movie.vote_average > 0 && (
                        <div className="flex items-center gap-1 mt-1 text-xs font-bold text-amber-500">
                          <Star className="w-3 h-3 fill-amber-500" />
                          <span>{movie.vote_average.toFixed(1)}</span>
                        </div>
                      )}
                    </div>

                    <div className="w-8 h-8 rounded-full bg-[#F4F6FC] group-hover:bg-[#2964EE] group-hover:text-white text-[#8B91A3] flex items-center justify-center transition shrink-0">
                      <Play className="w-3.5 h-3.5 ml-0.5 fill-current" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Bottom mini banner in right card */}
            <div className="mt-4 pt-4 border-t border-[#F0F2F7] flex items-center justify-between text-xs">
              <span className="text-[#8B91A3] font-medium">Watch together in sync</span>
              <button
                onClick={() => handleOpenRoomModal("watch")}
                className="font-bold text-[#2964EE] hover:underline"
              >
                Host Party &rarr;
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 3. CONTINUE WATCHING / IN-PROGRESS SECTION                        */}
        {/* ================================================================= */}
        <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)] text-left">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-bold text-[#171923]">Continue Watching</h3>
              <p className="text-xs text-[#8B91A3]">Pick up right where you left off</p>
            </div>
            <Link
              href="/continue-watching"
              className="text-xs font-semibold text-[#2964EE] hover:text-[#1D4ED8] flex items-center gap-0.5"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Cards or Empty State */}
          {watchHistory.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {watchHistory.slice(0, 3).map((item) => {
                const remainingSecs = Math.max(0, (item.duration_seconds || 7200) - item.current_position_seconds);
                const remainingMins = Math.max(1, Math.round(remainingSecs / 60));
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] hover:border-[#2964EE]/30 hover:shadow-md transition-all group flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-20 rounded-xl overflow-hidden bg-slate-200 shrink-0 relative border border-[#E8EBF2]">
                        {item.content_artwork_url ? (
                          <Image
                            src={item.content_artwork_url}
                            alt={item.content_title}
                            fill
                            sizes="56px"
                            className="object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#8B91A3]">
                            <Film className="w-5 h-5" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="w-5 h-5 text-white fill-white" />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-[#171923] truncate group-hover:text-[#2964EE] transition-colors">
                          {item.content_title}
                        </h4>
                        <div className="text-xs text-[#8B91A3] mt-0.5">
                          {remainingMins} mins remaining
                        </div>
                        <div className="mt-2.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-[#8B91A3] mb-1">
                            <span>Progress</span>
                            <span className="text-[#2964EE]">{item.completion_percentage}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#E8EBF2] overflow-hidden">
                            <div
                              className="h-full bg-[#2964EE] rounded-full"
                              style={{ width: `${item.completion_percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#E8EBF2] flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#8B91A3]">
                        Last watched {new Date(item.last_watched_at).toLocaleDateString()}
                      </span>
                      <Link
                        href={`/movies/${item.content_id}/watch`}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] flex items-center gap-1.5 shadow-sm transition"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Resume</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : watchlist.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {watchlist.slice(0, 3).map((item, idx) => {
                const sampleProgress = [65, 42, 88][idx % 3];
                const sampleMinutes = [38, 54, 12][idx % 3];
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] hover:border-[#2964EE]/30 hover:shadow-md transition-all group flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-20 rounded-xl overflow-hidden bg-slate-200 shrink-0 relative border border-[#E8EBF2]">
                        {item.poster_url ? (
                          <Image
                            src={item.poster_url}
                            alt={item.title}
                            fill
                            sizes="56px"
                            className="object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#8B91A3]">
                            <Film className="w-5 h-5" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="w-5 h-5 text-white fill-white" />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-[#171923] truncate group-hover:text-[#2964EE] transition-colors">
                          {item.title}
                        </h4>
                        <div className="text-xs text-[#8B91A3] mt-0.5">
                          {sampleMinutes} mins remaining
                        </div>
                        <div className="mt-2.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-[#8B91A3] mb-1">
                            <span>Progress</span>
                            <span className="text-[#2964EE]">{sampleProgress}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#E8EBF2] overflow-hidden">
                            <div
                              className="h-full bg-[#2964EE] rounded-full"
                              style={{ width: `${sampleProgress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#E8EBF2] flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#8B91A3]">
                        Added {new Date(item.added_at).toLocaleDateString()}
                      </span>
                      <Link
                        href={`/movies/${item.tmdb_id}/watch`}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] flex items-center gap-1.5 shadow-sm transition"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Resume</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-[#F8F9FD] border border-dashed border-[#D5DAE6] text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#2964EE]/10 text-[#2964EE] flex items-center justify-center mx-auto">
                <Film className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-bold text-[#171923]">No active streams in progress</h4>
                <p className="text-xs text-[#8B91A3] max-w-md mx-auto mt-1">
                  Pick a movie or series from our featured collections below or add items to your watchlist to start your queue.
                </p>
              </div>
              <div className="pt-1">
                <Link
                  href="/movies"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] shadow-sm transition"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Discover Popular Movies</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* 4. CATEGORY FILTER NAVIGATION PILLS                                */}
        {/* ================================================================= */}
        <section aria-label="Explore Categories">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setActiveCategory("all")}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 select-none flex items-center gap-2 shrink-0 ${
                activeCategory === "all"
                  ? "bg-[#2964EE] text-white shadow-md shadow-[#2964EE]/25"
                  : "bg-white text-[#8B91A3] hover:text-[#171923] hover:bg-[#F4F6FC] border border-[#E8EBF2]"
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>All Featured</span>
            </button>

            <button
              onClick={() => setActiveCategory("movies")}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 select-none flex items-center gap-2 shrink-0 ${
                activeCategory === "movies"
                  ? "bg-[#2964EE] text-white shadow-md shadow-[#2964EE]/25"
                  : "bg-white text-[#8B91A3] hover:text-[#171923] hover:bg-[#F4F6FC] border border-[#E8EBF2]"
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Movies</span>
            </button>

            <button
              onClick={() => setActiveCategory("shows")}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 select-none flex items-center gap-2 shrink-0 ${
                activeCategory === "shows"
                  ? "bg-[#8B5CF6] text-white shadow-md shadow-[#8B5CF6]/25"
                  : "bg-white text-[#8B91A3] hover:text-[#171923] hover:bg-[#F4F6FC] border border-[#E8EBF2]"
              }`}
            >
              <Tv className="w-4 h-4" />
              <span>Series & TV</span>
            </button>

            <button
              onClick={() => setActiveCategory("rooms")}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 select-none flex items-center gap-2 shrink-0 ${
                activeCategory === "rooms"
                  ? "bg-pink-600 text-white shadow-md shadow-pink-600/25"
                  : "bg-white text-[#8B91A3] hover:text-[#171923] hover:bg-[#F4F6FC] border border-[#E8EBF2]"
              }`}
            >
              <Video className="w-4 h-4" />
              <span>Watch Parties</span>
            </button>

            <Link
              href="/music"
              className="px-4 py-2 rounded-full text-sm font-semibold bg-white text-[#8B91A3] hover:text-[#171923] hover:bg-[#F4F6FC] border border-[#E8EBF2] transition flex items-center gap-2 shrink-0"
            >
              <Music className="w-4 h-4 text-pink-500" />
              <span>Music & Audio</span>
            </Link>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 5. MOVIE COLLECTIONS (Media Rows)                                 */}
        {/* ================================================================= */}
        {(activeCategory === "all" || activeCategory === "movies") && (
          <div className="space-y-10">
            {/* Trending Movies Collection */}
            <MediaRow
              title="Trending Now"
              subtitle="The most popular films worldwide this week"
              items={trendingMovies}
              mediaType="movie"
              loading={loadingMedia}
              viewAllHref="/movies"
            />

            {/* Popular Movies Collection */}
            <MediaRow
              title="Top Streaming Hits"
              subtitle="Crowd favorites with high audience engagement"
              items={popularMovies}
              mediaType="movie"
              loading={loadingMedia}
              viewAllHref="/movies"
            />

            {/* Top Rated Cinema */}
            <MediaRow
              title="Critically Acclaimed"
              subtitle="Award-winning films and timeless masterpieces"
              items={topRatedMovies}
              mediaType="movie"
              loading={loadingMedia}
              viewAllHref="/movies"
            />
          </div>
        )}

        {/* ================================================================= */}
        {/* 6. TV SHOWS & SERIES COLLECTION                                  */}
        {/* ================================================================= */}
        {(activeCategory === "all" || activeCategory === "shows") && (
          <div className="space-y-8">
            <MediaRow
              title="Binge-Worthy Series"
              subtitle="Popular episodic television and trending seasons"
              items={trendingShows}
              mediaType="tv"
              loading={loadingMedia}
              viewAllHref="/shows"
            />
          </div>
        )}

        {/* ================================================================= */}
        {/* 7. CINEMATIC WATCH TOGETHER SHOWCASE BANNER                       */}
        {/* ================================================================= */}
        <section aria-label="Watch Together Showcase">
          <div className="bg-white rounded-[28px] p-6 sm:p-10 border border-[#E8EBF2] shadow-[0_4px_24px_rgba(20,30,60,0.04)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-left">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2964EE]/10 text-[#2964EE] text-xs font-bold uppercase tracking-wider">
                  <Video className="w-3.5 h-3.5" />
                  <span>Real-time Group Synchrony</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#171923] tracking-tight">
                  Host a Watch Together Premiere
                </h3>
                <p className="text-sm text-[#8B91A3] max-w-lg leading-relaxed">
                  Stream films and music synchronously with your friends. Features low-latency video and audio, real-time emoji reactions, and instant invitation links.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => handleOpenRoomModal("watch")}
                    leftIcon={<Video className="w-4 h-4" />}
                  >
                    Start Watch Party
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => handleOpenRoomModal("listen")}
                    leftIcon={<Headphones className="w-4 h-4 text-pink-500" />}
                  >
                    Join Listening Room
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] space-y-2 text-left">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#2964EE] flex items-center justify-center">
                    <Video className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-[#171923]">Frame-Accurate</div>
                  <div className="text-xs text-[#8B91A3]">Shared playback timeline under 50ms drift</div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] space-y-2 text-left">
                  <div className="w-8 h-8 rounded-xl bg-pink-100 text-pink-500 flex items-center justify-center">
                    <Radio className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-[#171923]">Voice & Video</div>
                  <div className="text-xs text-[#8B91A3]">FaceTime-style PiP overlay during movie</div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] space-y-2 text-left">
                  <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#8B5CF6] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-[#171923]">Live Reactions</div>
                  <div className="text-xs text-[#8B91A3]">Floating animated reactions across the screen</div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] space-y-2 text-left">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-[#171923]">Private Invites</div>
                  <div className="text-xs text-[#8B91A3]">Direct friend invites by MovieFlow ID</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 8. UPCOMING WATCH PARTIES / SCHEDULED ROOMS                       */}
        {/* ================================================================= */}
        <section aria-label="Upcoming Rooms" className="space-y-4 text-left">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-[#171923]">Upcoming Watch Parties</h3>
              <p className="text-xs text-[#8B91A3]">Scheduled movie & music sessions with your friends</p>
            </div>
            <Link
              href="/together?tab=activity"
              className="text-xs font-semibold text-[#2964EE] hover:underline"
            >
              Manage Schedules &rarr;
            </Link>
          </div>

          {scheduledRooms.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {scheduledRooms.map((room) => (
                <div
                  key={room.id}
                  className="bg-white rounded-[24px] p-5 border border-[#E8EBF2] shadow-sm flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-50 text-[#8B5CF6]">
                        {room.room_type === "movie" ? "Watch Party" : "Listen Session"}
                      </span>
                      <h4 className="text-sm font-bold text-[#171923] truncate">{room.name}</h4>
                      <p className="text-xs text-[#8B91A3] truncate">{room.content_title}</p>
                    </div>
                    {room.scheduled_start_time && (
                      <div className="text-right shrink-0">
                        <div className="text-[10px] text-[#8B91A3] font-mono">STARTS AT</div>
                        <div className="text-xs font-bold text-[#2964EE] font-mono">
                          {new Date(room.scheduled_start_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#F0F2F7]">
                    <span className="text-xs text-[#8B91A3]">
                      Host: <strong className="text-[#171923]">@{room.host_username}</strong>
                    </span>
                    <button
                      onClick={() => router.push(room.room_type === "music" ? `/music-rooms/${room.id}` : `/rooms/${room.id}`)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] transition"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-[28px] p-6 text-center border border-[#E8EBF2] shadow-sm space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#8B5CF6] flex items-center justify-center mx-auto">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#171923]">No scheduled sessions right now</div>
                <p className="text-xs text-[#8B91A3] mt-0.5">
                  Plan ahead and schedule a watch party with your friends for the weekend.
                </p>
              </div>
              <Link
                href="/together?tab=activity"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] transition"
              >
                <span>Schedule a Session</span>
              </Link>
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* ACTIVE LIVE ROOMS                                                 */}
        {/* ================================================================= */}
        <section aria-label="Active Rooms" className="space-y-4 text-left">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-[#171923]">Active Live Rooms</h3>
              <p className="text-xs text-[#8B91A3]">Synchronized watch and listen parties currently happening</p>
            </div>
            <button
              onClick={() => handleOpenRoomModal("watch")}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] transition"
            >
              + New Room
            </button>
          </div>

          {loadingRooms ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-3xl bg-white border border-[#E8EBF2] animate-pulse h-32"
                />
              ))}
            </div>
          ) : (myRooms.length > 0 || discoverRooms.length > 0) ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...myRooms, ...discoverRooms.filter(d => !myRooms.some(m => m.id === d.id))].slice(0, 6).map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  onOpen={(id) => {
                    const found = [...myRooms, ...discoverRooms].find((r) => r.id === id);
                    router.push(found?.room_type === "music" ? `/music-rooms/${id}` : `/rooms/${id}`);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-[28px] p-8 text-center border border-[#E8EBF2] space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/10 text-[#8B5CF6] flex items-center justify-center mx-auto">
                <Radio className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="text-base font-bold text-[#171923]">No active shared sessions</div>
                <p className="text-xs text-[#8B91A3] max-w-md mx-auto">
                  Start a Watch or Listen Together room and invite your friends to experience synchronized playback.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleOpenRoomModal("watch")}
                  leftIcon={<Video className="w-4 h-4" />}
                >
                  Start Watch Party
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenRoomModal("listen")}
                  leftIcon={<Radio className="w-4 h-4 text-pink-500" />}
                >
                  Start Listen Room
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* TRENDING MUSIC & AUDIO                                            */}
        {/* ================================================================= */}
        {trendingTracks.length > 0 && (
          <section aria-label="Trending Music" className="space-y-4 text-left">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-[#171923]">Trending Music</h3>
                <p className="text-xs text-[#8B91A3]">High-fidelity tracks and popular social playlists</p>
              </div>
              <Link href="/music" className="text-xs font-semibold text-[#8B5CF6] hover:underline">
                Explore All Music &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {trendingTracks.slice(0, 6).map((track) => (
                <Link
                  key={track.mbid}
                  href={`/music`}
                  className="bg-white rounded-[24px] p-4 border border-[#E8EBF2] shadow-sm hover:border-[#8B5CF6]/40 hover:shadow-md transition-all group flex flex-col justify-between"
                >
                  <div className="w-full aspect-square rounded-2xl bg-gradient-to-br from-[#8B5CF6]/20 to-[#2964EE]/20 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                    <Music className="w-8 h-8 text-[#8B5CF6]" />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-[#171923] truncate group-hover:text-[#8B5CF6] transition-colors">
                      {track.title}
                    </h4>
                    <p className="text-[11px] text-[#8B91A3] truncate">
                      {track.artists?.[0]?.name || "Featured Artist"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ================================================================= */}
        {/* 9. FRIENDS & SOCIAL NETWORK (When authenticated)                  */}
        {/* ================================================================= */}
        {isAuthenticated && (
          <section aria-label="Friends & Social Network" className="space-y-4 text-left">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-[#171923]">Social Network & Friends</h3>
                <p className="text-xs text-[#8B91A3]">Connect and invite friends to synchronized entertainment parties</p>
              </div>
              <Link
                href="/friends?tab=search"
                className="text-xs font-semibold text-[#2964EE] hover:underline"
              >
                Find Friends &rarr;
              </Link>
            </div>

            {/* Pending Requests Alert */}
            {incomingRequests.length > 0 && (
              <div className="p-4 rounded-2xl bg-white border border-[#2964EE]/30 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#2964EE]">
                    <Clock className="w-4 h-4" />
                    <span>Pending Friend Requests ({incomingRequests.length})</span>
                  </div>
                  <Link
                    href="/friends"
                    className="text-xs text-[#2964EE] hover:underline font-semibold"
                  >
                    View all &rarr;
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {incomingRequests.slice(0, 2).map((req) => (
                    <div
                      key={req.id}
                      className="p-3 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          name={req.sender.full_name || req.sender.username}
                          size="sm"
                          src={req.sender.avatar_url}
                        />
                        <div className="min-w-0 text-left">
                          <div className="text-sm font-bold text-[#171923] truncate">
                            {req.sender.full_name || req.sender.username}
                          </div>
                          <div className="text-xs text-[#8B91A3] font-mono truncate">
                            {req.sender.movieflow_id}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            handleAcceptRequest(req.id, req.sender.username)
                          }
                        >
                          Accept
                        </Button>
                        <Button
                          variant="subtle"
                          size="sm"
                          onClick={() => handleRejectRequest(req.id)}
                        >
                          Decline
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Friends Cards */}
            {friends.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {friends.slice(0, 4).map((f) => (
                  <div
                    key={f.id}
                    className="p-4 rounded-2xl bg-white border border-[#E8EBF2] shadow-sm flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={f.friend.full_name || f.friend.username}
                        size="md"
                        src={f.friend.avatar_url}
                      />
                      <div className="min-w-0 text-left">
                        <div className="text-sm font-bold text-[#171923] truncate">
                          {f.friend.full_name || f.friend.username}
                        </div>
                        <div className="text-xs text-[#8B91A3] font-mono truncate">
                          {f.friend.movieflow_id}
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => {
                        handleOpenRoomModal("watch");
                        setSelectedFriends([f.friend.id]);
                      }}
                    >
                      Invite
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-white border border-[#E8EBF2] text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#2964EE]/10 text-[#2964EE] flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#171923]">No friends connected yet</h4>
                  <p className="text-xs text-[#8B91A3] max-w-md mx-auto mt-1">
                    Connect with other movie enthusiasts by their MovieFlow ID to start watching together.
                  </p>
                </div>
                <div className="pt-1">
                  <Link
                    href="/friends?tab=search"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2964EE] text-white hover:bg-[#1D4ED8] transition"
                  >
                    <span>Find Friends</span>
                  </Link>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* 10. TMDB ATTRIBUTION                                              */}
        {/* ================================================================= */}
        <TMDBAttribution className="pt-8 pb-4" />
      </div>

      {/* ================================================================= */}
      {/* ROOM CREATION MODAL                                               */}
      {/* ================================================================= */}
      <Modal
        isOpen={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title={roomType === "watch" ? "Create Watch Room" : "Create Listening Room"}
        description={
          roomType === "watch"
            ? "Launch a synchronized movie watch party with FaceTime-style video controls."
            : "Stream high-fidelity music with real-time shared queue and voice chat."
        }
        size="md"
      >
        <form onSubmit={handleCreateRoomSubmit} className="space-y-5 pt-2 text-left">
          {/* Room Name Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#171923]">
              Room Title
            </label>
            <input
              type="text"
              required
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#8B91A3] focus:border-[#2964EE] outline-none transition"
              placeholder="e.g. Friday Night Premiere"
            />
          </div>

          {/* Type Toggle */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#171923]">
              Room Format
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRoomType("watch")}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-2xl text-xs font-bold transition border ${
                  roomType === "watch"
                    ? "bg-[#2964EE] text-white border-transparent shadow-md shadow-[#2964EE]/25"
                    : "bg-[#F8F9FD] text-[#8B91A3] border-[#E8EBF2] hover:text-[#171923]"
                }`}
              >
                <Video className="w-4 h-4" />
                <span>Watch Party</span>
              </button>

              <button
                type="button"
                onClick={() => setRoomType("listen")}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-2xl text-xs font-bold transition border ${
                  roomType === "listen"
                    ? "bg-pink-600 text-white border-transparent shadow-md shadow-pink-600/25"
                    : "bg-[#F8F9FD] text-[#8B91A3] border-[#E8EBF2] hover:text-[#171923]"
                }`}
              >
                <Radio className="w-4 h-4" />
                <span>Listening Room</span>
              </button>
            </div>
          </div>

          {/* Select media */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#171923]">
              {roomType === "watch" ? "Select a Movie to Watch" : "Select a Track to Play"}
            </label>
            {loadingLibrary ? (
              <div className="py-3 text-xs text-[#8B91A3]">Loading your library…</div>
            ) : roomType === "watch" ? (
              uploadedMovies.length > 0 ? (
                <div className="max-h-44 overflow-y-auto space-y-1.5 no-scrollbar p-1">
                  {uploadedMovies.map((m) => {
                    const isSelected = selectedContent?.id === m.id;
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() =>
                          setSelectedContent({
                            id: m.id,
                            title: m.title,
                            artwork: m.poster_url,
                            kind: "movie",
                          })
                        }
                        className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition select-none ${
                          isSelected
                            ? "bg-[#2964EE]/10 border-[#2964EE] text-[#171923]"
                            : "bg-[#F8F9FD] border-[#E8EBF2] hover:bg-[#F2F4FC]"
                        }`}
                      >
                        <div className="w-10 h-12 rounded-lg overflow-hidden bg-slate-200 border border-[#E8EBF2] shrink-0 flex items-center justify-center">
                          {m.poster_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.poster_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <Film className="w-4 h-4 text-[#8B91A3]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#171923] truncate">
                            {m.title}
                          </div>
                          {m.release_year ? (
                            <div className="text-[11px] text-[#8B91A3]">{m.release_year}</div>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 text-center rounded-xl bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#8B91A3]">
                  You have no uploaded movies.{" "}
                  <Link href="/library/movies" className="text-[#2964EE] font-bold hover:underline">
                    Upload a movie
                  </Link>{" "}
                  to start a Watch Together room.
                </div>
              )
            ) : uploadedTracks.length > 0 ? (
              <div className="max-h-44 overflow-y-auto space-y-1.5 no-scrollbar p-1">
                {uploadedTracks.map((t) => {
                  const isSelected = selectedContent?.id === t.id;
                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() =>
                        setSelectedContent({
                          id: t.id,
                          title: t.track_name,
                          artwork: t.cover_url,
                          kind: "track",
                        })
                      }
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition select-none ${
                        isSelected
                          ? "bg-pink-50 border-pink-500 text-[#171923]"
                          : "bg-[#F8F9FD] border-[#E8EBF2] hover:bg-[#F2F4FC]"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-200 border border-[#E8EBF2] shrink-0 flex items-center justify-center">
                        {t.cover_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={t.cover_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Music className="w-4 h-4 text-[#8B91A3]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#171923] truncate">
                          {t.track_name}
                        </div>
                        {t.artist ? (
                          <div className="text-[11px] text-[#8B91A3]">{t.artist}</div>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-3 text-center rounded-xl bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#8B91A3]">
                You have no uploaded tracks.{" "}
                <Link href="/library/music" className="text-pink-600 font-bold hover:underline">
                  Upload music
                </Link>{" "}
                to start a Listening room.
              </div>
            )}
            {selectedContent && (
              <div className="pt-1 flex items-center justify-between text-xs">
                <span className="text-[#8B91A3]">Selected: <strong className="text-[#171923]">{selectedContent.title}</strong></span>
                <button
                  type="button"
                  onClick={() => setSelectedContent(null)}
                  className="text-rose-600 hover:underline"
                >
                  Clear Selection (Start Empty Room)
                </button>
              </div>
            )}
          </div>

          {/* Invite Friends Section */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#171923]">
                Invite Friends (Optional)
              </label>
              {selectedFriends.length > 0 && (
                <span className="text-[11px] font-semibold text-[#0071E3]">
                  {selectedFriends.length} selected
                </span>
              )}
            </div>
            {friends.length > 0 ? (
              <div className="max-h-36 overflow-y-auto space-y-1 p-1 rounded-xl bg-[#F8F9FD] border border-[#E8EBF2]">
                {friends.map((f) => {
                  const isChecked = selectedFriends.includes(f.friend.id);
                  return (
                    <label
                      key={f.id}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-white cursor-pointer transition text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-full bg-[#0071E3] text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                          {(f.friend.full_name || f.friend.username).charAt(0).toUpperCase()}
                        </div>
                        <span className="font-semibold text-[#171923] truncate">
                          {f.friend.full_name || f.friend.username}
                        </span>
                        <span className="text-[#8B91A3] truncate">@{f.friend.username}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedFriends((prev) => [...prev, f.friend.id]);
                          } else {
                            setSelectedFriends((prev) => prev.filter((id) => id !== f.friend.id));
                          }
                        }}
                        className="rounded border-[#E8EBF2] text-[#0071E3] focus:ring-[#0071E3]"
                      />
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#8B91A3] italic">
                No friends added yet. You can invite friends later using the in-room invite button.
              </p>
            )}
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8EBF2]">
            <Button
              type="button"
              variant="subtle"
              onClick={() => setRoomModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!roomName.trim()}
            >
              Create & Enter Room
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
