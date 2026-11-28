"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/navigation/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/store/authStore";
import {
  getMyRooms,
  getDiscoverRooms,
  getScheduledRooms,
  createRoom,
  inviteToRoom,
  Room,
} from "@/lib/roomApi";
import { getFriends } from "@/lib/socialApi";
import { getTrendingMovies, getPopularMovies } from "@/lib/entertainmentApi";
import { getMusicTrending } from "@/lib/musicApi";
import { Friendship } from "@/types/social";
import {
  Users,
  Video,
  Radio,
  Plus,
  Calendar,
  Clock,
  Sparkles,
  ArrowRight,
  Play,
  Film,
  Music,
  Lock,
  Globe,
  Check,
  Search,
  X,
  Loader2,
  RefreshCw,
  Share2,
} from "lucide-react";

function TogetherContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const { user, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  const [activeTab, setActiveTab] = useState<"watch" | "listen" | "activity">("watch");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [scheduledRooms, setScheduledRooms] = useState<Room[]>([]);
  const [discoverRooms, setDiscoverRooms] = useState<Room[]>([]);
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Room Dialog
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createType, setCreateType] = useState<"movie" | "music">("movie");
  const [createName, setCreateName] = useState("");
  const [createVisibility, setCreateVisibility] = useState<"public" | "private">("public");
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [selectedContent, setSelectedContent] = useState<{
    id: string;
    title: string;
    type: "movie" | "track";
    artwork?: string;
  } | null>(null);

  // Content picker list
  const [catalogItems, setCatalogItems] = useState<
    { id: string; title: string; type: "movie" | "track"; artwork?: string }[]
  >([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?next=/together");
    }
  }, [authLoading, isAuthenticated, router]);

  // Sync tab with URL query parameter
  useEffect(() => {
    if (tabParam === "watch" || tabParam === "listen" || tabParam === "activity") {
      setActiveTab(tabParam);
      setCreateType(tabParam === "listen" ? "music" : "movie");
    }
    if (searchParams.get("create") === "1") {
      setCreateType(tabParam === "listen" ? "music" : "movie");
      setCreateModalOpen(true);
    }
  }, [tabParam, searchParams]);

  const fetchTogetherData = useCallback(async () => {
    try {
      setLoading(true);
      const [myRes, discRes, schedRes, friendsRes] = await Promise.allSettled([
        getMyRooms(),
        getDiscoverRooms(),
        getScheduledRooms(),
        getFriends(),
      ]);

      if (myRes.status === "fulfilled") setRooms(myRes.value.rooms || []);
      if (discRes.status === "fulfilled") setDiscoverRooms(discRes.value.rooms || []);
      if (schedRes.status === "fulfilled") setScheduledRooms(schedRes.value.rooms || []);
      if (friendsRes.status === "fulfilled") setFriends(friendsRes.value || []);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTogetherData();
    }
  }, [isAuthenticated, fetchTogetherData]);

  // Load content suggestions when opening modal
  useEffect(() => {
    if (createModalOpen) {
      setCatalogLoading(true);
      if (createType === "movie") {
        getTrendingMovies(1)
          .then((res) => {
            const items = (res.results || []).slice(0, 10).map((m: any) => ({
              id: String(m.id),
              title: m.title || "Untitled",
              type: "movie" as const,
              artwork: m.poster_path ? `https://image.tmdb.org/t/p/w300${m.poster_path}` : undefined,
            }));
            setCatalogItems(items);
            if (items.length > 0 && !selectedContent) {
              setSelectedContent(items[0]);
            }
          })
          .catch(() => {})
          .finally(() => setCatalogLoading(false));
      } else {
        getMusicTrending(1)
          .then((res) => {
            const items = (res.results || []).slice(0, 10).map((t: any) => ({
              id: t.mbid || String(t.id || "track-1"),
              title: `${t.title} - ${t.artist?.name || "Various"}`,
              type: "track" as const,
              artwork: t.artwork_url,
            }));
            setCatalogItems(items);
            if (items.length > 0 && !selectedContent) {
              setSelectedContent(items[0]);
            }
          })
          .catch(() => {})
          .finally(() => setCatalogLoading(false));
      }
    }
  }, [createModalOpen, createType, selectedContent]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) {
      setErrorMsg("Please provide a room name.");
      return;
    }

    let scheduledIso: string | undefined = undefined;
    if (isScheduled) {
      if (!scheduleDate || !scheduleTime) {
        setErrorMsg("Please specify both a date and time for the scheduled party.");
        return;
      }
      const dt = new Date(`${scheduleDate}T${scheduleTime}`);
      if (isNaN(dt.getTime()) || dt.getTime() <= Date.now()) {
        setErrorMsg("Scheduled time must be in the future.");
        return;
      }
      scheduledIso = dt.toISOString();
    }

    try {
      setSubmitting(true);
      setErrorMsg(null);

      const newRoom = await createRoom({
        name: createName.trim(),
        roomType: createType,
        contentType: selectedContent ? (createType === "movie" ? "personal_movie" : "personal_track") : undefined,
        contentId: selectedContent ? selectedContent.id : "",
        contentTitle: selectedContent ? selectedContent.title : "",
        contentArtworkUrl: selectedContent?.artwork || "",
        playbackProvider: selectedContent ? "personal" : "",
        visibility: createVisibility,
        scheduledStartTime: scheduledIso,
      });

      // Send invitations to selected friends
      if (selectedFriends.length > 0) {
        await Promise.allSettled(
          selectedFriends.map((friendId) => inviteToRoom(newRoom.id, friendId))
        );
      }

      setCreateModalOpen(false);
      resetModalState();

      if (isScheduled) {
        await fetchTogetherData();
        setActiveTab("activity");
      } else {
        const targetRoute =
          newRoom.room_type === "music" || createType === "music"
            ? `/music-rooms/${newRoom.id}`
            : `/rooms/${newRoom.id}`;
        router.push(targetRoute);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create room.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetModalState = () => {
    setCreateName("");
    setIsScheduled(false);
    setScheduleDate("");
    setScheduleTime("");
    setSelectedFriends([]);
    setSelectedContent(null);
    setErrorMsg(null);
  };

  const watchRooms = [
    ...rooms.filter((r) => r.room_type === "movie"),
    ...discoverRooms.filter((r) => r.room_type === "movie" && !rooms.some((mr) => mr.id === r.id)),
  ];

  const listenRooms = [
    ...rooms.filter((r) => r.room_type === "music"),
    ...discoverRooms.filter((r) => r.room_type === "music" && !rooms.some((mr) => mr.id === r.id)),
  ];

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 text-left">
        {/* Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E8EBF2] rounded-[30px] p-6 sm:p-8 shadow-[0_12px_36px_rgba(20,30,60,0.04)]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#EEF4FF] flex items-center justify-center text-[#2964EE]">
                <Users className="w-6 h-6" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171923] tracking-tight">
                Together Hub
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#8B91A3] max-w-xl">
              Watch movies and listen to music synchronized with friends in real-time rooms.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                setIsScheduled(false);
                setCreateType(activeTab === "listen" ? "music" : "movie");
                setCreateModalOpen(true);
              }}
              className="px-5 py-2.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-blue-500/20 transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create Room</span>
            </button>
            <button
              onClick={() => {
                setIsScheduled(true);
                setCreateType(activeTab === "listen" ? "music" : "movie");
                setCreateModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-full border border-[#E8EBF2] bg-[#F8F9FD] hover:bg-[#EEF2FA] text-xs font-semibold text-[#171923] transition flex items-center gap-2"
            >
              <Calendar className="w-4 h-4 text-[#2964EE]" />
              <span>Schedule Session</span>
            </button>
          </div>
        </div>

        {/* 3 Main Tabs */}
        <div className="flex items-center gap-2 border-b border-[#E8EBF2] pb-3">
          <button
            onClick={() => {
              setActiveTab("watch");
              router.replace("/together?tab=watch");
            }}
            className={`px-5 py-2 rounded-full text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "watch"
                ? "bg-[#2964EE] text-white shadow-sm"
                : "text-[#8B91A3] hover:text-[#171923] hover:bg-white"
            }`}
          >
            <Video className="w-4 h-4" />
            <span>Watch Together</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 font-mono">
              {watchRooms.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("listen");
              router.replace("/together?tab=listen");
            }}
            className={`px-5 py-2 rounded-full text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "listen"
                ? "bg-[#2964EE] text-white shadow-sm"
                : "text-[#8B91A3] hover:text-[#171923] hover:bg-white"
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Listen Together</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 font-mono">
              {listenRooms.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("activity");
              router.replace("/together?tab=activity");
            }}
            className={`px-5 py-2 rounded-full text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "activity"
                ? "bg-[#2964EE] text-white shadow-sm"
                : "text-[#8B91A3] hover:text-[#171923] hover:bg-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Activity & Schedules</span>
            {scheduledRooms.length > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 font-mono">
                {scheduledRooms.length}
              </span>
            )}
          </button>
        </div>

        {/* Tab 1: WATCH TOGETHER */}
        {activeTab === "watch" && (
          <div className="space-y-6">
            {watchRooms.length === 0 ? (
              <div className="bg-white border border-[#E8EBF2] rounded-[28px] p-12 text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 rounded-full bg-[#EEF4FF] flex items-center justify-center mx-auto text-[#2964EE]">
                  <Video className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-[#171923]">No Active Watch Rooms</h2>
                  <p className="text-xs text-[#8B91A3] max-w-md mx-auto">
                    Start a synchronized movie room and invite your friends, or schedule a movie night for later.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setCreateType("movie");
                    setCreateModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#2964EE] text-white text-xs font-bold shadow-md shadow-blue-500/20"
                >
                  Create Movie Room
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {watchRooms.map((room) => (
                  <div
                    key={room.id}
                    className="bg-white border border-[#E8EBF2] rounded-[24px] p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              room.status === "live" ? "bg-emerald-500 animate-pulse" : "bg-amber-400"
                            }`}
                          />
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B91A3]">
                            {room.status === "live" ? "Live Streaming" : "Waiting for Host"}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-[#8B91A3]">
                          {room.visibility}
                        </span>
                      </div>

                      <div className="flex gap-3">
                        {room.content_artwork_url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={room.content_artwork_url}
                            alt={room.name}
                            className="w-14 h-20 rounded-xl object-cover border border-[#E8EBF2]"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1 text-left">
                          <h3 className="text-sm font-bold text-[#171923] truncate">{room.name}</h3>
                          <p className="text-xs text-[#8B91A3] truncate">{room.content_title}</p>
                          <div className="text-[11px] text-[#8B91A3] flex items-center gap-1.5 pt-1">
                            <Avatar name={room.host_username} size="xs" />
                            <span>Host: @{room.host_username}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#E8EBF2] flex items-center justify-between">
                      <span className="text-[11px] text-[#8B91A3] font-medium">
                        {room.participant_count} / {room.max_participants} watching
                      </span>
                      <Link
                        href={`/rooms/${room.id}`}
                        className="px-4 py-1.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
                      >
                        <span>Join Room</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: LISTEN TOGETHER */}
        {activeTab === "listen" && (
          <div className="space-y-6">
            {listenRooms.length === 0 ? (
              <div className="bg-white border border-[#E8EBF2] rounded-[28px] p-12 text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 rounded-full bg-[#EEF4FF] flex items-center justify-center mx-auto text-[#2964EE]">
                  <Radio className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-[#171923]">No Active Listen Rooms</h2>
                  <p className="text-xs text-[#8B91A3] max-w-md mx-auto">
                    Start a shared music lounge, broadcast tracks, and vibe together in real time.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setCreateType("music");
                    setCreateModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#2964EE] text-white text-xs font-bold shadow-md shadow-blue-500/20"
                >
                  Create Music Lounge
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {listenRooms.map((room) => (
                  <div
                    key={room.id}
                    className="bg-white border border-[#E8EBF2] rounded-[24px] p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B91A3]">
                            Music Lounge
                          </span>
                        </div>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-[#8B91A3]">
                          {room.visibility}
                        </span>
                      </div>

                      <div className="flex gap-3">
                        <div className="w-14 h-14 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 shrink-0">
                          <Music className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1 text-left">
                          <h3 className="text-sm font-bold text-[#171923] truncate">{room.name}</h3>
                          <p className="text-xs text-[#8B91A3] truncate">{room.content_title}</p>
                          <div className="text-[11px] text-[#8B91A3] flex items-center gap-1.5 pt-0.5">
                            <Avatar name={room.host_username} size="xs" />
                            <span>Host: @{room.host_username}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#E8EBF2] flex items-center justify-between">
                      <span className="text-[11px] text-[#8B91A3] font-medium">
                        {room.participant_count} listening
                      </span>
                      <Link
                        href={`/music-rooms/${room.id}`}
                        className="px-4 py-1.5 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-purple-500/20"
                      >
                        <span>Tune In</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: ACTIVITY & SCHEDULED SESSIONS */}
        {activeTab === "activity" && (
          <div className="space-y-6">
            {/* Scheduled Sessions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#171923] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#2964EE]" />
                  <span>Upcoming Scheduled Watch Parties</span>
                </h2>
                <button
                  onClick={() => {
                    setIsScheduled(true);
                    setCreateModalOpen(true);
                  }}
                  className="text-xs text-[#2964EE] hover:underline font-bold"
                >
                  + Schedule new
                </button>
              </div>

              {scheduledRooms.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white border border-[#E8EBF2] text-center text-xs text-[#8B91A3]">
                  No upcoming watch parties scheduled. Use the Schedule button to plan sessions with friends.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {scheduledRooms.map((sr) => {
                    const dateFormatted = sr.scheduled_start_time
                      ? new Date(sr.scheduled_start_time).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "TBD";

                    return (
                      <div
                        key={sr.id}
                        className="p-5 rounded-2xl bg-white border border-[#E8EBF2] flex items-start justify-between gap-4 shadow-xs"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <span className="text-[10px] uppercase font-bold text-[#2964EE] tracking-wider">
                            {sr.room_type === "movie" ? "Movie Night" : "Listening Session"}
                          </span>
                          <h3 className="text-sm font-bold text-[#171923] truncate">{sr.name}</h3>
                          <p className="text-xs text-[#8B91A3] truncate">{sr.content_title}</p>
                          <div className="flex items-center gap-1.5 text-xs text-[#171923] font-semibold pt-1">
                            <Clock className="w-3.5 h-3.5 text-[#2964EE]" />
                            <span>{dateFormatted}</span>
                          </div>
                        </div>

                        <Link
                          href={sr.room_type === "music" ? `/music-rooms/${sr.id}` : `/rooms/${sr.id}`}
                          className="px-4 py-2 rounded-full border border-[#E8EBF2] hover:bg-[#F8F9FD] text-xs font-semibold text-[#171923] shrink-0"
                        >
                          View Room
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Friends Activity */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#171923] flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                <span>Your Friends Network ({friends.length})</span>
              </h2>

              {friends.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white border border-[#E8EBF2] text-center text-xs text-[#8B91A3]">
                  You have not connected with any friends yet. Share your MovieFlow ID or find friends in Explore.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {friends.map((f) => {
                    const other = f.friend;
                    return (
                      <div
                        key={f.id}
                        className="p-3.5 rounded-2xl bg-white border border-[#E8EBF2] flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar
                            name={other.full_name || other.username}
                            size="sm"
                            src={other.avatar_url}
                          />
                          <div className="min-w-0 text-left">
                            <div className="text-xs font-bold text-[#171923] truncate">
                              {other.full_name || other.username}
                            </div>
                            <div className="text-[10px] text-[#8B91A3] font-mono">
                              {other.movieflow_id}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            setSelectedFriends([other.id]);
                            setCreateModalOpen(true);
                          }}
                          className="text-[11px] font-bold text-[#2964EE] hover:underline"
                        >
                          Invite to Room
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Create / Schedule Room Modal */}
        {createModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-[#E8EBF2] rounded-[32px] w-full max-w-lg p-6 sm:p-8 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="absolute top-6 right-6 p-1.5 rounded-full hover:bg-[#F8F9FD] text-[#8B91A3] hover:text-[#171923]"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1 text-left">
                <span className="text-[11px] uppercase font-bold text-[#2964EE] tracking-wider">
                  {isScheduled ? "Schedule For Later" : "Real-Time Room"}
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#171923]">
                  {isScheduled ? "Schedule a Room Session" : "Create Entertainment Room"}
                </h2>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-2xl bg-red-50 text-red-600 text-xs font-medium border border-red-200">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleCreateRoom} className="space-y-4 text-left">
                {/* 1. Mode Select: Watch vs Listen */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#171923]">Session Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCreateType("movie")}
                      className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                        createType === "movie"
                          ? "bg-[#2964EE] text-white border-[#2964EE] shadow-md shadow-blue-500/20"
                          : "bg-[#F8F9FD] text-[#171923] border-[#E8EBF2] hover:bg-[#EEF2FA]"
                      }`}
                    >
                      <Video className="w-4 h-4" />
                      <span>Watch Movies</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateType("music")}
                      className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                        createType === "music"
                          ? "bg-gradient-to-r from-[#8B5CF6] to-[#A855F7] text-white border-[#8B5CF6] shadow-md shadow-purple-500/20"
                          : "bg-[#F8F9FD] text-[#171923] border-[#E8EBF2] hover:bg-[#EEF2FA]"
                      }`}
                    >
                      <Radio className="w-4 h-4" />
                      <span>Listen Music (Apple Style)</span>
                    </button>
                  </div>
                </div>

                {/* 2. Room Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#171923]">Room Name</label>
                  <input
                    type="text"
                    required
                    placeholder={
                      createType === "music"
                        ? "e.g. Late Night Beats Listening Lounge"
                        : "e.g. Interstellar Friday Watch Party"
                    }
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    className="w-full px-4 py-3 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] focus:bg-white focus:border-[#2964EE] focus:outline-none"
                  />
                </div>

                {/* 3. Content Selection (Optional) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#171923]">
                      Select {createType === "movie" ? "Movie / Show" : "Track / Playlist"} (Optional)
                    </label>
                    {selectedContent && (
                      <button
                        type="button"
                        onClick={() => setSelectedContent(null)}
                        className="text-[11px] font-semibold text-[#2964EE] hover:underline"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                  {catalogLoading ? (
                    <div className="p-4 rounded-2xl bg-[#F8F9FD] text-center text-xs text-[#8B91A3]">
                      Loading catalog items...
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1 border border-[#E8EBF2] rounded-2xl bg-[#F8F9FD]">
                      <div
                        onClick={() => setSelectedContent(null)}
                        className={`p-2.5 rounded-xl border text-xs flex items-center gap-2.5 cursor-pointer transition ${
                          selectedContent === null
                            ? "bg-white border-[#2964EE] shadow-sm ring-1 ring-[#2964EE]"
                            : "bg-white/60 border-transparent hover:bg-white"
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#F0F2F7] overflow-hidden shrink-0 flex items-center justify-center text-[#8B91A3]">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <span className="truncate font-semibold text-[#171923]">Start with empty room</span>
                      </div>
                      {catalogItems.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => setSelectedContent(item)}
                          className={`p-2.5 rounded-xl border text-xs flex items-center gap-2.5 cursor-pointer transition ${
                            selectedContent?.id === item.id
                              ? "bg-white border-[#2964EE] shadow-sm ring-1 ring-[#2964EE]"
                              : "bg-white/60 border-transparent hover:bg-white"
                          }`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#EEF4FF] overflow-hidden shrink-0 flex items-center justify-center text-[#2964EE]">
                            {item.artwork ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.artwork} alt={item.title} className="w-full h-full object-cover" />
                            ) : createType === "movie" ? (
                              <Film className="w-4 h-4" />
                            ) : (
                              <Music className="w-4 h-4" />
                            )}
                          </div>
                          <span className="truncate font-semibold text-[#171923]">{item.title}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Friends to Invite */}
                {friends.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#171923]">
                      Invite Friends ({selectedFriends.length} selected)
                    </label>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                      {friends.map((f) => {
                        const isSelected = selectedFriends.includes(f.friend.id);
                        return (
                          <button
                            type="button"
                            key={f.id}
                            onClick={() => {
                              if (isSelected) {
                                setSelectedFriends(selectedFriends.filter((id) => id !== f.friend.id));
                              } else {
                                setSelectedFriends([...selectedFriends, f.friend.id]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
                              isSelected
                                ? "bg-[#2964EE] text-white"
                                : "bg-[#F8F9FD] border border-[#E8EBF2] text-[#171923] hover:bg-white"
                            }`}
                          >
                            <span>{f.friend.full_name || f.friend.username}</span>
                            {isSelected && <Check className="w-3 h-3" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5. Schedule date & time if scheduled */}
                {isScheduled && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#171923]">Date</label>
                      <input
                        type="date"
                        required
                        min={new Date().toISOString().split("T")[0]}
                        value={scheduleDate}
                        onChange={(e) => setScheduleDate(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#171923] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#171923]">Time</label>
                      <input
                        type="time"
                        required
                        value={scheduleTime}
                        onChange={(e) => setScheduleTime(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#171923] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* 6. Visibility */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCreateVisibility("public")}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                        createVisibility === "public"
                          ? "bg-[#2964EE] text-white"
                          : "text-[#8B91A3] bg-[#F8F9FD] border border-[#E8EBF2]"
                      }`}
                    >
                      Public
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateVisibility("private")}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                        createVisibility === "private"
                          ? "bg-[#2964EE] text-white"
                          : "text-[#8B91A3] bg-[#F8F9FD] border border-[#E8EBF2]"
                      }`}
                    >
                      Private
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsScheduled(!isScheduled)}
                    className="text-xs font-bold text-[#2964EE] hover:underline"
                  >
                    {isScheduled ? "Start Now Instead" : "Schedule for Later"}
                  </button>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-sm font-bold shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <span>{isScheduled ? "Confirm Schedule" : "Launch Room Now"}</span>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function TogetherPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#8B91A3]">Loading Together Hub...</div>}>
      <TogetherContent />
    </Suspense>
  );
}
