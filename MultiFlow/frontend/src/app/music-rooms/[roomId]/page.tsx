"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  Radio,
  Users,
  Maximize2,
  Minimize2,
  ArrowLeft,
  AlertCircle,
  LogOut,
  Crown,
  Music,
  Send,
  MessageSquare,
  Check,
  Copy,
  Plus,
  Compass,
  Upload,
  UserPlus,
  X,
  Lock,
  Globe,
  Loader2,
  Sparkles,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  ListMusic,
  Disc,
  ShieldAlert,
  ChevronUp,
  ChevronDown,
  Trash2,
  StopCircle,
  CheckCircle2,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Minus,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Button, Avatar } from "@/components/ui";
import { API_BASE_URL } from "@/lib/api";
import {
  getRoom,
  getRoomMessages,
  sendRoomMessage,
  joinRoom,
  leaveRoom,
  endRoom,
  deleteRoom,
  updateRoom,
  inviteToRoom,
  personalStreamUrl,
  type Room,
  type RoomParticipant,
} from "@/lib/roomApi";
import {
  getUploadedTracks,
  type UploadedTrack,
} from "@/lib/libraryApi";
import { getFriends } from "@/lib/socialApi";
import { Friendship } from "@/types/social";
import { findYouTubeUrls } from "@/lib/youtube";
import { YouTubeChatCard } from "@/components/rooms/YouTubeChatCard";
import { YouTubeRoomPlayer } from "@/components/rooms/YouTubeRoomPlayer";
import { useSharedPlaybackEngine } from "@/hooks/useSharedPlaybackEngine";
import { useWebRTCMesh } from "@/hooks/useWebRTCMesh";

interface ChatMessage {
  id: string;
  user_id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  message: string;
  timestamp: string;
}

interface QueueItem {
  id: string;
  queue_id?: string;
  title: string;
  artist: string;
  artwork_url?: string;
  duration?: string;
  audio_url?: string;
  provider?: string;
  added_by_id?: string;
  added_by_username?: string;
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function buildAuthenticatedStreamUrl(rawUrl: string, roomId?: string): string {
  if (!rawUrl) return "";
  let cleanUrl = rawUrl;
  if (cleanUrl.startsWith("/")) {
    cleanUrl = `${API_BASE_URL}${cleanUrl}`;
  }
  // Ensure stream endpoint has trailing slash before query parameters
  if (cleanUrl.includes("/stream") && !cleanUrl.includes("/stream/")) {
    cleanUrl = cleanUrl.replace("/stream", "/stream/");
  }
  const token = typeof window !== "undefined" ? localStorage.getItem("mf_access_token") : null;
  try {
    const urlObj = new URL(cleanUrl);
    if (token) urlObj.searchParams.set("token", token);
    if (roomId) urlObj.searchParams.set("room_id", roomId);
    return urlObj.toString();
  } catch {
    const sep = cleanUrl.includes("?") ? "&" : "?";
    const params: string[] = [];
    if (token) params.push(`token=${encodeURIComponent(token)}`);
    if (roomId) params.push(`room_id=${encodeURIComponent(roomId)}`);
    return `${cleanUrl}${sep}${params.join("&")}`;
  }
}

const STATUS_LABEL: Record<Room["status"], string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  waiting: "Waiting",
  live: "Live",
  ended: "Ended",
  cancelled: "Cancelled",
};

export default function MusicRoomPage() {
  const router = useRouter();
  const params = useParams();
  const roomId = typeof params.roomId === "string" ? params.roomId : "";
  const { user } = useAuthStore();

  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Shared Queue
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [queueOpen, setQueueOpen] = useState(false);

  // In-Room Real-time Chat
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const socketRef = useRef<WebSocket | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const cinemaChatBottomRef = useRef<HTMLDivElement | null>(null);

  // Volume state (local only, never broadcast)
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Reusable Shared Playback Engine
  const {
    mediaId,
    mediaType,
    mediaTitle,
    mediaArtwork,
    mediaUrl,
    playbackProvider,
    isYouTube,
    hasContent,

    isPlaying,
    currentTime,
    duration,
    playbackRate,
    version,
    serverTime,
    lastSenderId,

    isHost,
    hostId,
    hostUsername,

    autoplayBlocked,
    mediaLoading,
    mediaError,
    hostWarning,

    setCurrentTime,
    setDuration,
    setMediaError,
    setHostWarning,

    onHostPlay: handleHostPlay,
    onHostPause: handleHostPause,
    onHostSeek: handleHostSeek,
    onHostChangeContent: handleHostChangeContent,
    onParticipantTapToJoin: handleParticipantSyncPlay,
    loadMediaStream,
    safePlayMedia: safePlayAudio,
    handleIncomingPlaybackEvent,
  } = useSharedPlaybackEngine({
    roomId,
    roomType: "music",
    currentUser: user,
    roomHostId: room?.host,
    roomHostUsername: room?.host_username,
    socketRef,
    mediaElementRef: audioRef,
    onTrackEnded: () => {
      if (isHost) {
        handleHostSkipNext();
      }
    },
  });

  // Content Picker Modal state (Tracks)
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<"mine" | "all" | "youtube">("mine");
  const [trackList, setTrackList] = useState<UploadedTrack[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [selectingContent, setSelectingContent] = useState(false);
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);
  const [customYtInput, setCustomYtInput] = useState("");
  const [customYtFeedback, setCustomYtFeedback] = useState<string | null>(null);

  // Friends Invite Modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [friendsList, setFriendsList] = useState<Friendship[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [invitedMap, setInvitedMap] = useState<Record<string, boolean>>({});

  // End & Delete Room state
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [roomEnded, setRoomEnded] = useState(false);

  // Real WebRTC Mesh Audio & Video Sync Engine
  const {
    isCameraOn,
    isMicOn,
    cameraLoading,
    micLoading,
    mediaError: cameraError,
    setMediaError: setCameraError,
    localStream,
    remoteStreams,
    participantCameraStates,
    participantMicStates,
    toggleCamera: handleToggleCamera,
    toggleMic: handleToggleMic,
    handleIncomingSignal,
  } = useWebRTCMesh({
    roomId,
    currentUserId: user?.id,
    socketRef,
    participants: room?.participants?.map((p) => ({ user: p.user, username: p.username })) || [],
  });

  const [chatError, setChatError] = useState<string | null>(null);

  // Stepped Seeking (+10s / -10s)
  const handleSeekStep = (delta: number) => {
    const target = Math.max(0, Math.min(duration || 999999, currentTime + delta));
    if (isHost) {
      handleHostSeek(target);
    } else {
      setCurrentTime(target);
      if (audioRef.current) audioRef.current.currentTime = target;
    }
  };

  // Stepped Volume (+10% / -10%)
  const handleVolumeStep = (delta: number) => {
    const nextVol = Math.max(0, Math.min(1, Math.round((volume + delta) * 100) / 100));
    handleVolumeChange(nextVol);
  };

  const handlePlayYouTube = async (
    videoId: string,
    title?: string,
    artworkUrl?: string,
    artistName?: string
  ) => {
    if (!room) return;
    const videoTitle = title || "YouTube Music Track";
    const poster = artworkUrl || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    const ytUrl = `https://www.youtube.com/watch?v=${videoId}`;

    // Pause any active HTML5 audio stream immediately
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch {
        // ignore
      }
    }

    try {
      handleHostChangeContent({
        contentId: videoId,
        contentType: "youtube",
        title: videoTitle,
        artworkUrl: poster,
        playbackProvider: "youtube",
        mediaUrl: ytUrl,
        isPlaying: true,
      });

      const updated = await updateRoom(room.id, {
        content_id: videoId,
        content_type: "youtube",
        playback_provider: "youtube",
        content_title: videoTitle,
        content_artwork_url: poster,
      });
      setRoom(updated);

      // Remove from queue if it was in the shared queue
      const qIdx = queue.findIndex((q) => q.id === videoId);
      if (qIdx !== -1 && socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: "remove_from_queue",
            index: qIdx,
            queue_id: queue[qIdx].queue_id,
          })
        );
      }
    } catch (err: any) {
      alert(err?.message || "Failed to set YouTube video.");
    }
  };

  // Add YouTube track to shared queue (Participants & Host)
  const handleAddYouTubeToQueue = (item: {
    id: string;
    title: string;
    artist: string;
    artwork_url: string;
    audio_url: string;
    provider: string;
  }) => {
    const qItem: QueueItem = {
      id: item.id,
      queue_id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: item.title,
      artist: item.artist,
      artwork_url: item.artwork_url || `https://img.youtube.com/vi/${item.id}/hqdefault.jpg`,
      audio_url: item.audio_url || `https://www.youtube.com/watch?v=${item.id}`,
      provider: "youtube",
      added_by_id: user?.id,
      added_by_username: user?.username,
    };
    setQueue((prev) => [...prev, qItem]);

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "add_to_queue",
          track: {
            ...qItem,
            content_type: "youtube",
            duration: "",
          },
        })
      );
      // Friendly room announcement notifying the host that a song was queued
      const senderName = user?.full_name || user?.username || "A listener";
      socketRef.current.send(
        JSON.stringify({
          type: "chat_message",
          message: `🎵 ${senderName} added "${item.title}" to the queue.`,
        })
      );
    }
  };

  // Initial Room Load & Join
  useEffect(() => {
    if (!roomId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    getRoom(roomId)
      .then(async (r) => {
        if (cancelled) return;
        // If this is actually a movie room, redirect to /rooms/[roomId]
        if (r.room_type === "movie") {
          window.location.replace(`/rooms/${roomId}`);
          return;
        }

        setRoom(r);
        if (r.status === "ended") {
          setRoomEnded(true);
        }
        if (r.content_id) {
          loadMediaStream(r.content_type, r.content_id, (r as any).media_url);
        }
        try {
          const joined = await joinRoom(roomId);
          if (!cancelled) {
            setRoom((prev) => {
              if (!prev) return joined;
              return {
                ...joined,
                content_id: prev.content_id || joined.content_id,
                content_type: prev.content_type || joined.content_type,
                content_title: prev.content_title || joined.content_title,
                content_artwork_url: prev.content_artwork_url || joined.content_artwork_url,
                playback_provider: prev.playback_provider || joined.playback_provider,
              };
            });
            if (joined.status === "ended") {
              setRoomEnded(true);
            }
          }
        } catch {
          // ignore already joined
        }
      })
      .catch((err: any) => {
        if (cancelled) return;
        if (err?.status === 401) {
          router.push(`/login?next=${encodeURIComponent(`/music-rooms/${roomId}`)}`);
          return;
        }
        if (err?.status === 403) setError("You don't have access to this room.");
        else if (err?.status === 404) setError("This room no longer exists.");
        else setError(err?.message || "Failed to load the room.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // Prefetch persistent chat messages
    getRoomMessages(roomId)
      .then((res) => {
        if (!cancelled && Array.isArray(res.messages) && res.messages.length > 0) {
          setChatMessages(res.messages);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [roomId, router, loadMediaStream]);

  // WebSocket Connection for Authoritative Music Playback Sync, Queue & Chat
  useEffect(() => {
    if (!roomId || typeof window === "undefined") return;
    const token = localStorage.getItem("mf_access_token");
    if (!token) return;

    const host = window.location.hostname || "localhost";
    const wsUrl = `ws://${host}:8000/ws/rooms/${encodeURIComponent(roomId)}/?token=${encodeURIComponent(token)}`;

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        // Request authoritative playback state immediately on connection
        ws.send(JSON.stringify({ type: "get_state" }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          // Let shared engine handle all playback-related events (state, play, pause, seek, content_changed)
          handleIncomingPlaybackEvent(data);

          // Dispatch to WebRTC mesh engine for real live video/audio sync
          handleIncomingSignal(data);

          if (data.type === "state") {
            if (data.status === "ended") {
              setRoomEnded(true);
            }
            if (Array.isArray(data.queue)) {
              setQueue(data.queue);
            }
            if (data.content_id) {
              setRoom((prev) =>
                prev
                  ? {
                      ...prev,
                      content_id: data.content_id,
                      content_type: data.content_type || prev.content_type,
                      content_title: data.content_title || prev.content_title,
                      content_artwork_url: data.content_artwork_url || prev.content_artwork_url,
                      playback_provider: data.playback_provider || prev.playback_provider,
                    }
                  : ({
                      id: roomId,
                      title: "Listen Room",
                      room_type: "music",
                      content_id: data.content_id,
                      content_type: data.content_type || "personal_track",
                      playback_provider: data.playback_provider || "personal",
                      content_title: data.content_title || "",
                      content_artwork_url: data.content_artwork_url || "",
                      status: "live",
                      host: data.host_id || "",
                      host_username: data.host?.username || "",
                      participants_count: 1,
                      is_private: false,
                    } as unknown as Room)
              );
            }
          } else if (data.type === "content_changed") {
            if (data.content_id) {
              setRoom((prev) =>
                prev
                  ? {
                      ...prev,
                      content_id: data.content_id,
                      content_type: data.content_type || prev.content_type,
                      content_title: data.content_title || prev.content_title,
                      content_artwork_url: data.content_artwork_url || prev.content_artwork_url,
                      playback_provider: data.playback_provider || prev.playback_provider,
                    }
                  : ({
                      id: roomId,
                      title: "Listen Room",
                      room_type: "music",
                      content_id: data.content_id,
                      content_type: data.content_type || "personal_track",
                      playback_provider: data.playback_provider || "personal",
                      content_title: data.content_title || "",
                      content_artwork_url: data.content_artwork_url || "",
                      status: "live",
                      host: data.host_id || "",
                      host_username: "",
                      participants_count: 1,
                      is_private: false,
                    } as unknown as Room)
              );
            }
          } else if (data.type === "queue_updated") {
            if (Array.isArray(data.queue)) {
              setQueue(data.queue);
            }
          } else if (data.type === "chat_message" || data.event === "chat_message" || data.type === "room.chat_message") {
            const msgId = data.id ? String(data.id) : `${Date.now()}-${Math.random()}`;
            setChatMessages((prev) => {
              if (prev.some((m) => m.id === msgId)) return prev;
              const matchesOptimistic = prev.findIndex(
                (m) =>
                  m.id.startsWith("local-") &&
                  (m.user_id === String(data.user_id || "") || m.username === data.username) &&
                  m.message === data.message
              );
              if (matchesOptimistic !== -1) {
                const next = [...prev];
                next[matchesOptimistic] = {
                  ...next[matchesOptimistic],
                  id: msgId,
                  user_id: String(data.user_id || next[matchesOptimistic].user_id),
                  username: data.username || next[matchesOptimistic].username,
                  full_name: data.full_name || next[matchesOptimistic].full_name,
                  avatar_url: data.avatar_url || next[matchesOptimistic].avatar_url,
                  timestamp: data.timestamp || next[matchesOptimistic].timestamp,
                };
                return next;
              }
              return [
                ...prev,
                {
                  id: msgId,
                  user_id: String(data.user_id || ""),
                  username: data.username || "Anonymous",
                  full_name: data.full_name || data.username || "Anonymous",
                  avatar_url: data.avatar_url,
                  message: data.message,
                  timestamp: data.timestamp || new Date().toISOString(),
                },
              ];
            });
          } else if (data.type === "participant_joined" || data.type === "participant_left") {
            getRoom(roomId).then(setRoom).catch(() => {});
          } else if (data.type === "room_ended") {
            if (audioRef.current) {
              audioRef.current.pause();
            }
            setRoom((prev) => (prev ? { ...prev, status: "ended" } : prev));
            setRoomEnded(true);
          } else if (data.type === "room_deleted") {
            if (audioRef.current) {
              audioRef.current.pause();
            }
            alert("This room has been permanently deleted by the host.");
            router.push("/together");
          } else if (data.type === "error") {
            setHostWarning(data.message || "Action rejected by server.");
            setTimeout(() => setHostWarning(null), 3500);
          }
        } catch {
          // Ignore parse errors
        }
      };
    } catch {
      // Ignore
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [roomId, handleIncomingPlaybackEvent, router, setHostWarning]);

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current && isHost) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  // Play queue item immediately for the room
  const handlePlayQueueItemNow = (track: QueueItem, index: number) => {
    const isYt = track.provider === "youtube" || track.audio_url?.includes("youtube") || track.id.length === 11;
    if (isYt) {
      handlePlayYouTube(track.id, track.title, track.artwork_url, track.artist);
    } else {
      handleHostChangeContent({
        contentId: track.id,
        contentType: "track",
        title: track.title,
        artworkUrl: track.artwork_url || "",
        playbackProvider: track.provider || "personal",
        mediaUrl: track.audio_url || "",
        isPlaying: true,
      });
    }
    // Tell server to remove it from queue and broadcast skip
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "remove_from_queue",
          index,
          queue_id: track.queue_id,
        })
      );
      socketRef.current.send(
        JSON.stringify({
          type: "skip_track",
          track: track,
        })
      );
    }
  };

  // Skip Next Track for the room
  const handleHostSkipNext = () => {
    if (queue.length > 0) {
      const nextTrack = queue[0];
      handlePlayQueueItemNow(nextTrack, 0);
      return;
    }
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "skip_track",
        })
      );
    }
  };

  // Auto-play next track when current audio finishes
  const handleAudioEnded = () => {
    if (isHost) {
      if (queue.length > 0) {
        handleHostSkipNext();
      } else {
        handleHostPause();
      }
    }
  };

  // Local volume adjustments
  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    setIsMuted(newVol === 0);
    if (audioRef.current) {
      audioRef.current.volume = newVol;
      audioRef.current.muted = newVol === 0;
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      const restored = volume === 0 ? 0.8 : volume;
      setVolume(restored);
      if (audioRef.current) {
        audioRef.current.muted = false;
        audioRef.current.volume = restored;
      }
    } else {
      setIsMuted(true);
      if (audioRef.current) {
        audioRef.current.muted = true;
      }
    }
  };

  // Auto scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    cinemaChatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || !roomId) return;
    setChatError(null);
    setChatInput("");

    // Optimistically show message immediately with 0ms latency for sender
    const optimisticId = `local-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const optimisticMsg: ChatMessage = {
      id: optimisticId,
      user_id: user?.id || "",
      username: user?.username || "You",
      full_name: user?.full_name || user?.username || "You",
      avatar_url: (user as any)?.profile?.avatar_url || (user as any)?.avatar_url,
      message: text,
      timestamp: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, optimisticMsg]);

    let sentViaWs = false;
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        socketRef.current.send(
          JSON.stringify({
            type: "chat_message",
            message: text,
          })
        );
        sentViaWs = true;
      } catch {
        sentViaWs = false;
      }
    }

    if (!sentViaWs) {
      try {
        await sendRoomMessage(roomId, text);
      } catch (err: any) {
        setChatError(err?.message || "Failed to deliver message.");
      }
    }
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleLeave = async () => {
    if (!roomId) return;
    setLeaving(true);
    try {
      await leaveRoom(roomId);
    } catch {
      // Ignore
    } finally {
      setLeaving(false);
      router.push("/together");
    }
  };

  const handleEndRoom = async () => {
    if (!roomId) return;
    setEnding(true);
    try {
      await endRoom(roomId);
      setRoomEnded(true);
      setRoom((prev) => (prev ? { ...prev, status: "ended" } : prev));
      setConfirmEndOpen(false);
      handleHostPause();
      if (audioRef.current) {
        audioRef.current.pause();
      }
    } catch (err: any) {
      alert(err?.message || "Failed to end room.");
    } finally {
      setEnding(false);
    }
  };

  const handleDeleteRoom = async () => {
    if (!roomId) return;
    setDeleting(true);
    try {
      await deleteRoom(roomId);
      setConfirmDeleteOpen(false);
      handleHostPause();
      if (audioRef.current) {
        audioRef.current.pause();
      }
      router.push("/together");
    } catch (err: any) {
      alert(err?.message || "Failed to delete room.");
      setDeleting(false);
    }
  };

  // Content Picker
  const handleOpenPicker = async () => {
    setPickerOpen(true);
    setPickerLoading(true);
    try {
      const activeTab = pickerTab === "youtube" ? "mine" : pickerTab;
      const res = await getUploadedTracks(activeTab);
      setTrackList(res.tracks || []);
    } catch {
      // ignore
    } finally {
      setPickerLoading(false);
    }
  };

  const handleSwitchPickerTab = async (tab: "mine" | "all") => {
    setPickerTab(tab);
    setPickerLoading(true);
    try {
      const res = await getUploadedTracks(tab);
      setTrackList(res.tracks || []);
    } catch {
      // ignore
    } finally {
      setPickerLoading(false);
    }
  };

  const handleSelectMedia = async (track: UploadedTrack) => {
    if (!room) return;
    setSelectingContent(true);
    try {
      const title = `${track.track_name}${track.artist ? ` — ${track.artist}` : ""}`;
      const artwork = track.cover_url || "";
      const streamUrl = track.stream_url || `/api/v1/library/uploads/tracks/${track.id}/stream/`;

      handleHostChangeContent({
        contentId: track.id,
        contentType: "personal_track",
        title: title,
        artworkUrl: artwork,
        playbackProvider: "personal",
        mediaUrl: streamUrl,
        isPlaying: true,
      });

      const updated = await updateRoom(room.id, {
        content_id: track.id,
        content_type: "personal_track",
        playback_provider: "personal",
        content_title: title,
        content_artwork_url: artwork,
      });
      setRoom(updated);
      setPickerOpen(false);
    } catch (err: any) {
      alert(err?.message || "Failed to set track.");
    } finally {
      setSelectingContent(false);
    }
  };

  // Add single track to continuous shared queue (Host & joined participants)
  const handleAddToQueue = (track: UploadedTrack) => {
    const qItem: QueueItem = {
      id: track.id,
      queue_id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: track.track_name,
      artist: track.artist || "Unknown Artist",
      artwork_url: track.cover_url || "",
      audio_url: track.stream_url || `/api/v1/library/uploads/tracks/${track.id}/stream/`,
      duration: track.duration_seconds ? formatTime(track.duration_seconds) : "",
      provider: "library",
      added_by_id: user?.id,
      added_by_username: user?.username,
    };
    setQueue((prev) => [...prev, qItem]);

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "add_to_queue",
          track: qItem,
        })
      );
    }
  };

  // Add multiple selected tracks to queue
  const handleAddSelectedToQueue = () => {
    if (selectedTrackIds.length === 0) return;
    const toAdd = trackList.filter((t) => selectedTrackIds.includes(t.id));
    const newItems: QueueItem[] = toAdd.map((t) => ({
      id: t.id,
      queue_id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: t.track_name,
      artist: t.artist || "Unknown Artist",
      artwork_url: t.cover_url || "",
      audio_url: t.stream_url || `/api/v1/library/uploads/tracks/${t.id}/stream/`,
      duration: t.duration_seconds ? formatTime(t.duration_seconds) : "",
      provider: "library",
      added_by_id: user?.id,
      added_by_username: user?.username,
    }));
    setQueue((prev) => [...prev, ...newItems]);

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      newItems.forEach((item) => {
        socketRef.current?.send(
          JSON.stringify({
            type: "add_to_queue",
            track: item,
          })
        );
      });
    }
    setSelectedTrackIds([]);
    setPickerOpen(false);
  };

  // Remove track from queue (Host can remove any; user can remove own)
  const handleRemoveFromQueue = (index: number, queueId?: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "remove_from_queue",
          index,
          queue_id: queueId,
        })
      );
    }
  };

  // Host Reorder queue
  const handleMoveQueueItem = (fromIdx: number, toIdx: number) => {
    if (!isHost || fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= queue.length) return;
    const newQueue = [...queue];
    const [moved] = newQueue.splice(fromIdx, 1);
    newQueue.splice(toIdx, 0, moved);
    setQueue(newQueue);
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "reorder_queue",
          queue: newQueue,
        })
      );
    }
  };

  // Open Invite Friends Modal
  const handleOpenInvite = async () => {
    setInviteOpen(true);
    setFriendsLoading(true);
    try {
      const list = await getFriends();
      setFriendsList(list || []);
    } catch {
      // ignore
    } finally {
      setFriendsLoading(false);
    }
  };

  const handleSendInvite = async (friendId: string) => {
    if (!room) return;
    try {
      await inviteToRoom(room.id, friendId);
      setInvitedMap((prev) => ({ ...prev, [friendId]: true }));
    } catch {
      // ignore
    }
  };

  // Fullscreen Container & Overlay States
  const roomContainerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cinemaChatOpen, setCinemaChatOpen] = useState(false);
  const [cinemaListenersOpen, setCinemaListenersOpen] = useState(true);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if ((document.documentElement as any).webkitRequestFullscreen) {
          await (document.documentElement as any).webkitRequestFullscreen();
        }
      } catch {
        // Fallback to in-window fullscreen if browser permissions restrict native Fullscreen
      }
      setIsFullscreen(true);
    } else {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  const joinedParticipants: RoomParticipant[] =
    room?.participants.filter((p) => p.status === "joined") ?? [];

  const effectiveArtwork =
    mediaArtwork ||
    room?.content_artwork_url ||
    (isYouTube && mediaId ? `https://img.youtube.com/vi/${mediaId}/hqdefault.jpg` : "");

  const effectiveTitle =
    mediaTitle ||
    room?.content_title ||
    (isYouTube ? "YouTube Music Track" : "Untitled Track");

  return (
    <AppShell hideNavigation={isFullscreen}>
      <div
        id="music-flow-room-container"
        ref={roomContainerRef}
        className={
          isFullscreen
            ? "fixed inset-0 z-[9999] h-[100dvh] w-[100vw] overflow-hidden flex flex-col bg-[#0A0D14] text-white select-none"
            : "max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6 text-left relative"
        }
      >
        {/* Background Audio Engine for YouTube (Always mounted for zero-throttle continuous music sync) */}
        {isYouTube && mediaId && (
          <YouTubeRoomPlayer
            videoId={mediaId}
            title={effectiveTitle}
            isHost={isHost}
            isPlaying={isPlaying}
            syncPosition={currentTime}
            syncVersion={version}
            syncServerTime={serverTime || undefined}
            lastSenderId={lastSenderId || undefined}
            currentUserId={user?.id}
            musicMode={true}
            volume={isMuted ? 0 : volume}
            isMuted={isMuted}
            onHostPlay={handleHostPlay}
            onHostPause={handleHostPause}
            onHostSeek={handleHostSeek}
            onTimeUpdate={(t) => {
              if (isHost) setCurrentTime(t);
            }}
            onDurationChange={(d) => {
              if (d > 0) setDuration(d);
            }}
            onEnded={isHost ? handleHostSkipNext : undefined}
          />
        )}

        {/* HTML5 Audio Element for personal uploaded tracks (Always mounted) */}
        {!isYouTube && mediaUrl && (
          <audio
            ref={audioRef}
            src={mediaUrl}
            crossOrigin="anonymous"
            preload="auto"
            autoPlay={isPlaying}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onEnded={isHost ? handleAudioEnded : undefined}
            onError={async (e) => {
              const err = e.currentTarget.error;
              console.error("Audio stream error:", err, "URL:", mediaUrl);
              if (err?.code === 1) return;
              try {
                const token = typeof window !== "undefined" ? localStorage.getItem("mf_access_token") : null;
                const headers: Record<string, string> = { Range: "bytes=0-0" };
                if (token) headers["Authorization"] = `Bearer ${token}`;
                const res = await fetch(mediaUrl, { method: "HEAD", headers }).catch(() => null);
                if (res) {
                  if (res.status === 404) {
                    setMediaError("Audio track file not found on server. It may have been removed.");
                    return;
                  }
                  if (res.status === 403) {
                    setMediaError("Unable to play audio stream. If this track is Private or Friends-only, ensure you have permission from the owner.");
                    return;
                  }
                  if (res.status === 401) {
                    setMediaError("Authentication session expired. Please refresh the page to renew access.");
                    return;
                  }
                  if (res.status === 415) {
                    setMediaError("Audio format not supported by the server.");
                    return;
                  }
                }
              } catch (probeErr) {
                console.warn("Audio probe error:", probeErr);
              }

              if (err?.code === 3) {
                setMediaError("Audio decode error. The audio file format may be corrupted or unsupported.");
              } else if (err?.code === 2) {
                setMediaError("Network error while streaming audio. Please check your connection.");
              } else {
                setMediaError("Unable to play audio stream. If this track is Private or Friends-only, ensure you have permission from the owner.");
              }
            }}
          />
        )}

        {/* Top Navigation & Share (Normal Mode) */}
        {!isFullscreen && (
          <div className="flex items-center justify-between">
            <Link
              href="/together"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B91A3] hover:text-[#171923] transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Together Hub</span>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E8EBF2] text-xs font-semibold text-[#171923] hover:bg-[#F8F9FD] shadow-sm transition cursor-pointer"
                title="Apple Music Fullscreen Mode"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#8B5CF6]" />
                <span>Fullscreen</span>
              </button>

              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E8EBF2] text-xs font-semibold text-[#171923] hover:bg-[#F8F9FD] shadow-sm transition"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#8B91A3]" />
                )}
                <span>{copiedLink ? "Link Copied!" : "Share Room Link"}</span>
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="rounded-[28px] bg-white border border-[#E8EBF2] p-12 text-center space-y-4">
            <Loader2 className="w-8 h-8 text-[#8B5CF6] animate-spin mx-auto" />
            <p className="text-sm text-[#8B91A3]">Joining Listen Together room…</p>
          </div>
        ) : error || !room ? (
          <div className="rounded-[28px] bg-white border border-[#E8EBF2] p-8 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#171923]">Unable to load room</h3>
            <p className="text-xs text-[#8B91A3]">{error || "Room was not found."}</p>
            <Button variant="primary" size="sm" onClick={() => router.push("/together")}>
              Return to Together
            </Button>
          </div>
        ) : isFullscreen ? (
          /* Apple Music Fullscreen Immersive Stage */
          <div className="flex-1 w-full h-full relative flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#120B22] via-[#0A0D14] to-[#04060A] text-white">
            {/* Ambient Animated Artwork Glow Backdrop */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-gradient-to-tr from-[#FA2D48]/25 via-[#8B5CF6]/35 to-[#3B82F6]/20 blur-[130px] opacity-75 animate-pulse pointer-events-none" />
            </div>

            {/* Top In-Room Fullscreen Header */}
            <header className="h-16 px-6 sm:px-8 flex items-center justify-between shrink-0 z-40 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md"
                  title="Exit Fullscreen (Esc)"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Fullscreen</span>
                </button>
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-[#FA2D48] via-[#8B5CF6] to-[#6366F1] text-white shadow-sm flex items-center gap-1.5">
                  <Radio className="w-3 h-3" /> Apple Music Live
                </span>
                <h1 className="text-sm sm:text-base font-extrabold text-white truncate max-w-xs sm:max-w-md">
                  {room.name}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                {/* Camera Toggle */}
                <button
                  type="button"
                  onClick={handleToggleCamera}
                  disabled={cameraLoading}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    isCameraOn
                      ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25 ring-2 ring-emerald-400/30"
                      : "bg-white/10 hover:bg-white/20 text-white/80 border border-white/10"
                  }`}
                  title={isCameraOn ? "Camera Off" : "Camera On"}
                >
                  {cameraLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : isCameraOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isCameraOn ? "Camera On" : "Camera Off"}</span>
                </button>

                {/* Mic Toggle */}
                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    isMicOn
                      ? "bg-[#8B5CF6] hover:bg-[#7C3AED] text-white shadow-md shadow-[#8B5CF6]/25"
                      : "bg-white/10 hover:bg-white/20 text-white/80 border border-white/10"
                  }`}
                  title={isMicOn ? "Mute Microphone" : "Unmute Microphone"}
                >
                  {isMicOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-white/60" />}
                  <span className="hidden sm:inline">{isMicOn ? "Mic On" : "Muted"}</span>
                </button>

                {/* Connected Listeners Toggle */}
                <button
                  type="button"
                  onClick={() => setCinemaListenersOpen(!cinemaListenersOpen)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    cinemaListenersOpen ? "bg-[#8B5CF6] text-white" : "bg-white/10 hover:bg-white/20 text-white/80 border border-white/10"
                  }`}
                  title="Toggle Connected Listeners Bar"
                >
                  <Users className="w-3.5 h-3.5 text-[#C4B5FD]" />
                  <span>{joinedParticipants.length}</span>
                </button>

                {/* Chat Drawer Toggle */}
                <button
                  type="button"
                  onClick={() => setCinemaChatOpen(!cinemaChatOpen)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    cinemaChatOpen ? "bg-[#8B5CF6] text-white" : "bg-white/10 hover:bg-white/20 text-white/80 border border-white/10"
                  }`}
                  title="Toggle In-Room Live Chat"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#C4B5FD]" />
                  <span className="hidden sm:inline">Chat</span>
                </button>
              </div>
            </header>

            {/* Centerpiece Vinyl & Fullscreen Playback Stage */}
            <div className="flex-1 flex flex-col items-center justify-center p-4 relative z-20 overflow-y-auto">
              <div className="relative group my-auto flex flex-col items-center">
                <div className="relative">
                  <div className="absolute -inset-8 rounded-full bg-gradient-to-tr from-[#FA2D48]/35 via-[#8B5CF6]/45 to-[#3B82F6]/30 blur-3xl opacity-80 -z-10 animate-pulse pointer-events-none" />

                  <div
                    onClick={() => (isPlaying ? handleHostPause() : handleHostPlay())}
                    className={`w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 rounded-full shadow-2xl border-4 border-white/90 overflow-hidden transition-transform duration-700 relative cursor-pointer ${
                      isPlaying ? "animate-spin [animation-duration:14s]" : ""
                    }`}
                    style={{
                      background: "radial-gradient(circle, #2C2C2E 20%, #1C1C1E 100%)",
                    }}
                  >
                    {effectiveArtwork ? (
                      <img
                        src={effectiveArtwork}
                        alt={effectiveTitle}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#8B5CF6]/50">
                        <Disc className="w-36 h-36 stroke-[1.2]" />
                      </div>
                    )}
                    {/* Concentric Vinyl Grooves Overlay */}
                    <div className="absolute inset-0 rounded-full border border-white/10 pointer-events-none" />
                    <div className="absolute inset-6 rounded-full border border-white/5 pointer-events-none" />
                    <div className="absolute inset-12 rounded-full border border-white/5 pointer-events-none" />
                    <div className="absolute inset-20 rounded-full border border-white/5 pointer-events-none" />
                  </div>
                  {/* Center Spindle Hole */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-inner border-2 border-[#E8EBF2] pointer-events-none z-10" />
                </div>

                {/* Track Details & Badges */}
                <div className="text-center mt-6 space-y-2 max-w-lg">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow-md">
                    {effectiveTitle}
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-white/70">
                    Synchronized across all room listeners
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-black tracking-widest uppercase bg-purple-500/20 text-[#C4B5FD] border border-purple-500/30">
                      {isYouTube ? "YouTube Music Stream" : "Lossless Audio"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-black tracking-widest uppercase bg-white/10 text-white/80 border border-white/15">
                      Apple Music Session
                    </span>
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-black tracking-widest uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Live Sync
                    </span>
                  </div>

                  {/* Animated Waveform */}
                  <div className="flex items-center justify-center gap-1.5 h-7 mt-3">
                    {[0.4, 0.8, 1.0, 0.6, 0.9, 0.3, 0.7, 0.5, 0.8, 0.4, 0.7, 0.5].map((h, i) => (
                      <span
                        key={i}
                        className={`w-1.5 rounded-full bg-gradient-to-t from-[#8B5CF6] to-[#FA2D48] transition-all duration-300 ${
                          isPlaying ? "animate-pulse" : "opacity-30"
                        }`}
                        style={{
                          height: isPlaying ? `${Math.max(6, h * 28)}px` : "6px",
                          animationDelay: `${i * 100}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Floating Fullscreen Controls Bar */}
                <div className="w-full max-w-xl mx-auto mt-6 bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-4 shadow-2xl space-y-3">
                  {/* Scrubber Progress Bar */}
                  <div className="space-y-1">
                    <div className="relative flex items-center">
                      <input
                        type="range"
                        min={0}
                        max={duration || 100}
                        step={0.1}
                        value={currentTime}
                        onChange={(e) => handleHostSeek(parseFloat(e.target.value))}
                        className="w-full h-1.5 rounded-lg appearance-none bg-white/20 accent-[#8B5CF6] cursor-pointer"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-white/60">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                  </div>

                  {/* Master Control Buttons */}
                  <div className="flex items-center justify-between pt-1">
                    {/* Queue Toggle */}
                    <button
                      onClick={() => setQueueOpen(!queueOpen)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        queueOpen
                          ? "bg-[#8B5CF6] border-purple-400 text-white"
                          : "bg-white/10 border-white/15 text-white hover:bg-white/20"
                      }`}
                    >
                      <ListMusic className="w-4 h-4" />
                      <span>Queue ({queue.length})</span>
                    </button>

                    {/* Playback Buttons */}
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleHostSeek(0)}
                        className="p-2 rounded-full transition hover:bg-white/20 text-white cursor-pointer"
                        title="Restart track"
                      >
                        <SkipBack className="w-5 h-5 fill-current" />
                      </button>

                      <button
                        onClick={() => handleSeekStep(-10)}
                        className="px-2 py-1.5 rounded-full transition flex items-center justify-center hover:bg-white/20 text-white cursor-pointer"
                        title="Rewind 10 seconds (-10s)"
                      >
                        <RotateCcw className="w-4 h-4 mr-0.5" />
                        <span className="text-[10px] font-mono font-bold">-10</span>
                      </button>

                      <button
                        onClick={() => {
                          isPlaying ? handleHostPause() : handleHostPlay();
                        }}
                        className="w-14 h-14 rounded-full flex items-center justify-center bg-gradient-to-tr from-[#FA2D48] to-[#8B5CF6] hover:brightness-110 active:scale-95 text-white shadow-xl cursor-pointer"
                        title={isPlaying ? "Pause music for all" : "Play music for all"}
                      >
                        {isPlaying ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white ml-0.5" />}
                      </button>

                      <button
                        onClick={() => handleSeekStep(10)}
                        className="px-2 py-1.5 rounded-full transition flex items-center justify-center hover:bg-white/20 text-white cursor-pointer"
                        title="Fast forward 10 seconds (+10s)"
                      >
                        <span className="text-[10px] font-mono font-bold">+10</span>
                        <RotateCw className="w-4 h-4 ml-0.5" />
                      </button>

                      <button
                        onClick={handleHostSkipNext}
                        className="p-2 rounded-full transition hover:bg-white/20 text-white cursor-pointer"
                        title="Next track"
                      >
                        <SkipForward className="w-5 h-5 fill-current" />
                      </button>
                    </div>

                    {/* Volume Slider & Steppers */}
                    <div className="flex items-center gap-1.5 text-white">
                      <button
                        onClick={toggleMute}
                        className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition cursor-pointer"
                        title={isMuted ? "Unmute" : "Mute"}
                      >
                        {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleVolumeStep(-0.1)}
                        className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition cursor-pointer"
                        title="Volume Down (-)"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={isMuted ? 0 : volume}
                        onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                        className="w-16 h-1 rounded-lg appearance-none bg-white/20 accent-[#8B5CF6] cursor-pointer"
                      />
                      <button
                        onClick={() => handleVolumeStep(0.1)}
                        className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition cursor-pointer"
                        title="Volume Up (+)"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Connected Listeners Strip at bottom */}
            {cinemaListenersOpen && (
              <div className="h-28 px-6 pb-4 flex items-center gap-3 overflow-x-auto z-30 shrink-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                {joinedParticipants.map((p) => {
                  const isMe = p.user === user?.id;
                  const isThisHost = p.role === "host" || p.user === room.host;
                  const hasCamera = isMe ? isCameraOn : Boolean(participantCameraStates[p.user]);
                  const isParticipantMuted = isMe ? !isMicOn : (participantMicStates[p.user] === false);
                  const remoteStream = isMe ? null : remoteStreams[p.user];

                  return (
                    <div
                      key={p.id}
                      className="relative w-36 h-20 rounded-2xl bg-black/60 border border-white/15 overflow-hidden flex flex-col items-center justify-center shrink-0 shadow-lg"
                    >
                      {hasCamera ? (
                        isMe ? (
                          <video
                            ref={(el) => {
                              if (el && localStream && el.srcObject !== localStream) {
                                el.srcObject = localStream;
                              }
                            }}
                            autoPlay
                            playsInline
                            muted
                            className="absolute inset-0 w-full h-full object-cover -scale-x-100"
                          />
                        ) : remoteStream ? (
                          <video
                            ref={(el) => {
                              if (el && el.srcObject !== remoteStream) {
                                el.srcObject = remoteStream;
                              }
                            }}
                            autoPlay
                            playsInline
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        ) : (
                          <div className="absolute inset-0 w-full h-full bg-gradient-to-tr from-[#1E293B] via-[#0F172A] to-[#334155] flex flex-col items-center justify-center">
                            <Avatar name={p.full_name || p.username} size="sm" src={p.avatar_url} />
                            <span className="text-[9px] font-semibold text-emerald-400 mt-1 flex items-center gap-0.5">
                              <Video className="w-2.5 h-2.5" /> Connecting…
                            </span>
                          </div>
                        )
                      ) : (
                        <div className="flex flex-col items-center justify-center space-y-1">
                          <Avatar name={p.full_name || p.username} size="sm" src={p.avatar_url} />
                          <span className="text-[9px] text-white/50 flex items-center gap-1">
                            <VideoOff className="w-2 h-2" /> Off
                          </span>
                        </div>
                      )}

                      {/* WebRTC Live Audio Voice Player for Remote Peer */}
                      {!isMe && remoteStream && (
                        <audio
                          ref={(el) => {
                            if (el && el.srcObject !== remoteStream) {
                              el.srcObject = remoteStream;
                            }
                          }}
                          autoPlay
                          playsInline
                        />
                      )}

                      <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between pointer-events-none z-10">
                        <span className="text-[10px] font-semibold text-white truncate px-1 rounded bg-black/60 backdrop-blur-xs flex items-center gap-0.5">
                          <span>{isMe ? "You" : (p.full_name || p.username)}</span>
                          {isThisHost && <Crown className="w-2 h-2 text-amber-400" />}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center backdrop-blur-xs ${
                            isParticipantMuted ? "bg-red-500/80 text-white" : "bg-emerald-500/80 text-white"
                          }`}
                        >
                          {isParticipantMuted ? <MicOff className="w-2 h-2" /> : <Mic className="w-2 h-2" />}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Floating In-Room Chat Drawer in Fullscreen */}
            {cinemaChatOpen && (
              <div className="absolute top-16 right-0 bottom-0 w-80 sm:w-96 bg-black/90 backdrop-blur-2xl border-l border-white/10 z-40 flex flex-col shadow-2xl animate-in slide-in-from-right">
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <MessageSquare className="w-4 h-4 text-[#8B5CF6]" />
                    <span>In-Room Live Chat</span>
                  </div>
                  <button
                    onClick={() => setCinemaChatOpen(false)}
                    className="p-1 rounded-full text-white/60 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-3 no-scrollbar text-white">
                  {chatMessages.map((m) => (
                    <div key={m.id} className="space-y-1 text-left">
                      <div className="flex items-center gap-1.5 text-[11px] text-white/70">
                        <strong className="text-white font-semibold">{m.full_name || m.username}</strong>
                        <span className="text-[10px] font-mono text-white/50">
                          {new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <div className="text-xs text-white bg-white/10 border border-white/10 p-2.5 rounded-2xl inline-block max-w-[90%] break-words">
                        {m.message}
                        {findYouTubeUrls(m.message).length > 0 && (
                          <div className="mt-2 space-y-2">
                            {findYouTubeUrls(m.message).map((yt) => (
                              <YouTubeChatCard
                                key={yt.videoId}
                                videoId={yt.videoId}
                                originalUrl={yt.url}
                                isHost={isHost}
                                mode="music"
                                onPlayInRoom={handlePlayYouTube}
                                onAddToQueue={handleAddYouTubeToQueue}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  <div ref={cinemaChatBottomRef} />
                </div>

                <form onSubmit={handleSendChat} className="p-3 border-t border-white/10 flex items-center gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Send message to room…"
                    className="flex-1 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#8B5CF6]"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="w-8 h-8 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white flex items-center justify-center disabled:opacity-40 transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Room Header Banner */}
            <div className="bg-white rounded-[28px] p-6 border border-[#E8EBF2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-[#FA2D48] via-[#8B5CF6] to-[#6366F1] text-white shadow-sm flex items-center gap-1.5">
                    <Radio className="w-3 h-3" /> Listen Together • Apple Music
                  </span>
                  <span className="text-xs text-[#8B91A3] flex items-center gap-1">
                    {room.visibility === "public" ? (
                      <Globe className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                    )}
                    <span className="capitalize">{room.visibility}</span>
                  </span>
                </div>
                <h1 className="text-2xl font-extrabold text-[#171923] tracking-tight">
                  {room.name}
                </h1>
                <p className="text-xs text-[#8B91A3]">
                  Hosted by <strong className="text-[#171923]">@{room.host_username}</strong>
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Camera Toggle Button */}
                <button
                  type="button"
                  onClick={handleToggleCamera}
                  disabled={cameraLoading}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition flex items-center gap-1.5 select-none ${
                    isCameraOn
                      ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25 ring-2 ring-emerald-400/30"
                      : "bg-white hover:bg-[#F8F9FD] text-[#171923] border border-[#E8EBF2] shadow-sm"
                  }`}
                  title={isCameraOn ? "Turn Camera Off" : "Turn Camera On"}
                >
                  {cameraLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isCameraOn ? (
                    <Video className="w-3.5 h-3.5 text-white" />
                  ) : (
                    <VideoOff className="w-3.5 h-3.5 text-[#8B91A3]" />
                  )}
                  <span>{isCameraOn ? "Camera On" : "Camera Off"}</span>
                </button>

                {/* Mic Toggle Button */}
                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition flex items-center gap-1.5 select-none ${
                    isMicOn
                      ? "bg-[#8B5CF6] hover:bg-[#7C3AED] text-white shadow-md shadow-[#8B5CF6]/25"
                      : "bg-white hover:bg-[#F8F9FD] text-[#171923] border border-[#E8EBF2] shadow-sm"
                  }`}
                  title={isMicOn ? "Mute Microphone" : "Unmute Microphone"}
                >
                  {isMicOn ? (
                    <Mic className="w-3.5 h-3.5 text-white" />
                  ) : (
                    <MicOff className="w-3.5 h-3.5 text-[#8B91A3]" />
                  )}
                  <span>{isMicOn ? "Mic On" : "Mic Muted"}</span>
                </button>

                {/* Invite Friends */}
                <button
                  type="button"
                  onClick={handleOpenInvite}
                  className="px-3.5 py-2 rounded-full border border-[#E8EBF2] hover:bg-[#F8F9FD] text-[#171923] text-xs font-semibold flex items-center gap-1.5 transition select-none"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#8B5CF6]" />
                  <span>Invite Friends</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-3.5 py-2 rounded-full border border-[#E8EBF2] hover:bg-[#F8F9FD] text-[#171923] text-xs font-semibold flex items-center gap-1.5 transition select-none"
                  title="Copy room link"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#8B91A3]" />
                  )}
                  <span>{copiedLink ? "Link Copied" : "Copy Link"}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="px-3.5 py-2 rounded-full border border-[#E8EBF2] bg-white hover:bg-[#F8F9FD] text-[#171923] text-xs font-semibold flex items-center gap-1.5 transition select-none shadow-xs cursor-pointer"
                  title="Apple Music Fullscreen Mode"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#8B5CF6]" />
                  <span>Fullscreen</span>
                </button>

                {isHost && !roomEnded && (
                  <button
                    onClick={handleOpenPicker}
                    className="px-4 py-2 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-[#8B5CF6]/20 transition flex items-center gap-1.5 select-none"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Select Music</span>
                  </button>
                )}

                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {roomEnded ? "Ended" : STATUS_LABEL[room.status]}
                </span>

                {isHost && !roomEnded && (
                  <button
                    type="button"
                    onClick={() => setConfirmEndOpen(true)}
                    className="px-3.5 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold transition flex items-center gap-1.5 select-none"
                  >
                    <StopCircle className="w-3.5 h-3.5 text-red-600" />
                    <span>End Room</span>
                  </button>
                )}

                {isHost && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="p-2 rounded-full border border-red-100 bg-red-50/50 hover:bg-red-100 text-red-600 transition"
                    title="Delete Room permanently"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  </button>
                )}

                <Button
                  variant="subtle"
                  size="sm"
                  onClick={handleLeave}
                  disabled={leaving}
                  leftIcon={<LogOut className="w-4 h-4 text-red-600" />}
                >
                  {leaving ? "Leaving…" : "Leave"}
                </Button>
              </div>
            </div>

            {/* Camera Error Banner */}
            {cameraError && (
              <div className="px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs font-medium flex items-center justify-between animate-in fade-in">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{cameraError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCameraError(null)}
                  className="text-red-500 hover:text-red-700 text-xs font-bold underline ml-2"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Room Ended Banner */}
            {roomEnded && (
              <div className="w-full bg-white border border-[#E8EBF2] rounded-[28px] p-6 sm:p-8 shadow-[0_12px_44px_-10px_rgba(20,30,60,0.06)] text-center space-y-4 my-2 animate-in fade-in duration-300">
                <div className="w-14 h-14 rounded-full bg-red-50 border border-red-200 text-red-600 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7 text-red-500" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-bold text-[#171923] tracking-tight">Room ended</h3>
                  <p className="text-sm text-[#8B91A3]">The host has ended this session.</p>
                </div>
                <div className="pt-2">
                  <Link
                    href="/together"
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-[#8B5CF6]/20 transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Together</span>
                  </Link>
                </div>
              </div>
            )}

            {/* Non-Host Notice Banner */}
            {!isHost && (
              <div className="px-4 py-3 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-amber-900 text-xs font-medium flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    Only the host (<strong className="font-bold">@{room.host_username}</strong>) can control playback and manage the queue.
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Listener Mode
                </span>
              </div>
            )}

            {/* Host Alert Notice Toast */}
            {hostWarning && (
              <div className="px-4 py-2.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2 animate-in fade-in">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                <span>{hostWarning}</span>
              </div>
            )}

            {/* Main Music Room Grid: Player & In-Room Live Chat */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Apple Music Style Stage (8 cols) */}
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#E8EBF2] shadow-sm space-y-6">
                  {!hasContent ? (
                    /* Empty Listen Room State */
                    <div className="rounded-3xl bg-gradient-to-b from-[#FAF5FF]/80 to-[#F8F9FD] border-2 border-dashed border-[#E2E6F0] p-8 sm:p-12 text-center space-y-5 relative overflow-hidden">
                      <div className="relative w-20 h-20 rounded-full mx-auto flex items-center justify-center shadow-xl p-0.5 bg-gradient-to-tr from-[#FA2D48] via-[#8B5CF6] to-[#6366F1]">
                        <div className="w-full h-full rounded-full bg-[#171923] flex items-center justify-center overflow-hidden">
                          <Disc className="w-10 h-10 text-[#C4B5FD] animate-spin [animation-duration:14s]" />
                        </div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-inner pointer-events-none" />
                      </div>
                      <div className="space-y-1.5 max-w-md mx-auto">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#F3EEFF] text-[#8B5CF6] border border-[#E7DCFD]">
                          <Radio className="w-3 h-3" /> Apple Music Listening Lounge
                        </div>
                        <h3 className="text-xl font-extrabold text-[#171923] tracking-tight">
                          No music playing yet
                        </h3>
                        <p className="text-xs text-[#8B91A3] leading-relaxed">
                          {isHost
                            ? "Choose a track or album from your library to start listening together with friends in synchronized lossless audio."
                            : `Waiting for host (@${room.host_username}) to start music. Chat with friends or explore tracks while you wait!`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                        {isHost ? (
                          <>
                            <button
                              onClick={handleOpenPicker}
                              className="px-5 py-2.5 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-[#8B5CF6]/25 transition flex items-center gap-2 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Select Music</span>
                            </button>
                            <Link
                              href="/music/upload"
                              className="px-4 py-2.5 rounded-full bg-white hover:bg-[#F2F4FC] text-[#171923] border border-[#E8EBF2] text-xs font-bold transition flex items-center gap-2 shadow-xs"
                            >
                              <Upload className="w-4 h-4 text-[#8B91A3]" />
                              <span>Upload Music</span>
                            </Link>
                          </>
                        ) : null}
                        <button
                          onClick={handleOpenInvite}
                          className="px-4 py-2.5 rounded-full bg-white hover:bg-[#F2F4FC] text-[#171923] border border-[#E8EBF2] text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4 text-[#8B5CF6]" />
                          <span>Invite Friends</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Apple Music Stage: Rotating Vinyl / Artwork + Synchronized Waveform */
                    <div className="space-y-8">
                      {mediaLoading ? (
                        <div className="py-16 text-center text-xs text-[#8B91A3]">
                          <Loader2 className="w-8 h-8 text-[#8B5CF6] animate-spin mx-auto mb-2" />
                          <span>Loading synchronized music stream…</span>
                        </div>
                      ) : mediaError ? (
                        <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 shrink-0" />
                            <span className="font-medium">{mediaError}</span>
                          </div>
                          {isHost && (
                            <button
                              type="button"
                              onClick={handleOpenPicker}
                              className="px-3.5 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 font-semibold rounded-xl text-xs transition shrink-0"
                            >
                              Choose Track
                            </button>
                          )}
                        </div>
                      ) : (
                        <>
                          {/* Autoplay Blocked or Listener Desync Banner */}
                          {(!isHost && isPlaying && (!isYouTube ? (!audioRef.current || audioRef.current.paused || autoplayBlocked) : autoplayBlocked)) && (
                            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6]/15 to-[#6366F1]/15 border border-[#8B5CF6]/30 text-[#171923] text-xs flex items-center justify-between animate-in fade-in">
                              <div className="flex items-center gap-2 font-medium">
                                <Disc className="w-4 h-4 text-[#8B5CF6] animate-spin shrink-0" />
                                <span>Host is playing live audio. Click here to listen in sync.</span>
                              </div>
                              <button
                                type="button"
                                onClick={handleParticipantSyncPlay}
                                className="px-4 py-1.5 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold transition shadow-sm cursor-pointer flex items-center gap-1.5"
                              >
                                <Play className="w-3.5 h-3.5 fill-white" />
                                <span>Tap to Join Playback</span>
                              </button>
                            </div>
                          )}

                          {/* Host Autoplay Blocked Overlay Prompt */}
                          {(isHost && autoplayBlocked) && (
                            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between animate-in fade-in">
                              <div className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>Audio playback was paused by your browser. Click here to enable audio.</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (audioRef.current) {
                                    audioRef.current.play().catch(() => {});
                                  }
                                }}
                                className="px-4 py-1.5 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold transition shadow-sm cursor-pointer"
                              >
                                Enable Audio
                              </button>
                            </div>
                          )}

                          {/* Centerpiece: Spinning Vinyl Album Artwork (Apple Music Styling) */}
                          <div className="flex flex-col items-center justify-center pt-4">
                            <div className="relative group">
                              {/* Ambient colorful glow blur behind vinyl */}
                              <div className="absolute -inset-6 rounded-full bg-gradient-to-tr from-[#FA2D48]/30 via-[#8B5CF6]/40 to-[#6366F1]/30 blur-2xl opacity-70 -z-10 animate-pulse pointer-events-none" />

                              <div
                                onClick={() => (isPlaying ? handleHostPause() : handleHostPlay())}
                                className={`w-52 h-52 sm:w-60 sm:h-60 rounded-full shadow-2xl border-4 border-white overflow-hidden transition-transform duration-700 relative cursor-pointer ${
                                  isPlaying ? "animate-spin [animation-duration:14s]" : ""
                                }`}
                                style={{
                                  background: "radial-gradient(circle, #2C2C2E 20%, #1C1C1E 100%)",
                                }}
                              >
                                {effectiveArtwork ? (
                                  <img
                                    src={effectiveArtwork}
                                    alt={effectiveTitle}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[#8B5CF6]/50">
                                    <Disc className="w-24 h-24 stroke-[1.2]" />
                                  </div>
                                )}
                                {/* Concentric Vinyl Grooves Overlay */}
                                <div className="absolute inset-0 rounded-full border border-white/10 pointer-events-none" />
                                <div className="absolute inset-4 rounded-full border border-white/5 pointer-events-none" />
                                <div className="absolute inset-8 rounded-full border border-white/5 pointer-events-none" />
                                <div className="absolute inset-12 rounded-full border border-white/5 pointer-events-none" />
                              </div>
                              {/* Center Spindle Hole */}
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-inner border-2 border-[#E8EBF2] pointer-events-none z-10" />
                            </div>

                            {/* Track Details */}
                            <div className="text-center mt-6 space-y-1.5 max-w-md">
                              <h2 className="text-xl sm:text-2xl font-extrabold text-[#171923] tracking-tight">
                                {effectiveTitle}
                              </h2>
                              <p className="text-sm font-medium text-[#8B91A3]">
                                Synchronized across all room listeners
                              </p>
                              {/* Apple Music High-Fidelity Audio Badges */}
                              <div className="flex items-center justify-center gap-1.5 pt-1">
                                <span className="px-2 py-0.5 rounded text-[9px] font-black tracking-widest uppercase bg-[#F3EEFF] text-[#8B5CF6] border border-[#E7DCFD]">
                                  {isYouTube ? "YouTube Music Stream" : "Lossless Audio"}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[9px] font-black tracking-widest uppercase bg-[#F8F9FD] text-[#4A5568] border border-[#E2E8F0]">
                                  Apple Music Session
                                </span>
                                <span className="px-2 py-0.5 rounded text-[9px] font-black tracking-widest uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Live Sync
                                </span>
                              </div>
                            </div>

                            {/* Animated Waveform Visualization */}
                            <div className="flex items-center gap-1.5 h-6 mt-3">
                              {[0.4, 0.8, 1.0, 0.6, 0.9, 0.3, 0.7, 0.5, 0.8, 0.4].map((h, i) => (
                                <span
                                  key={i}
                                  className={`w-1 rounded-full bg-[#8B5CF6] transition-all duration-300 ${
                                    isPlaying ? "animate-pulse" : "opacity-30"
                                  }`}
                                  style={{
                                    height: isPlaying ? `${Math.max(6, h * 24)}px` : "6px",
                                    animationDelay: `${i * 120}ms`,
                                  }}
                                />
                              ))}
                            </div>
                          </div>

                          {/* Scrubber Progress Bar */}
                          <div className="space-y-1.5 max-w-xl mx-auto">
                            <div className="relative flex items-center">
                              <input
                                type="range"
                                min={0}
                                max={duration || 100}
                                step={0.1}
                                value={currentTime}
                                onChange={(e) => handleHostSeek(parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none bg-[#E8EBF2] accent-[#8B5CF6] cursor-pointer"
                              />
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-mono text-[#8B91A3]">
                              <span>{formatTime(currentTime)}</span>
                              <span>{formatTime(duration)}</span>
                            </div>
                          </div>

                          {/* Controls Bar */}
                          <div className="flex items-center justify-between max-w-xl mx-auto pt-2">
                            {/* Left: Queue Toggle */}
                            <button
                              onClick={() => setQueueOpen(!queueOpen)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                                queueOpen
                                  ? "bg-[#F3EEFF] border-[#E7DCFD] text-[#8B5CF6]"
                                  : "bg-white border-[#E8EBF2] text-[#171923] hover:bg-[#F8F9FD]"
                              }`}
                            >
                              <ListMusic className="w-4 h-4" />
                              <span>Queue ({queue.length})</span>
                            </button>

                            {/* Center: Play / Pause / Skip */}
                            <div className="flex items-center gap-4">
                              <button
                                onClick={() => handleHostSeek(0)}
                                className="p-2 rounded-full transition hover:bg-[#F8F9FD] text-[#171923] cursor-pointer"
                                title="Restart track"
                              >
                                <SkipBack className="w-5 h-5 fill-current" />
                              </button>

                              <button
                                onClick={() => handleSeekStep(-10)}
                                className="px-2 py-1.5 rounded-full transition flex items-center justify-center text-xs font-bold hover:bg-[#F8F9FD] text-[#171923] cursor-pointer"
                                title="Rewind 10 seconds (-10s)"
                              >
                                <RotateCcw className="w-4 h-4 mr-0.5" />
                                <span className="text-[10px] font-mono font-bold">-10</span>
                              </button>

                              <button
                                onClick={() => {
                                  isPlaying ? handleHostPause() : handleHostPlay();
                                }}
                                className="w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg transition-transform bg-[#8B5CF6] hover:bg-[#7C3AED] active:scale-95 cursor-pointer"
                                title={isPlaying ? "Pause music for all" : "Play music for all"}
                              >
                                {isPlaying ? (
                                  <Pause className="w-6 h-6 fill-white" />
                                ) : (
                                  <Play className="w-6 h-6 fill-white ml-0.5" />
                                )}
                              </button>

                              <button
                                onClick={() => handleSeekStep(10)}
                                className="px-2 py-1.5 rounded-full transition flex items-center justify-center text-xs font-bold hover:bg-[#F8F9FD] text-[#171923] cursor-pointer"
                                title="Fast forward 10 seconds (+10s)"
                              >
                                <span className="text-[10px] font-mono font-bold">+10</span>
                                <RotateCw className="w-4 h-4 ml-0.5" />
                              </button>

                              <button
                                onClick={handleHostSkipNext}
                                className="p-2 rounded-full transition hover:bg-[#F8F9FD] text-[#171923] cursor-pointer"
                                title="Next track in queue"
                              >
                                <SkipForward className="w-5 h-5 fill-current" />
                              </button>
                            </div>

                            {/* Right: Local Volume Slider & Steppers */}
                            <div className="flex items-center gap-1.5 text-[#171923]">
                              <button
                                onClick={toggleMute}
                                className="p-1 rounded-full hover:bg-[#F8F9FD] text-[#8B91A3] hover:text-[#171923] transition cursor-pointer"
                                title={isMuted ? "Unmute" : "Mute"}
                              >
                                {isMuted || volume === 0 ? (
                                  <VolumeX className="w-4 h-4 text-red-500" />
                                ) : (
                                  <Volume2 className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => handleVolumeStep(-0.1)}
                                className="p-1 rounded-full hover:bg-[#F8F9FD] text-[#8B91A3] hover:text-[#171923] transition cursor-pointer"
                                title="Volume Down (-)"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.05}
                                value={isMuted ? 0 : volume}
                                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                                className="w-16 h-1 rounded-lg appearance-none bg-[#E8EBF2] accent-[#8B5CF6] cursor-pointer"
                                title="Local volume (affects your audio only)"
                              />
                              <button
                                onClick={() => handleVolumeStep(0.1)}
                                className="p-1 rounded-full hover:bg-[#F8F9FD] text-[#8B91A3] hover:text-[#171923] transition cursor-pointer"
                                title="Volume Up (+)"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Collapsible Queue Tray */}
                          {queueOpen && (
                            <div className="p-5 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] space-y-4 animate-in fade-in">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <ListMusic className="w-4 h-4 text-[#8B5CF6]" />
                                  <span className="text-xs font-bold text-[#171923]">
                                    Shared Music Queue ({queue.length})
                                  </span>
                                </div>
                                <button
                                  onClick={handleOpenPicker}
                                  className="text-xs font-bold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] px-3 py-1.5 rounded-full shadow-xs flex items-center gap-1.5 transition"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add Music</span>
                                </button>
                              </div>

                              {/* Currently Playing Track Highlight */}
                              {room.content_id && (
                                <div className="p-3 rounded-xl bg-white border border-[#E7DCFD] shadow-xs flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-lg bg-[#F3EEFF] text-[#8B5CF6] flex items-center justify-center shrink-0 overflow-hidden">
                                      {room.content_artwork_url ? (
                                        <img
                                          src={room.content_artwork_url}
                                          alt=""
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <Music className="w-4 h-4" />
                                      )}
                                    </div>
                                    <div className="text-left">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8B5CF6] bg-[#F3EEFF] px-1.5 py-0.2 rounded">
                                          Now Playing
                                        </span>
                                      </div>
                                      <div className="text-xs font-bold text-[#171923] truncate max-w-[200px] sm:max-w-xs">
                                        {room.content_title || "Untitled Track"}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    <span className="text-[10px] font-mono font-bold text-emerald-600">
                                      {formatTime(currentTime)} / {formatTime(duration)}
                                    </span>
                                  </div>
                                </div>
                              )}

                              {/* Up Next List */}
                              {queue.length === 0 ? (
                                <div className="p-6 rounded-xl bg-white border border-dashed border-[#E2E6F0] text-center space-y-2">
                                  <Disc className="w-8 h-8 text-[#A0A5B5] mx-auto stroke-[1.5]" />
                                  <p className="text-xs font-semibold text-[#171923]">
                                    Your queue is empty.
                                  </p>
                                  <p className="text-[11px] text-[#8B91A3]">
                                    Add songs to keep the music going.
                                  </p>
                                  <button
                                    onClick={handleOpenPicker}
                                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold transition shadow-xs mt-1"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Add Music</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="space-y-2 max-h-60 overflow-y-auto no-scrollbar">
                                  {queue.map((item, idx) => {
                                    const canRemove =
                                      isHost ||
                                      (user &&
                                        (item.added_by_id === user.id ||
                                          item.added_by_username === user.username));
                                    return (
                                      <div
                                        key={item.queue_id || `${item.id}-${idx}`}
                                        className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E8EBF2] hover:border-[#DCE7FD] transition text-xs group"
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <span className="font-mono text-xs font-bold text-[#8B91A3] w-5 text-center">
                                            #{idx + 1}
                                          </span>
                                          <div className="w-8 h-8 rounded-lg bg-[#F8F9FD] border border-[#E8EBF2] flex items-center justify-center shrink-0 overflow-hidden text-[#8B5CF6]">
                                            {item.artwork_url ? (
                                              <img
                                                src={item.artwork_url}
                                                alt=""
                                                className="w-full h-full object-cover"
                                              />
                                            ) : (
                                              <Music className="w-4 h-4" />
                                            )}
                                          </div>
                                          <div className="min-w-0 text-left">
                                            <div className="font-semibold text-[#171923] truncate max-w-[160px] sm:max-w-xs">
                                              {item.title}
                                            </div>
                                            <div className="text-[10px] text-[#8B91A3] flex items-center gap-1.5 flex-wrap">
                                              <span>{item.artist || "Unknown Artist"}</span>
                                              {(item.provider === "youtube" || (item as any).content_type === "youtube") && (
                                                <span className="px-1.5 py-0.2 rounded bg-red-50 text-[#FF0000] border border-red-200 text-[9px] font-bold">
                                                  YouTube
                                                </span>
                                              )}
                                              {item.added_by_username && (
                                                <span className="text-[#8B5CF6] font-medium">
                                                  • added by @{item.added_by_username}
                                                </span>
                                              )}
                                              {item.duration && <span>• {item.duration}</span>}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Action buttons */}
                                        <div className="flex items-center gap-1 shrink-0">
                                          {isHost && (
                                            <>
                                              <button
                                                onClick={() => handlePlayQueueItemNow(item, idx)}
                                                className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600 transition"
                                                title="Play this track now"
                                              >
                                                <Play className="w-3.5 h-3.5 fill-current" />
                                              </button>
                                              <button
                                                onClick={() => handleMoveQueueItem(idx, idx - 1)}
                                                disabled={idx === 0}
                                                className="p-1.5 rounded-lg hover:bg-[#F8F9FD] text-[#8B91A3] hover:text-[#171923] disabled:opacity-20 transition"
                                                title="Move up"
                                              >
                                                <ChevronUp className="w-3.5 h-3.5" />
                                              </button>
                                              <button
                                                onClick={() => handleMoveQueueItem(idx, idx + 1)}
                                                disabled={idx === queue.length - 1}
                                                className="p-1.5 rounded-lg hover:bg-[#F8F9FD] text-[#8B91A3] hover:text-[#171923] disabled:opacity-20 transition"
                                                title="Move down"
                                              >
                                                <ChevronDown className="w-3.5 h-3.5" />
                                              </button>
                                            </>
                                          )}
                                          {canRemove && (
                                            <button
                                              onClick={() => handleRemoveFromQueue(idx, item.queue_id)}
                                              className="p-1.5 rounded-lg hover:bg-red-50 text-[#8B91A3] hover:text-red-600 transition"
                                              title="Remove from queue"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* Participant Video & Status Grid */}
                  <div className="pt-4 border-t border-[#F0F2F7]">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-[#171923] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#8B5CF6]" />
                        <span>Connected Listeners ({joinedParticipants.length})</span>
                      </span>

                      <button
                        type="button"
                        onClick={handleOpenInvite}
                        className="text-xs font-bold text-[#8B5CF6] hover:underline flex items-center gap-1"
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>Invite More</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {joinedParticipants.map((p) => {
                        const isMe = p.user === user?.id;
                        const isThisHost = p.role === "host" || p.user === room.host;
                        const hasCamera = isMe ? isCameraOn : Boolean(participantCameraStates[p.user]);
                        const isParticipantMuted = isMe ? !isMicOn : (participantMicStates[p.user] === false);
                        const remoteStream = isMe ? null : remoteStreams[p.user];

                        return (
                          <div
                            key={p.id}
                            className="relative aspect-video rounded-2xl bg-[#0F1424] border border-[#222B45] overflow-hidden flex flex-col items-center justify-center p-2 group shadow-sm transition hover:shadow-md"
                          >
                            {/* Camera Video or Off Placeholder */}
                            {hasCamera ? (
                              isMe ? (
                                <video
                                  ref={(el) => {
                                    if (el && localStream && el.srcObject !== localStream) {
                                      el.srcObject = localStream;
                                    }
                                  }}
                                  autoPlay
                                  playsInline
                                  muted
                                  className="absolute inset-0 w-full h-full object-cover -scale-x-100"
                                />
                              ) : remoteStream ? (
                                <video
                                  ref={(el) => {
                                    if (el && el.srcObject !== remoteStream) {
                                      el.srcObject = remoteStream;
                                    }
                                  }}
                                  autoPlay
                                  playsInline
                                  className="absolute inset-0 w-full h-full object-cover"
                                />
                              ) : (
                                <div className="absolute inset-0 w-full h-full bg-linear-to-tr from-[#1E293B] via-[#0F172A] to-[#334155] flex flex-col items-center justify-center">
                                  <div className="relative">
                                    <Avatar name={p.full_name || p.username} size="md" src={p.avatar_url} />
                                    <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-[#0F172A] rounded-full animate-pulse" />
                                  </div>
                                  <span className="mt-1.5 text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                                    <Video className="w-2.5 h-2.5" /> Connecting…
                                  </span>
                                </div>
                              )
                            ) : (
                              <div className="flex flex-col items-center justify-center text-center space-y-1.5">
                                <Avatar name={p.full_name || p.username} size="sm" src={p.avatar_url} />
                                <span className="text-[10px] text-white/50 flex items-center gap-1 bg-white/5 px-2 py-0.5 rounded-full">
                                  <VideoOff className="w-2.5 h-2.5" /> Camera Off
                                </span>
                              </div>
                            )}

                            {/* Remote Voice Stream Player */}
                            {!isMe && remoteStream && (
                              <audio
                                ref={(el) => {
                                  if (el && el.srcObject !== remoteStream) {
                                    el.srcObject = remoteStream;
                                  }
                                }}
                                autoPlay
                                playsInline
                              />
                            )}

                            {/* Participant Label Overlay */}
                            <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between pointer-events-none z-10">
                              <span className="text-[11px] font-semibold text-white truncate drop-shadow px-1.5 py-0.5 rounded bg-black/50 backdrop-blur-xs flex items-center gap-1">
                                <span>{isMe ? "You" : (p.full_name || p.username)}</span>
                                {isThisHost && (
                                  <span title="Host">
                                    <Crown className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                                  </span>
                                )}
                              </span>

                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center backdrop-blur-xs shadow-xs ${
                                  isMuted ? "bg-red-500/80 text-white" : "bg-emerald-500/80 text-white"
                                }`}
                                title={isMuted ? "Muted" : "Microphone active"}
                              >
                                {isMuted ? (
                                  <MicOff className="w-2.5 h-2.5" />
                                ) : (
                                  <Mic className="w-2.5 h-2.5" />
                                )}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: In-Room Live Chat (4 cols) */}
              <div className="lg:col-span-4 bg-white rounded-[28px] border border-[#E8EBF2] shadow-sm flex flex-col h-[560px] overflow-hidden">
                <div className="p-4 border-b border-[#F0F2F7] flex items-center justify-between bg-white">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#171923]">
                    <MessageSquare className="w-4 h-4 text-[#8B5CF6]" />
                    <span>In-Room Chat</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                    LIVE
                  </span>
                </div>

                {/* Chat Message List */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 no-scrollbar bg-[#FAFBFD]">
                  {chatMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#8B91A3] space-y-2 p-6">
                      <div className="w-12 h-12 rounded-2xl bg-white border border-[#E8EBF2] shadow-2xs flex items-center justify-center text-[#8B5CF6]">
                        <MessageSquare className="w-6 h-6" />
                      </div>
                      <p className="font-bold text-[#171923]">Start the conversation.</p>
                      <p className="text-[11px] text-[#8B91A3]">Send a message to everyone in the room.</p>
                    </div>
                  ) : (
                    chatMessages.map((m) => (
                      <div key={m.id} className="space-y-1 text-left">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <div className="w-5 h-5 rounded-full bg-[#F3EEFF] text-[#8B5CF6] text-[10px] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                            {m.avatar_url ? (
                              <img src={m.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              (m.full_name || m.username || "?").charAt(0).toUpperCase()
                            )}
                          </div>
                          <strong className="text-[#171923] font-semibold">
                            {m.full_name || m.username}
                          </strong>
                          <span className="text-[10px] text-[#8B91A3] font-mono">
                            {new Date(m.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <div className="text-xs text-[#171923] bg-white border border-[#E8EBF2] p-2.5 rounded-2xl shadow-2xs inline-block max-w-[90%] break-words ml-6">
                          {m.message}
                          {findYouTubeUrls(m.message).length > 0 && (
                            <div className="mt-2 space-y-2">
                              {findYouTubeUrls(m.message).map((yt) => (
                                <YouTubeChatCard
                                  key={yt.videoId}
                                  videoId={yt.videoId}
                                  originalUrl={yt.url}
                                  isHost={isHost}
                                  mode="music"
                                  onPlayInRoom={handlePlayYouTube}
                                  onAddToQueue={handleAddYouTubeToQueue}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Chat Error Notice */}
                {chatError && (
                  <div className="px-3 py-2 bg-red-50 border-t border-red-200 text-red-600 text-xs flex items-center justify-between">
                    <span>{chatError}</span>
                    <button
                      type="button"
                      onClick={() => setChatError(null)}
                      className="text-red-700 font-bold ml-2"
                    >
                      ×
                    </button>
                  </div>
                )}

                {/* Chat Input */}
                <form
                  onSubmit={handleSendChat}
                  className="p-3 bg-white border-t border-[#F0F2F7] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Send a message to the room…"
                    className="flex-1 px-4 py-2 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:border-[#8B5CF6]"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="w-8 h-8 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white flex items-center justify-center disabled:opacity-40 transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Content Picker Modal (Tracks) */}
        {pickerOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl border border-[#E8EBF2] shadow-2xl max-w-lg w-full p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#F0F2F7] pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#171923]">Add Music to Queue</h3>
                  <p className="text-[11px] text-[#8B91A3]">
                    {isHost
                      ? "Select single or multiple tracks to play or queue."
                      : "Add tracks to the room's shared queue."}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPickerOpen(false);
                    setSelectedTrackIds([]);
                  }}
                  className="p-1 rounded-full text-[#8B91A3] hover:text-[#171923]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1.5 bg-[#F8F9FD] p-1 rounded-full border border-[#E8EBF2]">
                <button
                  type="button"
                  onClick={() => handleSwitchPickerTab("mine")}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold transition ${
                    pickerTab === "mine"
                      ? "bg-white text-[#171923] shadow-xs"
                      : "text-[#8B91A3] hover:text-[#171923]"
                  }`}
                >
                  My Uploads
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchPickerTab("all")}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold transition ${
                    pickerTab === "all"
                      ? "bg-white text-[#171923] shadow-xs"
                      : "text-[#8B91A3] hover:text-[#171923]"
                  }`}
                >
                  Community
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTab("youtube")}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold transition flex items-center justify-center gap-1 ${
                    pickerTab === "youtube"
                      ? "bg-[#FF0000] text-white shadow-xs"
                      : "text-[#8B91A3] hover:text-[#171923]"
                  }`}
                >
                  <span>YouTube</span>
                </button>
              </div>

              {pickerTab === "youtube" ? (
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-[#171923]">
                      YouTube Video or Music Link
                    </label>
                    <input
                      type="text"
                      placeholder="Paste YouTube or YouTube Music link (e.g. https://www.youtube.com/watch?v=...)"
                      value={customYtInput}
                      onChange={(e) => {
                        setCustomYtInput(e.target.value);
                        setCustomYtFeedback(null);
                      }}
                      className="w-full px-4 py-3 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#8B5CF6] transition"
                    />
                    <p className="text-[10px] text-[#8B91A3]">
                      Paste any YouTube link, music URL, or 11-character video ID.
                    </p>
                  </div>

                  {customYtFeedback && (
                    <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 text-xs font-medium">
                      {customYtFeedback}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2">
                    {isHost && (
                      <Button
                        variant="subtle"
                        className="flex-1"
                        onClick={() => {
                          const urls = findYouTubeUrls(customYtInput);
                          const vidId = urls[0]?.videoId || customYtInput.trim();
                          if (!vidId) {
                            setCustomYtFeedback("Please paste a valid YouTube link or video ID.");
                            return;
                          }
                          handlePlayYouTube(vidId, "YouTube Music Track");
                          setPickerOpen(false);
                          setCustomYtInput("");
                        }}
                      >
                        Play Now in Room
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      className="flex-1 bg-gradient-to-r from-[#FA2D48] to-[#8B5CF6] hover:brightness-105 border-0 text-white"
                      onClick={() => {
                        const urls = findYouTubeUrls(customYtInput);
                        const vidId = urls[0]?.videoId || customYtInput.trim();
                        if (!vidId) {
                          setCustomYtFeedback("Please paste a valid YouTube link or video ID.");
                          return;
                        }
                        handleAddYouTubeToQueue({
                          id: vidId,
                          title: `YouTube Track (${vidId})`,
                          artist: "YouTube",
                          artwork_url: `https://img.youtube.com/vi/${vidId}/hqdefault.jpg`,
                          audio_url: `https://www.youtube.com/watch?v=${vidId}`,
                          provider: "youtube",
                        });
                        setCustomYtFeedback("Added to queue!");
                        setTimeout(() => {
                          setPickerOpen(false);
                          setCustomYtInput("");
                          setCustomYtFeedback(null);
                        }, 800);
                      }}
                    >
                      + Add to Queue
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Tracks List */}
                  <div className="max-h-72 overflow-y-auto space-y-2 no-scrollbar">
                    {pickerLoading ? (
                      <div className="py-8 text-center text-xs text-[#8B91A3]">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#8B5CF6]" />
                        <span>Loading available tracks…</span>
                      </div>
                    ) : trackList.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[#8B91A3] space-y-2">
                        <p>No uploaded tracks found in this category.</p>
                        <Link
                          href="/music/upload"
                          className="inline-block text-[#8B5CF6] font-bold hover:underline"
                        >
                          Upload a new music track &rarr;
                        </Link>
                      </div>
                    ) : (
                      trackList.map((t) => {
                        const isSelected = selectedTrackIds.includes(t.id);
                        return (
                          <div
                            key={t.id}
                            className={`flex items-center justify-between p-3 rounded-2xl border transition ${
                              isSelected
                                ? "bg-[#F3EEFF]/40 border-[#E7DCFD]"
                                : "border-[#E8EBF2] hover:bg-[#F8F9FD]"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  setSelectedTrackIds((prev) =>
                                    isSelected
                                      ? prev.filter((id) => id !== t.id)
                                      : [...prev, t.id]
                                  );
                                }}
                                className="rounded border-[#E8EBF2] text-[#8B5CF6] focus:ring-0 cursor-pointer"
                              />
                              <div className="w-10 h-10 rounded-xl bg-[#F3EEFF] text-[#8B5CF6] flex items-center justify-center shrink-0 overflow-hidden">
                                {t.cover_url ? (
                                  <img src={t.cover_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <Music className="w-5 h-5" />
                                )}
                              </div>
                              <div className="text-left">
                                <div className="text-xs font-bold text-[#171923]">{t.track_name}</div>
                                <div className="text-[10px] text-[#8B91A3]">
                                  {t.artist || "Unknown"} • {t.visibility}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {isHost && (
                                <Button
                                  variant="subtle"
                                  size="sm"
                                  disabled={selectingContent}
                                  onClick={() => handleSelectMedia(t)}
                                >
                                  Play Now
                                </Button>
                              )}
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                  handleAddToQueue(t);
                                  setPickerOpen(false);
                                }}
                              >
                                + Queue
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Multi-Select Action Footer */}
                  {selectedTrackIds.length > 0 && (
                    <div className="pt-3 border-t border-[#F0F2F7] flex items-center justify-between">
                      <span className="text-xs text-[#8B91A3] font-medium">
                        {selectedTrackIds.length} track(s) selected
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedTrackIds([])}
                          className="text-xs text-[#8B91A3] hover:text-[#171923] px-2 py-1"
                        >
                          Clear
                        </button>
                        <button
                          onClick={handleAddSelectedToQueue}
                          className="px-4 py-2 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-xs transition"
                        >
                          Add Selected to Queue
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Universal Background WebRTC Audio Players for Remote Voices */}
        <div className="hidden">
          {room?.participants
            ?.filter((p) => p.user !== user?.id && remoteStreams[p.user])
            .map((p) => (
              <audio
                key={`music-bg-audio-${p.user}`}
                ref={(el) => {
                  const st = remoteStreams[p.user];
                  if (el && st && el.srcObject !== st) {
                    el.srcObject = st;
                  }
                }}
                autoPlay
                playsInline
              />
            ))}
        </div>

        {/* Invite Friends Modal */}
        {inviteOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl border border-[#E8EBF2] shadow-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#F0F2F7] pb-3">
                <h3 className="text-base font-bold text-[#171923]">Invite Friends</h3>
                <button
                  onClick={() => setInviteOpen(false)}
                  className="p-1 rounded-full text-[#8B91A3] hover:text-[#171923]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2 no-scrollbar">
                {friendsLoading ? (
                  <div className="py-8 text-center text-xs text-[#8B91A3]">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#8B5CF6]" />
                    <span>Loading friends list…</span>
                  </div>
                ) : friendsList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#8B91A3]">
                    <p>You haven&apos;t added any friends yet.</p>
                    <Link
                      href="/friends"
                      className="inline-block text-[#8B5CF6] font-bold hover:underline mt-2"
                    >
                      Find and add friends &rarr;
                    </Link>
                  </div>
                ) : (
                  friendsList.map((f) => {
                    const friendUser = f.friend;
                    const alreadyInvited = invitedMap[friendUser.id];
                    return (
                      <div
                        key={f.id}
                        className="flex items-center justify-between p-3 rounded-2xl border border-[#E8EBF2] hover:bg-[#F8F9FD] transition"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={friendUser.full_name || friendUser.username}
                            size="sm"
                            src={friendUser.avatar_url}
                          />
                          <div className="text-left">
                            <div className="text-xs font-bold text-[#171923]">
                              {friendUser.full_name || friendUser.username}
                            </div>
                            <div className="text-[10px] text-[#8B91A3]">
                              @{friendUser.username}
                            </div>
                          </div>
                        </div>

                        <Button
                          variant={alreadyInvited ? "subtle" : "primary"}
                          size="sm"
                          disabled={alreadyInvited}
                          onClick={() => handleSendInvite(friendUser.id)}
                        >
                          {alreadyInvited ? "Invited" : "Invite"}
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
        {/* End Room Confirmation Modal */}
        {confirmEndOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-white rounded-[28px] border border-[#E8EBF2] p-6 sm:p-8 max-w-[420px] w-full shadow-2xl space-y-5 text-left">
              <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center">
                <StopCircle className="w-6 h-6 text-red-600" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-extrabold text-[#171923] tracking-tight">End Room</h2>
                <p className="text-sm text-[#8B91A3] leading-relaxed">
                  End this room? Everyone will be disconnected and the session will be marked as completed.
                </p>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(false)}
                  disabled={ending}
                  className="px-5 py-2.5 rounded-full border border-[#E8EBF2] hover:bg-[#F8F9FD] text-xs font-semibold text-[#171923] transition select-none"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleEndRoom}
                  disabled={ending}
                  className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition flex items-center gap-2 select-none"
                >
                  {ending ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white" /> : null}
                  <span>End Room</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Room Confirmation Modal */}
        {confirmDeleteOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-white rounded-[28px] border border-[#E8EBF2] p-6 sm:p-8 max-w-[420px] w-full shadow-2xl space-y-5 text-left">
              <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-extrabold text-[#171923] tracking-tight">Delete Room</h2>
                <p className="text-sm text-[#8B91A3] leading-relaxed">
                  Delete this room? This action will permanently remove the room and its associated room data according to the retention policy.
                </p>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  disabled={deleting}
                  className="px-5 py-2.5 rounded-full border border-[#E8EBF2] hover:bg-[#F8F9FD] text-xs font-semibold text-[#171923] transition select-none"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteRoom}
                  disabled={deleting}
                  className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition flex items-center gap-2 select-none"
                >
                  {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white" /> : null}
                  <span>Delete Room</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
