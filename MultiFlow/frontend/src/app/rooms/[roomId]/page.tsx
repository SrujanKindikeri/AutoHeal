"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Radio,
  Users,
  ArrowLeft,
  AlertCircle,
  LogOut,
  Crown,
  Film,
  Music,
  Send,
  MessageSquare,
  Check,
  Copy,
  Plus,
  Upload,
  UserPlus,
  X,
  Lock,
  Globe,
  Loader2,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Trash2,
  StopCircle,
  CheckCircle2,
  Tv,
} from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Button, Avatar } from "@/components/ui";
import { API_BASE_URL, getWebSocketRoomUrl } from "@/lib/api";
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
  getUploadedMovies,
  type UploadedMovie,
} from "@/lib/libraryApi";
import { getFriends } from "@/lib/socialApi";
import { Friendship } from "@/types/social";
import { findYouTubeUrls } from "@/lib/youtube";
import { YouTubeChatCard } from "@/components/rooms/YouTubeChatCard";
import { YouTubeRoomPlayer } from "@/components/rooms/YouTubeRoomPlayer";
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

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function buildAuthenticatedStreamUrl(rawUrl: string, roomId?: string): string {
  if (!rawUrl) return "";
  let cleanUrl = rawUrl;
  if (cleanUrl.startsWith("/") && typeof window !== "undefined") {
    cleanUrl = `${window.location.origin}${cleanUrl}`;
  } else if (cleanUrl.startsWith("/")) {
    cleanUrl = `${API_BASE_URL || "http://127.0.0.1:8000"}${cleanUrl}`;
  }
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

export default function WatchRoomPage() {
  const router = useRouter();
  const params = useParams();
  const roomId = typeof params.roomId === "string" ? params.roomId : "";
  const { user } = useAuthStore();

  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [buffering, setBuffering] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Authoritative Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hostWarning, setHostWarning] = useState<string | null>(null);

  // Cinema Mode & Fullscreen Overlays State
  const [isCinemaMode, setIsCinemaMode] = useState(false);
  const [cinemaChatOpen, setCinemaChatOpen] = useState(true);
  const [cinemaParticipantsOpen, setCinemaParticipantsOpen] = useState(false);
  const [showCinemaControls, setShowCinemaControls] = useState(true);
  const cinemaControlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const roomContainerRef = useRef<HTMLDivElement | null>(null);

  // In-Room Real-time Chat
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const localVideoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const cinemaPipVideoRef = useRef<HTMLVideoElement | null>(null);

  // Real WebRTC Mesh Audio & Video Sync Engine
  const {
    isCameraOn,
    isMicOn,
    cameraLoading,
    micLoading,
    mediaError: mediaDeviceError,
    setMediaError: setMediaDeviceError,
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
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const cinemaChatBottomRef = useRef<HTMLDivElement | null>(null);
  const pendingSyncRef = useRef<{ position: number; isPlaying: boolean } | null>(null);
  const currentContentIdRef = useRef<string | null>(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  // Dedicated sync command state for remote playback events
  const [syncCommand, setSyncCommand] = useState<{
    version: number;
    position: number;
    isPlaying: boolean;
    senderId?: string;
    serverTime?: string;
  }>({ version: 0, position: 0, isPlaying: false });

  // Authoritative Active Media Content state
  const [activeContentId, setActiveContentId] = useState<string | null>(null);
  const [activeContentType, setActiveContentType] = useState<string | null>(null);
  const [activeContentTitle, setActiveContentTitle] = useState<string | null>(null);
  const [activePlaybackProvider, setActivePlaybackProvider] = useState<string | null>(null);

  // Content Picker Modal state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<"mine" | "all">("mine");
  const [movieList, setMovieList] = useState<UploadedMovie[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [selectingContent, setSelectingContent] = useState(false);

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

  const isHost = Boolean(
    user && room && (room.host === user.id || room.host_username === user.username)
  );

  // User activity detection in cinema mode
  const handleUserActivity = useCallback(() => {
    setShowCinemaControls(true);
    if (cinemaControlsTimeoutRef.current) {
      clearTimeout(cinemaControlsTimeoutRef.current);
    }
    cinemaControlsTimeoutRef.current = setTimeout(() => {
      setShowCinemaControls(false);
    }, 3500);
  }, []);

  // Enter / Exit Cinema Mode & Fullscreen API on Master Room Container
  const toggleCinemaFullscreen = useCallback(async () => {
    const container = roomContainerRef.current || document.getElementById("movie-flow-room-container");
    if (!container) {
      setIsCinemaMode((prev) => !prev);
      return;
    }

    if (!document.fullscreenElement) {
      try {
        if (container.requestFullscreen) {
          await container.requestFullscreen();
        } else if ((container as any).webkitRequestFullscreen) {
          await (container as any).webkitRequestFullscreen();
        } else if ((container as any).msRequestFullscreen) {
          await (container as any).msRequestFullscreen();
        }
        setIsCinemaMode(true);
        setIsFullscreen(true);
      } catch {
        // Fallback to in-window cinema mode if Fullscreen API is rejected without user gesture
        setIsCinemaMode((prev) => !prev);
      }
    } else {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
      } catch {
        // ignore
      }
      setIsCinemaMode(false);
      setIsFullscreen(false);
    }
  }, []);

  const exitCinemaMode = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
      } catch {
        // ignore
      }
    }
    setIsCinemaMode(false);
    setIsFullscreen(false);
  }, []);

  // Fullscreen change & Escape key listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      const fsElement = document.fullscreenElement || (document as any).webkitFullscreenElement;
      const isFs = Boolean(fsElement);
      setIsFullscreen(isFs);
      if (!isFs && isCinemaMode) {
        setIsCinemaMode(false);
      } else if (isFs) {
        setIsCinemaMode(true);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (isCinemaMode || isFullscreen)) {
        exitCinemaMode();
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("keydown", handleKeyDown);
      if (cinemaControlsTimeoutRef.current) {
        clearTimeout(cinemaControlsTimeoutRef.current);
      }
    };
  }, [isCinemaMode, isFullscreen, exitCinemaMode]);

  // Attach live local video stream to camera preview elements
  useEffect(() => {
    if (isCameraOn && localStream) {
      if (localVideoPreviewRef.current && localVideoPreviewRef.current.srcObject !== localStream) {
        localVideoPreviewRef.current.srcObject = localStream;
      }
      if (cinemaPipVideoRef.current && cinemaPipVideoRef.current.srcObject !== localStream) {
        cinemaPipVideoRef.current.srcObject = localStream;
      }
    } else {
      if (localVideoPreviewRef.current) {
        localVideoPreviewRef.current.srcObject = null;
      }
      if (cinemaPipVideoRef.current) {
        cinemaPipVideoRef.current.srcObject = null;
      }
    }
  }, [isCameraOn, localStream]);

  const safePlayVideo = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.play().then(() => {
        setAutoplayBlocked(false);
      }).catch((err) => {
        if (err?.name === "NotAllowedError") {
          if (videoRef.current) {
            videoRef.current.muted = true;
            setIsMuted(true);
            videoRef.current.play().then(() => {
              setAutoplayBlocked(false);
            }).catch(() => {
              setAutoplayBlocked(true);
            });
          }
        }
      });
    }
  }, []);

  const loadMediaStream = useCallback((contentType: string, contentId: string, directUrl?: string) => {
    if (!contentId && !directUrl) {
      setMediaUrl(null);
      return;
    }
    currentContentIdRef.current = contentId || null;
    if (contentType === "youtube" || directUrl?.includes("youtube.com") || directUrl?.includes("youtu.be")) {
      setMediaError(null);
      setMediaUrl(`https://www.youtube.com/watch?v=${contentId}`);
      setMediaLoading(false);
      return;
    }
    let url = directUrl || personalStreamUrl(contentType, contentId);
    if (!url && contentId) {
      url = `${API_BASE_URL}/api/v1/library/uploads/movies/${encodeURIComponent(contentId)}/stream/`;
    }
    if (!url) return;
    setMediaError(null);
    setMediaUrl(buildAuthenticatedStreamUrl(url, roomId));
    setMediaLoading(false);
  }, [roomId]);

  const handlePlayYouTube = async (videoId: string, title?: string, artworkUrl?: string) => {
    if (!room || !isHost) return;
    const videoTitle = title || "YouTube Video";
    const poster = artworkUrl || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    const ytUrl = `https://www.youtube.com/watch?v=${videoId}`;

    try {
      setActiveContentId(videoId);
      setActiveContentType("youtube");
      setActiveContentTitle(videoTitle);
      setActivePlaybackProvider("youtube");

      const updated = await updateRoom(room.id, {
        content_id: videoId,
        content_type: "youtube",
        playback_provider: "youtube",
        content_title: videoTitle,
        content_artwork_url: poster,
      });
      setRoom(updated);
      currentContentIdRef.current = videoId;
      setMediaUrl(ytUrl);
      setIsPlaying(true);
      setCurrentTime(0);

      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: "change_content",
            content_id: videoId,
            content_type: "youtube",
            playback_provider: "youtube",
            content_title: videoTitle,
            content_artwork_url: poster,
            media_url: ytUrl,
            is_playing: true,
          })
        );
        socketRef.current.send(
          JSON.stringify({
            type: "play",
            position: 0,
          })
        );
      }
    } catch (err: any) {
      alert(err?.message || "Failed to set YouTube video.");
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
        if (r.room_type === "music") {
          window.location.replace(`/music-rooms/${roomId}`);
          return;
        }

        setRoom(r);
        if (r.content_id) {
          setActiveContentId(r.content_id);
          setActiveContentType(r.content_type);
          setActiveContentTitle(r.content_title);
          setActivePlaybackProvider(r.playback_provider);
          currentContentIdRef.current = r.content_id;
          loadMediaStream(r.content_type, r.content_id, (r as any).media_url);
        }
        if (r.status === "ended") {
          setRoomEnded(true);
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
        const pbState = (r as any).playback_state;
        if (pbState) {
          const pbPlaying = Boolean(pbState.is_playing);
          const pbPos = typeof pbState.position === "number" ? pbState.position : 0;
          setIsPlaying(pbPlaying);
          setCurrentTime(pbPos);
          setSyncCommand({
            version: pbState.version || 1,
            position: pbPos,
            isPlaying: pbPlaying,
          });
        }
      })
      .catch((err: any) => {
        if (cancelled) return;
        if (err?.status === 401) {
          router.push(`/login?next=${encodeURIComponent(`/rooms/${roomId}`)}`);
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
      .catch(() => { });

    return () => {
      cancelled = true;
    };
  }, [roomId, router, loadMediaStream]);

  // Defensive redirect if room type is music
  useEffect(() => {
    if (room?.room_type === "music") {
      router.replace(`/music-rooms/${roomId}`);
    }
  }, [room?.room_type, roomId, router]);

  // WebSocket Connection for Authoritative Playback Sync, Chat & Media State
  useEffect(() => {
    if (!roomId || typeof window === "undefined") return;
    const token = localStorage.getItem("mf_access_token");
    if (!token) return;

    const wsUrl = getWebSocketRoomUrl(roomId, token);

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        try {
          ws.send(JSON.stringify({ type: "get_state" }));
        } catch {
          // ignore
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const msgType = data.event || data.type;
          const serverTime = data.server_time || new Date().toISOString();

          // Dispatch to WebRTC mesh engine for real live video/audio sync
          handleIncomingSignal(data);

          if (msgType === "state" || msgType === "playback:state") {
            if (data.room_type === "music") {
              router.replace(`/music-rooms/${roomId}`);
              return;
            }
            if (data.status === "ended") {
              setRoomEnded(true);
            }
            const serverPos = typeof data.position === "number" ? data.position : 0;
            const playing = Boolean(data.is_playing);
            setIsPlaying(playing);
            setCurrentTime(serverPos);
            setSyncCommand({
              version: data.playback_version || 1,
              position: serverPos,
              isPlaying: playing,
              senderId: data.host_id || data.host?.user_id,
              serverTime: serverTime,
            });

            if (Array.isArray(data.messages) && data.messages.length > 0) {
              setChatMessages((prev) => {
                const map = new Map<string, ChatMessage>();
                prev.forEach((m) => map.set(m.id, m));
                data.messages.forEach((m: ChatMessage) => map.set(m.id, m));
                return Array.from(map.values()).sort(
                  (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
                );
              });
            }

            pendingSyncRef.current = { position: serverPos, isPlaying: playing };

            if (data.content_id) {
              setActiveContentId(data.content_id);
              setActiveContentType(data.content_type || "youtube");
              setActiveContentTitle(data.content_title || "");
              setActivePlaybackProvider(data.playback_provider || "youtube");

              if (data.content_id !== currentContentIdRef.current) {
                currentContentIdRef.current = data.content_id;
                loadMediaStream(data.content_type, data.content_id, data.media_url);
              }
            }

            setRoom((prev) => {
              if (prev) {
                return {
                  ...prev,
                  content_id: data.content_id || prev.content_id,
                  content_type: data.content_type || prev.content_type,
                  content_title: data.content_title || prev.content_title,
                  content_artwork_url: data.content_artwork_url || prev.content_artwork_url,
                  playback_provider: data.playback_provider || prev.playback_provider,
                };
              }
              return {
                id: roomId,
                name: "Watch Room",
                room_type: "movie",
                status: data.status || "active",
                visibility: "public",
                host: data.host_id || data.host?.user_id || "",
                host_username: data.host_username || data.host?.username || "Host",
                participants: [],
                content_id: data.content_id,
                content_type: data.content_type || "youtube",
                content_title: data.content_title || "",
                content_artwork_url: data.content_artwork_url || "",
                playback_provider: data.playback_provider || "youtube",
                created_at: new Date().toISOString(),
              } as unknown as Room;
            });

            if (videoRef.current) {
              videoRef.current.currentTime = serverPos;
              if (playing) {
                safePlayVideo();
              } else {
                videoRef.current.pause();
              }
              pendingSyncRef.current = null;
            }
          } else if (msgType === "play" || msgType === "playback:play") {
            setIsPlaying(true);
            const targetPos = typeof data.position === "number" ? data.position : null;
            if (targetPos !== null) {
              setCurrentTime(targetPos);
            }
            setSyncCommand((prev) => ({
              version: data.playback_version || prev.version + 1,
              position: targetPos ?? prev.position,
              isPlaying: true,
              senderId: data.sender_id,
              serverTime: serverTime,
            }));
            if (videoRef.current) {
              if (targetPos !== null && Math.abs(videoRef.current.currentTime - targetPos) > 1.2) {
                videoRef.current.currentTime = targetPos;
              }
              safePlayVideo();
            } else {
              pendingSyncRef.current = { position: targetPos ?? 0, isPlaying: true };
            }
          } else if (msgType === "pause" || msgType === "playback:pause") {
            setIsPlaying(false);
            const targetPos = typeof data.position === "number" ? data.position : null;
            if (targetPos !== null) {
              setCurrentTime(targetPos);
            }
            setSyncCommand((prev) => ({
              version: data.playback_version || prev.version + 1,
              position: targetPos ?? prev.position,
              isPlaying: false,
              senderId: data.sender_id,
              serverTime: serverTime,
            }));
            if (videoRef.current) {
              if (targetPos !== null && Math.abs(videoRef.current.currentTime - targetPos) > 1.2) {
                videoRef.current.currentTime = targetPos;
              }
              videoRef.current.pause();
            }
            pendingSyncRef.current = null;
          } else if (msgType === "seek" || msgType === "playback:seek") {
            if (typeof data.position === "number") {
              setCurrentTime(data.position);
              setSyncCommand((prev) => ({
                version: data.playback_version || prev.version + 1,
                position: data.position,
                isPlaying: isPlaying,
                senderId: data.sender_id,
                serverTime: serverTime,
              }));
              if (videoRef.current) {
                videoRef.current.currentTime = data.position;
              }
            }
          } else if (msgType === "content_changed" || msgType === "playback:change") {
            currentContentIdRef.current = data.content_id;
            setActiveContentId(data.content_id);
            setActiveContentType(data.content_type || "youtube");
            setActiveContentTitle(data.content_title || "");
            setActivePlaybackProvider(data.playback_provider || "youtube");

            setRoom((prev) => {
              if (prev) {
                return {
                  ...prev,
                  content_id: data.content_id,
                  content_type: data.content_type,
                  content_title: data.content_title || prev.content_title,
                  content_artwork_url: data.content_artwork_url || prev.content_artwork_url,
                  playback_provider: data.playback_provider || prev.playback_provider,
                };
              }
              return {
                id: roomId,
                name: "Watch Room",
                room_type: "movie",
                status: "active",
                visibility: "public",
                host: "",
                host_username: "Host",
                participants: [],
                content_id: data.content_id,
                content_type: data.content_type || "youtube",
                content_title: data.content_title || "",
                content_artwork_url: data.content_artwork_url || "",
                playback_provider: data.playback_provider || "youtube",
                created_at: new Date().toISOString(),
              } as unknown as Room;
            });
            const serverPos = typeof data.position === "number" ? data.position : 0;
            const shouldPlay = Boolean(data.is_playing);
            setIsPlaying(shouldPlay);
            setCurrentTime(serverPos);
            setSyncCommand((prev) => ({
              version: data.playback_version || prev.version + 1,
              position: serverPos,
              isPlaying: shouldPlay,
              senderId: data.sender_id,
              serverTime: serverTime,
            }));
            pendingSyncRef.current = { position: serverPos, isPlaying: shouldPlay };
            loadMediaStream(data.content_type, data.content_id, data.media_url);
          } else if (msgType === "chat_message") {
            const newMsg: ChatMessage = {
              id: data.id || `${Date.now()}-${Math.random()}`,
              user_id: data.user_id,
              username: data.username,
              full_name: data.full_name || data.username,
              avatar_url: data.avatar_url,
              message: data.message,
              timestamp: data.timestamp || new Date().toISOString(),
            };
            setChatMessages((prev) => {
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });
          } else if (
            msgType === "participant_joined" ||
            msgType === "participant:joined" ||
            msgType === "participant_reconnected" ||
            msgType === "participant:reconnected" ||
            msgType === "participant_left"
          ) {
            getRoom(roomId).then(setRoom).catch(() => { });
          } else if (data.type === "room_ended") {
            setIsPlaying(false);
            if (videoRef.current) {
              videoRef.current.pause();
            }
            setRoom((prev) => (prev ? { ...prev, status: "ended" } : prev));
            setRoomEnded(true);
          } else if (data.type === "room_deleted") {
            setIsPlaying(false);
            if (videoRef.current) {
              videoRef.current.pause();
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
      // Ignore ws failure gracefully
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [roomId, loadMediaStream, safePlayVideo]);

  // Video metadata & auto sync
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || 0);
      if (pendingSyncRef.current) {
        videoRef.current.currentTime = pendingSyncRef.current.position;
        if (pendingSyncRef.current.isPlaying) {
          safePlayVideo();
        } else {
          videoRef.current.pause();
        }
        pendingSyncRef.current = null;
      }
    }
  };

  const handleCanPlay = () => {
    setBuffering(false);
    if (pendingSyncRef.current) {
      if (videoRef.current) {
        videoRef.current.currentTime = pendingSyncRef.current.position;
        if (pendingSyncRef.current.isPlaying) {
          safePlayVideo();
        } else {
          videoRef.current.pause();
        }
      }
      pendingSyncRef.current = null;
    } else if (isPlaying && videoRef.current && videoRef.current.paused) {
      safePlayVideo();
    }
  };

  const handleParticipantSyncPlay = useCallback(() => {
    if (videoRef.current) {
      if (Math.abs(videoRef.current.currentTime - currentTime) > 1.5) {
        videoRef.current.currentTime = currentTime;
      }
      videoRef.current.muted = false;
      videoRef.current.play().then(() => {
        setAutoplayBlocked(false);
        setIsPlaying(true);
      }).catch(() => {
        if (videoRef.current) {
          videoRef.current.muted = true;
          videoRef.current.play().then(() => setAutoplayBlocked(false)).catch(() => { });
        }
      });
    }
  }, [currentTime]);

  // Periodic Drift Reconciliation for HTML5 video
  useEffect(() => {
    if (isHost || !isPlaying) return;
    const interval = setInterval(() => {
      if (videoRef.current && syncCommand.serverTime) {
        try {
          const elapsed = Math.max(0, (Date.now() - new Date(syncCommand.serverTime).getTime()) / 1000);
          const expected = syncCommand.position + Math.min(elapsed, 60);
          const current = videoRef.current.currentTime;
          if (Math.abs(current - expected) > 1.8) {
            videoRef.current.currentTime = expected;
          }
        } catch {
          // ignore
        }
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [isHost, isPlaying, syncCommand]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Collaborative Playback Actions
  const handleHostPlay = (pos?: number) => {
    if (!isHost) {
      handleParticipantSyncPlay();
      return;
    }
    const finalPos = typeof pos === "number" ? pos : (videoRef.current ? videoRef.current.currentTime : currentTime);
    setIsPlaying(true);
    if (videoRef.current) {
      safePlayVideo();
    }
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "play",
          position: finalPos,
        })
      );
    }
  };

  const handleHostPause = (pos?: number) => {
    if (!isHost) {
      setHostWarning("Only the host can pause shared playback.");
      setTimeout(() => setHostWarning(null), 3000);
      return;
    }
    const finalPos = typeof pos === "number" ? pos : (videoRef.current ? videoRef.current.currentTime : currentTime);
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "pause",
          position: finalPos,
        })
      );
    }
  };

  const handleHostSeek = (newTime: number) => {
    if (!isHost) {
      setHostWarning("Only the host can seek shared playback.");
      setTimeout(() => setHostWarning(null), 3000);
      return;
    }
    const bounded = Math.max(0, duration > 0 ? Math.min(newTime, duration) : newTime);
    setCurrentTime(bounded);
    if (videoRef.current) {
      videoRef.current.currentTime = bounded;
    }
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "seek",
          position: bounded,
        })
      );
    }
  };

  const handleHostSkip = (delta: number) => {
    if (!isHost) {
      setHostWarning("Only the host can control playback.");
      setTimeout(() => setHostWarning(null), 3000);
      return;
    }
    const current = videoRef.current ? videoRef.current.currentTime : currentTime;
    handleHostSeek(current + delta);
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    setIsMuted(newVol === 0);
    if (videoRef.current) {
      videoRef.current.volume = newVol;
      videoRef.current.muted = newVol === 0;
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      const restored = volume === 0 ? 0.8 : volume;
      setVolume(restored);
      if (videoRef.current) {
        videoRef.current.muted = false;
        videoRef.current.volume = restored;
      }
    } else {
      setIsMuted(true);
      if (videoRef.current) {
        videoRef.current.muted = true;
      }
    }
  };

  // Auto-scroll chat to latest message
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    cinemaChatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Send Chat Message (Supports Enter to send and Shift+Enter for newline)
  const handleSendChat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");
    setChatError(null);

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "chat_message",
          message: text,
        })
      );
    } else {
      try {
        const res = await sendRoomMessage(roomId, text);
        if (res?.message) {
          const saved = res.message;
          setChatMessages((prev) => {
            if (prev.some((m) => m.id === String(saved.id))) return prev;
            return [
              ...prev,
              {
                id: String(saved.id),
                user_id: String(saved.user_id || saved.sender_id || user?.id || ""),
                username: saved.username || saved.sender_username || user?.username || "You",
                full_name: saved.full_name || saved.sender_full_name || user?.full_name || user?.username || "You",
                avatar_url: saved.avatar_url || saved.sender_avatar_url,
                message: saved.message || saved.content || text,
                timestamp: saved.timestamp || saved.created_at || new Date().toISOString(),
              },
            ];
          });
        }
      } catch (err: any) {
        setChatError(err.message || "Failed to send message.");
        setTimeout(() => setChatError(null), 4000);
      }
    }
  };

  const handleChatKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendChat();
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
      setIsPlaying(false);
      if (videoRef.current) {
        videoRef.current.pause();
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
      setIsPlaying(false);
      if (videoRef.current) {
        videoRef.current.pause();
      }
      router.push("/together");
    } catch (err: any) {
      alert(err?.message || "Failed to delete room.");
      setDeleting(false);
    }
  };

  const handleOpenPicker = async () => {
    setPickerOpen(true);
    setPickerLoading(true);
    try {
      const res = await getUploadedMovies(pickerTab);
      setMovieList(res.movies || []);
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
      const res = await getUploadedMovies(tab);
      setMovieList(res.movies || []);
    } catch {
      // ignore
    } finally {
      setPickerLoading(false);
    }
  };

  const handleSelectMedia = async (movie: UploadedMovie) => {
    if (!room) return;
    setSelectingContent(true);
    try {
      setActiveContentId(movie.id);
      setActiveContentType("personal_movie");
      setActiveContentTitle(movie.title);
      setActivePlaybackProvider("native");

      const updated = await updateRoom(room.id, {
        content_id: movie.id,
        content_type: "personal_movie",
        content_title: movie.title,
        content_artwork_url: movie.poster_url || "",
      });
      setRoom(updated);
      setPickerOpen(false);
      const streamUrl = (updated as any).media_url || movie.stream_url;
      loadMediaStream("personal_movie", movie.id, streamUrl);
      setIsPlaying(true);
      setCurrentTime(0);
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: "change_content",
            content_id: movie.id,
            content_type: "personal_movie",
            content_title: movie.title,
            content_artwork_url: movie.poster_url || "",
            media_url: streamUrl || "",
            is_playing: true,
          })
        );
        socketRef.current.send(
          JSON.stringify({
            type: "play",
            position: 0,
          })
        );
      }
    } catch (err: any) {
      alert(err?.message || "Failed to set room content.");
    } finally {
      setSelectingContent(false);
    }
  };

  const [switchingMode, setSwitchingMode] = useState(false);

  const handleSwitchToMusicRoom = async () => {
    if (!room || !isHost || switchingMode) return;
    setSwitchingMode(true);
    try {
      await updateRoom(room.id, { room_type: "music" });
      router.replace(`/music-rooms/${room.id}`);
    } catch (err: any) {
      alert(err?.message || "Failed to switch room to Music mode.");
      setSwitchingMode(false);
    }
  };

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

  const joinedParticipants: RoomParticipant[] =
    room?.participants.filter((p) => p.status === "joined") ?? [];
  const effectiveContentId = activeContentId || room?.content_id || null;
  const effectiveContentType = activeContentType || room?.content_type || "youtube";
  const effectiveContentTitle = activeContentTitle || room?.content_title || "Video";
  const effectivePlaybackProvider = activePlaybackProvider || room?.playback_provider || "youtube";
  const hasContent = Boolean(effectiveContentId);
  const isYouTubeContent = Boolean(
    effectiveContentId &&
    (effectiveContentType === "youtube" ||
      effectivePlaybackProvider === "youtube" ||
      effectivePlaybackProvider === "youtube-embed" ||
      /^[a-zA-Z0-9_-]{11}$/.test(effectiveContentId) ||
      effectiveContentId.includes("youtube.com") ||
      effectiveContentId.includes("youtu.be"))
  );

  if (loading || (!room && !error)) {
    return (
      <div className="h-[100dvh] w-[100vw] flex items-center justify-center bg-[#0A0D14] text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#2964EE]" />
          <p className="text-sm text-white/60 font-medium">Entering room...</p>
        </div>
      </div>
    );
  }

  if (error && !room) {
    return (
      <div className="h-[100dvh] w-[100vw] flex items-center justify-center bg-[#0A0D14] text-white p-6">
        <div className="bg-[#141A28] border border-white/10 rounded-3xl p-8 max-w-md w-full text-center space-y-4 shadow-2xl">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
          <h2 className="text-lg font-bold text-white">Unable to Enter Room</h2>
          <p className="text-xs text-white/60 leading-relaxed">{error}</p>
          <Link
            href="/together"
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition"
          >
            Return to Together
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AppShell hideNavigation={true}>
      {/* Master Cinema Flow Container: Entire room fullscreens together */}
      <div
        id="movie-flow-room-container"
        ref={roomContainerRef}
        onMouseMove={handleUserActivity}
        onTouchStart={handleUserActivity}
        onClick={handleUserActivity}
        className="h-[100dvh] w-[100vw] overflow-hidden flex flex-col bg-[#0A0D14] text-white relative select-none"
      >
        {/* Media Device Error Toast */}
        {mediaDeviceError && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-60 px-4 py-2.5 rounded-2xl bg-red-600/90 border border-red-400 text-white text-xs font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-white" />
            <span>{mediaDeviceError}</span>
            <button
              onClick={() => setMediaDeviceError(null)}
              className="ml-2 font-bold hover:opacity-80 text-white text-sm"
            >
              ×
            </button>
          </div>
        )}

        {/* Top In-Room Bar (Visible in Normal Mode, or on User Activity in Cinema Mode) */}
        <header
          className={`h-14 sm:h-16 px-4 sm:px-6 border-b border-white/10 bg-[#0E1320] flex items-center justify-between shrink-0 z-40 transition-opacity duration-300 ${isCinemaMode
            ? showCinemaControls
              ? "opacity-100 pointer-events-auto absolute top-0 inset-x-0 bg-gradient-to-b from-black/95 via-black/60 to-transparent border-none"
              : "opacity-0 pointer-events-none absolute top-0 inset-x-0"
            : "relative"
            }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {isCinemaMode ? (
              <button
                type="button"
                onClick={exitCinemaMode}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md"
                title="Exit Cinema Mode (Esc)"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit Cinema</span>
              </button>
            ) : (
              <Link
                href="/together"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white transition shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Together</span>
              </Link>
            )}

            <div className="h-4 w-px bg-white/20 hidden sm:block" />

            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#2964EE]/20 text-[#6BA0FF] border border-[#2964EE]/30 shrink-0">
                Watch Room
              </span>
              <h1 className="text-xs sm:text-sm md:text-base font-extrabold text-white truncate max-w-[120px] sm:max-w-xs md:max-w-md">
                {room?.name || "Watch Room"}
              </h1>
              {effectiveContentTitle && (
                <span className="text-xs text-white/50 truncate hidden lg:inline">
                  • {effectiveContentTitle}
                </span>
              )}
            </div>
          </div>

          {/* Controls Cluster */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Cinema Mode / Fullscreen Toggle Button */}
            <button
              type="button"
              onClick={toggleCinemaFullscreen}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-md transition cursor-pointer ${isCinemaMode
                ? "bg-purple-600 hover:bg-purple-700 text-white"
                : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20"
                }`}
              title={isCinemaMode ? "Exit Fullscreen (Esc)" : "Fullscreen Cinema Mode with Overlays"}
            >
              {isCinemaMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isCinemaMode ? "Exit Cinema" : "Cinema Mode"}</span>
            </button>

            {/* Microphone Toggle Button */}
            <button
              type="button"
              onClick={handleToggleMic}
              disabled={micLoading}
              className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${isMicOn
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25 ring-2 ring-emerald-400/30"
                : "bg-white/10 hover:bg-white/20 text-white/80 border border-white/10"
                }`}
              title={isMicOn ? "Mute Microphone" : "Unmute Microphone"}
            >
              {micLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isMicOn ? (
                <Mic className="w-3.5 h-3.5" />
              ) : (
                <MicOff className="w-3.5 h-3.5 text-white/60" />
              )}
              <span className="hidden md:inline">{isMicOn ? "Mic On" : "Muted"}</span>
            </button>

            {/* Camera Toggle Button */}
            <button
              type="button"
              onClick={handleToggleCamera}
              disabled={cameraLoading}
              className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${isCameraOn
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25 ring-2 ring-emerald-400/30"
                : "bg-white/10 hover:bg-white/20 text-white/80 border border-white/10"
                }`}
              title={isCameraOn ? "Turn Camera Off" : "Turn Camera On"}
            >
              {cameraLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isCameraOn ? (
                <Video className="w-3.5 h-3.5" />
              ) : (
                <VideoOff className="w-3.5 h-3.5 text-white/60" />
              )}
              <span className="hidden md:inline">{isCameraOn ? "Camera On" : "Camera"}</span>
            </button>

            {/* Watchers Toggle Button */}
            <button
              type="button"
              onClick={() => setCinemaParticipantsOpen((prev) => !prev)}
              className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${cinemaParticipantsOpen
                ? "bg-[#2964EE] text-white"
                : "bg-white/10 hover:bg-white/20 text-white/80 border border-white/10"
                }`}
              title="Toggle Connected Watchers Panel"
            >
              <Users className="w-3.5 h-3.5 text-[#6BA0FF]" />
              <span>{joinedParticipants.length}</span>
            </button>

            {/* Chat Overlay Toggle Button */}
            <button
              type="button"
              onClick={() => setCinemaChatOpen((prev) => !prev)}
              className={`px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${cinemaChatOpen
                ? "bg-[#2964EE] text-white"
                : "bg-white/10 hover:bg-white/20 text-white/80 border border-white/10"
                }`}
              title="Toggle In-Room Chat"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#6BA0FF]" />
              <span className="hidden sm:inline">Chat</span>
            </button>

            {/* Share Link */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white/80 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
              title="Share room link"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-white/60" />}
              <span className="hidden lg:inline">{copiedLink ? "Copied" : "Share"}</span>
            </button>

            {/* Host Controls */}
            {isHost && !roomEnded && (
              <button
                type="button"
                onClick={handleSwitchToMusicRoom}
                disabled={switchingMode}
                className="px-2.5 sm:px-3 py-1.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-bold shadow-md shadow-purple-500/20 transition flex items-center gap-1.5 cursor-pointer"
                title="Switch room to Apple Music Listen Together mode"
              >
                {switchingMode ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Radio className="w-3.5 h-3.5" />
                )}
                <span className="hidden lg:inline">Switch to Music</span>
              </button>
            )}

            {isHost && !roomEnded && (
              <button
                type="button"
                onClick={handleOpenPicker}
                className="px-2.5 py-1.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md transition flex items-center gap-1 cursor-pointer"
                title="Select movie or video to watch"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Change Video</span>
              </button>
            )}

            {isHost && !roomEnded && (
              <button
                type="button"
                onClick={() => setConfirmEndOpen(true)}
                className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                title="End Room for all participants"
              >
                <StopCircle className="w-3.5 h-3.5 text-red-400" />
                <span className="hidden lg:inline">End</span>
              </button>
            )}

            {/* Leave Room Button */}
            <Button
              variant="subtle"
              size="sm"
              onClick={handleLeave}
              disabled={leaving}
              leftIcon={<LogOut className="w-3.5 h-3.5 text-red-400" />}
            >
              {leaving ? "Leaving…" : "Leave"}
            </Button>
          </div>
        </header>

        {/* Main Stage: Continuous Media Stage + Floating Overlays */}
        <div className="flex-1 w-full h-full relative flex overflow-hidden">
          {/* Main Video Viewport (Occupies Full Area in Cinema Mode, or 8-col area in Normal Mode) */}
          <div
            className={`flex-1 h-full relative flex flex-col justify-center items-center bg-black overflow-hidden transition-all duration-300 ${isCinemaMode ? "w-full" : "p-3 sm:p-4 md:p-6 overflow-y-auto"
              }`}
          >
            {/* Host / Participant Notice Banner (Normal Mode only) */}
            {!isCinemaMode && !isHost && (
              <div className="w-full max-w-6xl mb-3 px-4 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs font-medium flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Only host <strong className="font-bold text-white">@{room?.host_username}</strong> controls playback. Your player stays in sync automatically.
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Viewer
                </span>
              </div>
            )}

            {/* Host Alert Notice Toast */}
            {hostWarning && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-red-600/90 border border-red-400 text-white text-xs font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in">
                <ShieldAlert className="w-4 h-4 text-white shrink-0" />
                <span>{hostWarning}</span>
              </div>
            )}

            {/* Single Continuous Player Canvas: Never unmounts on fullscreen toggles! */}
            <div
              className={`w-full relative flex items-center justify-center ${isCinemaMode
                ? "h-full bg-black"
                : "max-w-6xl aspect-video rounded-3xl overflow-hidden bg-black shadow-2xl border border-white/10"
                }`}
            >
              {!hasContent ? (
                <div className="flex flex-col items-center justify-center p-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-[#2964EE]/10 text-[#6BA0FF] flex items-center justify-center border border-[#2964EE]/20 shadow-inner">
                    <Film className="w-8 h-8" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <h3 className="text-xl font-bold text-white">Nothing Playing Yet</h3>
                    <p className="text-xs text-white/60">
                      {isHost
                        ? "Select a movie or paste a YouTube link in the in-room chat to watch together."
                        : `Waiting for the host (@${room?.host_username}) to select something to watch. Chat below!`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    {isHost && (
                      <>
                        <button
                          onClick={handleOpenPicker}
                          className="px-5 py-2.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-lg"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Select Video</span>
                        </button>
                        <button
                          onClick={handleSwitchToMusicRoom}
                          disabled={switchingMode}
                          className="px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-500/25 ring-1 ring-purple-400/40"
                          title="Transform this room into an Apple Music-style listening lounge"
                        >
                          {switchingMode ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Radio className="w-4 h-4" />
                          )}
                          <span>Switch to Music Room (Apple Style)</span>
                        </button>
                      </>
                    )}
                    <button
                      onClick={handleOpenInvite}
                      className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/10 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-[#6BA0FF]" />
                      <span>Invite Friends</span>
                    </button>
                  </div>
                </div>
              ) : isYouTubeContent ? (
                /* YouTube Player Mounted Permanently */
                <YouTubeRoomPlayer
                  videoId={effectiveContentId!}
                  title={effectiveContentTitle || room?.content_title}
                  isHost={isHost}
                  isPlaying={isPlaying}
                  syncPosition={syncCommand.position}
                  syncVersion={syncCommand.version}
                  syncServerTime={syncCommand.serverTime}
                  lastSenderId={syncCommand.senderId}
                  currentUserId={user?.id}
                  onHostPlay={handleHostPlay}
                  onHostPause={handleHostPause}
                  onHostSeek={handleHostSeek}
                  onDurationChange={(d) => {
                    if (d > 0) setDuration(d);
                  }}
                  onToggleFullscreen={toggleCinemaFullscreen}
                  isCinemaMode={isCinemaMode}
                />
              ) : (
                /* HTML5 Stream Player for Uploaded Personal Movies */
                <div className="w-full h-full relative flex items-center justify-center bg-black group select-none">
                  {mediaLoading ? (
                    <div className="flex flex-col items-center justify-center text-center text-xs text-white/70 space-y-2">
                      <Loader2 className="w-8 h-8 text-[#2964EE] animate-spin" />
                      <span>Loading synchronized stream…</span>
                    </div>
                  ) : mediaError ? (
                    <div className="flex flex-col items-center justify-center text-center text-xs text-red-400 p-6 space-y-3">
                      <AlertCircle className="w-9 h-9 text-red-500" />
                      <span className="font-semibold text-sm text-red-300">{mediaError}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (room) {
                            loadMediaStream(room.content_type, room.content_id, (room as any).media_url);
                          }
                        }}
                        className="px-5 py-2 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold"
                      >
                        Retry Playback
                      </button>
                    </div>
                  ) : mediaUrl ? (
                    <>
                      <video
                        ref={videoRef}
                        src={mediaUrl}
                        controls={false}
                        autoPlay={isPlaying}
                        playsInline
                        crossOrigin="anonymous"
                        onLoadedMetadata={handleLoadedMetadata}
                        onTimeUpdate={handleTimeUpdate}
                        onWaiting={() => setBuffering(true)}
                        onPlaying={() => setBuffering(false)}
                        onCanPlay={handleCanPlay}
                        onClick={() => {
                          if (isHost) {
                            isPlaying ? handleHostPause() : handleHostPlay();
                          } else {
                            if (isPlaying && (!videoRef.current || videoRef.current.paused || autoplayBlocked)) {
                              handleParticipantSyncPlay();
                            }
                          }
                        }}
                        className="max-w-full max-h-full object-contain cursor-pointer"
                      />

                      {/* Center Play Button Overlay for HTML5 video when paused */}
                      {!isPlaying && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isHost) {
                                handleHostPlay();
                              } else {
                                handleParticipantSyncPlay();
                              }
                            }}
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/40 flex items-center justify-center text-white shadow-[0_8px_32px_rgba(0,0,0,0.5)] transition-all duration-200 transform hover:scale-105 active:scale-95 pointer-events-auto cursor-pointer group/play"
                            title={isHost ? "Play Video" : "Sync & Play"}
                          >
                            <Play className="w-7 h-7 sm:w-9 sm:h-9 text-white fill-white ml-1 group-hover/play:scale-110 transition-transform duration-200" />
                          </button>
                        </div>
                      )}

                      {/* HTML5 Player Controls Overlay */}
                      <div
                        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-4 sm:p-5 flex flex-col gap-2.5 z-30 transition-opacity duration-300 ${isCinemaMode && !showCinemaControls ? "opacity-0 pointer-events-none" : "opacity-100"
                          }`}
                      >
                        {/* White Glowing Scrubber Line ("keep it white one") */}
                        <div className="flex items-center gap-3 w-full">
                          <span className="text-[11px] font-mono text-white/90 font-semibold shrink-0 select-none">
                            {formatTime(currentTime)}
                          </span>
                          <div className="relative flex-1 h-5 flex items-center group/scrubber cursor-pointer">
                            <div className="w-full h-1.5 rounded-full bg-white/25 overflow-hidden">
                              <div
                                className="h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] transition-[width] duration-75 ease-linear rounded-full"
                                style={{
                                  width: `${Math.min(100, Math.max(0, duration > 0 ? (currentTime / duration) * 100 : 0))}%`,
                                }}
                              />
                            </div>
                            <div
                              className="absolute w-3.5 h-3.5 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.95)] pointer-events-none transition-transform duration-75 group-hover/scrubber:scale-125"
                              style={{
                                left: `calc(${Math.min(100, Math.max(0, duration > 0 ? (currentTime / duration) * 100 : 0))}% - 7px)`,
                              }}
                            />
                            <input
                              type="range"
                              min={0}
                              max={duration || 100}
                              step={0.1}
                              value={currentTime}
                              onChange={(e) => {
                                if (isHost) {
                                  handleHostSeek(parseFloat(e.target.value));
                                } else {
                                  setHostWarning("Only the host can seek shared playback.");
                                  setTimeout(() => setHostWarning(null), 3000);
                                }
                              }}
                              className="w-full h-full opacity-0 cursor-pointer absolute inset-0 z-20"
                            />
                          </div>
                          <span className="text-[11px] font-mono text-white/90 font-semibold shrink-0 select-none">
                            {formatTime(duration)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleHostSkip(-10)}
                              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition cursor-pointer"
                              title="Rewind 10s"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                if (!isHost) {
                                  setHostWarning("Only the host can control shared playback.");
                                  setTimeout(() => setHostWarning(null), 3000);
                                  return;
                                }
                                isPlaying ? handleHostPause() : handleHostPlay();
                              }}
                              className="w-9 h-9 rounded-full bg-white hover:bg-white/90 text-black flex items-center justify-center shadow-lg shadow-white/20 transition-all active:scale-95 cursor-pointer"
                              title={isPlaying ? "Pause" : "Play"}
                            >
                              {isPlaying ? <Pause className="w-4 h-4 fill-black text-black" /> : <Play className="w-4 h-4 fill-black text-black ml-0.5" />}
                            </button>
                            <button
                              onClick={() => handleHostSkip(10)}
                              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition cursor-pointer"
                              title="Fast Forward 10s"
                            >
                              <RotateCw className="w-4 h-4" />
                            </button>

                            <div className="ml-2 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-[11px] font-medium">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <span>Live Collaborative Sync</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 text-white">
                              <button onClick={toggleMute} className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer text-white/90 hover:text-white">
                                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.05}
                                value={isMuted ? 0 : volume}
                                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                                className="w-16 sm:w-20 h-1.5 rounded-lg appearance-none bg-white/30 accent-white cursor-pointer"
                              />
                            </div>
                            <button
                              onClick={toggleCinemaFullscreen}
                              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition cursor-pointer"
                              title={isCinemaMode ? "Exit Fullscreen" : "Fullscreen Cinema Mode"}
                            >
                              {isCinemaMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              )}
            </div>

            {/* Connected Watchers Grid (In Normal Mode, below player) */}
            {!isCinemaMode && (
              <div className="w-full max-w-6xl mt-4 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#6BA0FF]" />
                    <span>Connected Watchers ({joinedParticipants.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenInvite}
                    className="text-xs font-bold text-[#6BA0FF] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>Invite Friends</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {joinedParticipants.map((p) => {
                    const isMe = p.user === user?.id;
                    const isThisHost = p.role === "host" || p.user === room?.host;
                    const hasCamera = isMe ? isCameraOn : Boolean(participantCameraStates[p.user]);
                    const isParticipantMuted = isMe ? !isMicOn : participantMicStates[p.user] === false;
                    const remoteStream = isMe ? null : remoteStreams[p.user];

                    return (
                      <div
                        key={p.id}
                        className="relative aspect-video rounded-2xl bg-[#0B0F19] border border-white/10 overflow-hidden flex flex-col items-center justify-center p-2 group shadow-sm transition hover:border-white/20"
                      >
                        {hasCamera ? (
                          isMe ? (
                            <video
                              ref={(el) => {
                                if (el && el.srcObject !== localStream) {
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
                              <Avatar name={p.full_name || p.username} size="md" src={p.avatar_url} />
                              <span className="mt-1.5 text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Video className="w-2.5 h-2.5 animate-pulse" /> Connecting Video...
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

                        {/* Participant Label Overlay */}
                        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between pointer-events-none z-10">
                          <span className="text-[11px] font-semibold text-white truncate drop-shadow px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-xs flex items-center gap-1">
                            <span>{isMe ? "You" : p.full_name || p.username}</span>
                            {isThisHost && <Crown className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                          </span>

                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center backdrop-blur-xs ${isParticipantMuted ? "bg-red-500/80 text-white" : "bg-emerald-500/80 text-white"
                              }`}
                            title={isParticipantMuted ? "Muted" : "Microphone active"}
                          >
                            {isParticipantMuted ? <MicOff className="w-2.5 h-2.5" /> : <Mic className="w-2.5 h-2.5" />}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Floating Picture-In-Picture Camera Streams (Visible in Cinema Mode for any Active Cameras) */}
          {isCinemaMode && (
            <div className="absolute left-4 bottom-20 z-40 flex items-center gap-2 max-w-[calc(100vw-360px)] overflow-x-auto no-scrollbar pointer-events-auto">
              {joinedParticipants
                .filter((p) => (p.user === user?.id ? isCameraOn : Boolean(participantCameraStates[p.user])))
                .map((p) => {
                  const isMe = p.user === user?.id;
                  const remoteStream = isMe ? null : remoteStreams[p.user];
                  return (
                    <div
                      key={p.id}
                      className="w-36 sm:w-44 aspect-video rounded-2xl overflow-hidden border-2 border-emerald-500/50 shadow-2xl bg-black relative shrink-0 animate-in fade-in"
                    >
                      {isMe ? (
                        <video
                          ref={(el) => {
                            if (el && el.srcObject !== localStream) el.srcObject = localStream;
                          }}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover -scale-x-100"
                        />
                      ) : remoteStream ? (
                        <video
                          ref={(el) => {
                            if (el && el.srcObject !== remoteStream) el.srcObject = remoteStream;
                          }}
                          autoPlay
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center">
                          <Avatar name={p.full_name || p.username} size="sm" src={p.avatar_url} />
                          <span className="text-[9px] text-emerald-400 mt-1">Connecting Video...</span>
                        </div>
                      )}
                      <div className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-bold text-white flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="truncate max-w-[100px]">{isMe ? "You" : p.full_name || p.username}</span>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* Universal Background WebRTC Audio Players for Remote Voices */}
          <div className="hidden">
            {joinedParticipants
              .filter((p) => p.user !== user?.id && remoteStreams[p.user])
              .map((p) => (
                <audio
                  key={`bg-audio-${p.user}`}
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

          {/* Floating In-Room Chat Overlay (Right Side) */}
          {cinemaChatOpen ? (
            <aside
              className={`${isCinemaMode
                ? "absolute right-3 sm:right-5 top-16 bottom-20 w-80 md:w-96 z-40 flex flex-col bg-[#0B0F19]/85 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden transition-all duration-300"
                : "w-80 md:w-96 border-l border-white/10 bg-[#0E1320] flex flex-col h-full shrink-0 z-30"
                }`}
            >
              <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-white/5 shrink-0">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#6BA0FF]" />
                  <span className="text-xs font-bold text-white">In-Room Chat</span>
                  <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/20 px-1.5 py-0.5 rounded-full">
                    LIVE
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCinemaChatOpen(false)}
                  className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  title="Collapse Chat"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Chat Messages Scrollable Body */}
              <div className="flex-1 p-3.5 overflow-y-auto space-y-3 no-scrollbar bg-black/20">
                {chatMessages.length === 0 ? (
                  <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center text-xs text-white/50 space-y-2 py-8">
                    <MessageSquare className="w-8 h-8 text-white/20 mx-auto" />
                    <p className="font-bold text-sm text-white">Say hello to the room</p>
                    <p className="text-[11px] text-white/40">Paste YouTube links or chat live.</p>
                  </div>
                ) : (
                  chatMessages.map((m) => (
                    <div key={m.id} className="flex items-start gap-2.5 text-left">
                      <div className="w-6 h-6 rounded-full bg-[#2964EE]/20 border border-[#2964EE]/30 text-[#6BA0FF] flex items-center justify-center overflow-hidden shrink-0 text-[10px] font-bold mt-0.5">
                        {m.avatar_url ? (
                          <img src={m.avatar_url} alt={m.full_name || m.username} className="w-full h-full object-cover" />
                        ) : (
                          (m.full_name || m.username || "U").charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <strong className="text-white/90 font-semibold truncate">
                            {m.full_name || m.username}
                          </strong>
                          {room && (m.user_id === room.host || m.username === room.host_username) && (
                            <Crown className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                          )}
                          <span className="text-[9px] text-white/40 font-mono shrink-0">
                            {new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <div className="text-xs text-white bg-white/10 border border-white/10 p-2.5 rounded-2xl backdrop-blur-sm inline-block max-w-[95%] break-words">
                          {m.message}
                        </div>
                        {findYouTubeUrls(m.message).map((yt) => (
                          <YouTubeChatCard
                            key={yt.videoId}
                            videoId={yt.videoId}
                            originalUrl={yt.url}
                            isHost={isHost}
                            onPlayInRoom={handlePlayYouTube}
                          />
                        ))}
                      </div>
                    </div>
                  ))
                )}
                <div ref={isCinemaMode ? cinemaChatBottomRef : chatBottomRef} />
              </div>

              {/* Chat Error */}
              {chatError && (
                <div className="px-3 py-1.5 bg-red-500/20 border-t border-red-500/30 text-red-200 text-xs flex items-center justify-between">
                  <span>{chatError}</span>
                  <button type="button" onClick={() => setChatError(null)} className="text-red-400 font-bold ml-2">
                    ×
                  </button>
                </div>
              )}

              {/* Functional Chat Input Form */}
              <form onSubmit={handleSendChat} className="p-3 bg-white/5 border-t border-white/10 flex items-center gap-2 shrink-0">
                <textarea
                  rows={1}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleChatKeyDown}
                  placeholder="Chat with watchers… (Enter to send, Shift+Enter for newline)"
                  className="flex-1 px-3.5 py-2 rounded-2xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#2964EE] resize-none max-h-24"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="w-8 h-8 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white flex items-center justify-center disabled:opacity-40 transition cursor-pointer shrink-0"
                  title="Send message (Enter)"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </aside>
          ) : (
            /* Collapsed Chat Reopen Button */
            <button
              type="button"
              onClick={() => setCinemaChatOpen(true)}
              className="absolute right-4 bottom-24 z-40 p-3 rounded-full bg-[#0B0F19]/85 hover:bg-[#1B2236] backdrop-blur-xl border border-white/15 text-white shadow-2xl transition flex items-center gap-2 group cursor-pointer"
              title="Open Chat Overlay"
            >
              <MessageSquare className="w-4 h-4 text-[#6BA0FF] group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold pr-1">Chat ({chatMessages.length})</span>
            </button>
          )}

          {/* Floating Watchers Panel Overlay (Left Side) */}
          {cinemaParticipantsOpen ? (
            <div className="absolute left-4 top-16 max-h-[75vh] w-72 z-40 flex flex-col bg-[#0B0F19]/85 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden transition-all duration-300">
              <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-white/5 shrink-0">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#6BA0FF]" />
                  <span className="text-xs font-bold text-white">Watchers ({joinedParticipants.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCinemaParticipantsOpen(false)}
                  className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  title="Close Watchers Panel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 p-3 overflow-y-auto space-y-2 no-scrollbar">
                {joinedParticipants.map((p) => {
                  const isMe = p.user === user?.id;
                  const isThisHost = p.role === "host" || p.user === room?.host;
                  const hasCamera = isMe ? isCameraOn : Boolean(participantCameraStates[p.user]);
                  const isParticipantMuted = isMe ? !isMicOn : participantMicStates[p.user] === false;

                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={p.full_name || p.username} size="sm" src={p.avatar_url} />
                        <div className="min-w-0 text-left">
                          <div className="text-xs font-semibold text-white truncate flex items-center gap-1">
                            <span>{isMe ? "You" : p.full_name || p.username}</span>
                            {isThisHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-white/40 truncate">@{p.username}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasCamera && !isMe && remoteStreams[p.user] && (
                          <div className="w-10 h-6 rounded overflow-hidden border border-emerald-500/40 bg-black">
                            <video
                              ref={(el) => {
                                const st = remoteStreams[p.user];
                                if (el && st && el.srcObject !== st) el.srcObject = st;
                              }}
                              autoPlay
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <span
                          className={`p-1 rounded-md ${hasCamera ? "bg-emerald-500/20 text-emerald-400" : "bg-white/5 text-white/30"
                            }`}
                          title={hasCamera ? "Camera On" : "Camera Off"}
                        >
                          {hasCamera ? <Video className="w-3 h-3" /> : <VideoOff className="w-3 h-3" />}
                        </span>
                        <span
                          className={`p-1 rounded-md ${isParticipantMuted ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400"
                            }`}
                          title={isParticipantMuted ? "Muted" : "Microphone active"}
                        >
                          {isParticipantMuted ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-2.5 border-t border-white/10 bg-white/5 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenInvite}
                  className="w-full py-1.5 rounded-xl bg-[#2964EE]/20 hover:bg-[#2964EE]/30 border border-[#2964EE]/40 text-xs font-semibold text-[#6BA0FF] flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Invite Friends</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Content Picker Modal (Host Only) */}
        {pickerOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#121828] rounded-3xl border border-white/10 shadow-2xl max-w-lg w-full p-6 space-y-4 text-white">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-base font-bold text-white">Choose Video for Room</h3>
                <button
                  onClick={() => setPickerOpen(false)}
                  className="p-1 rounded-full text-white/60 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-2 bg-white/5 p-1 rounded-full border border-white/10">
                <button
                  onClick={() => handleSwitchPickerTab("mine")}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold transition ${pickerTab === "mine" ? "bg-white/15 text-white shadow-xs" : "text-white/60 hover:text-white"
                    }`}
                >
                  My Uploaded Videos
                </button>
                <button
                  onClick={() => handleSwitchPickerTab("all")}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold transition ${pickerTab === "all" ? "bg-white/15 text-white shadow-xs" : "text-white/60 hover:text-white"
                    }`}
                >
                  Community / Friends
                </button>
              </div>

              {/* Media List */}
              <div className="max-h-72 overflow-y-auto space-y-2 no-scrollbar">
                {pickerLoading ? (
                  <div className="py-8 text-center text-xs text-white/60">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#2964EE]" />
                    <span>Loading available videos…</span>
                  </div>
                ) : movieList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-white/60 space-y-2">
                    <p>No uploaded videos found in this category.</p>
                    <Link href="/movies/upload" className="inline-block text-[#6BA0FF] font-bold hover:underline">
                      Upload a new video &rarr;
                    </Link>
                  </div>
                ) : (
                  movieList.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => handleSelectMedia(m)}
                      className="flex items-center justify-between p-3 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#2964EE]/20 text-[#6BA0FF] flex items-center justify-center shrink-0">
                          <Film className="w-5 h-5" />
                        </div>
                        <div className="text-left">
                          <div className="text-xs font-bold text-white">{m.title}</div>
                          <div className="text-[10px] text-white/50">
                            By @{m.owner?.username || "you"} • {m.visibility}
                          </div>
                        </div>
                      </div>
                      <Button variant="subtle" size="sm" disabled={selectingContent}>
                        {selectingContent ? "Selecting…" : "Select"}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Invite Friends Modal */}
        {inviteOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#121828] rounded-3xl border border-white/10 shadow-2xl max-w-md w-full p-6 space-y-4 text-white">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-base font-bold text-white">Invite Friends</h3>
                <button
                  onClick={() => setInviteOpen(false)}
                  className="p-1 rounded-full text-white/60 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2 no-scrollbar">
                {friendsLoading ? (
                  <div className="py-8 text-center text-xs text-white/60">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#2964EE]" />
                    <span>Loading friends list…</span>
                  </div>
                ) : friendsList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-white/60">
                    <p>You haven&apos;t added any friends yet.</p>
                    <Link href="/friends" className="inline-block text-[#6BA0FF] font-bold hover:underline mt-2">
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
                        className="flex items-center justify-between p-3 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 transition"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar name={friendUser.full_name || friendUser.username} size="sm" src={friendUser.avatar_url} />
                          <div className="text-left">
                            <div className="text-xs font-bold text-white">
                              {friendUser.full_name || friendUser.username}
                            </div>
                            <div className="text-[10px] text-white/50">@{friendUser.username}</div>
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-[#121828] rounded-[28px] border border-white/10 p-6 sm:p-8 max-w-[420px] w-full shadow-2xl space-y-5 text-left text-white">
              <div className="w-12 h-12 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 flex items-center justify-center">
                <StopCircle className="w-6 h-6 text-red-400" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-extrabold text-white tracking-tight">End Room</h2>
                <p className="text-sm text-white/60 leading-relaxed">
                  End this room? Everyone will be disconnected and the session will be marked as completed.
                </p>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(false)}
                  disabled={ending}
                  className="px-5 py-2.5 rounded-full border border-white/10 hover:bg-white/10 text-xs font-semibold text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleEndRoom}
                  disabled={ending}
                  className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition flex items-center gap-2 cursor-pointer"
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-[#121828] rounded-[28px] border border-white/10 p-6 sm:p-8 max-w-[420px] w-full shadow-2xl space-y-5 text-left text-white">
              <div className="w-12 h-12 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-red-400" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-extrabold text-white tracking-tight">Delete Room</h2>
                <p className="text-sm text-white/60 leading-relaxed">
                  Delete this room? This action will permanently remove the room and its associated data.
                </p>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  disabled={deleting}
                  className="px-5 py-2.5 rounded-full border border-white/10 hover:bg-white/10 text-xs font-semibold text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteRoom}
                  disabled={deleting}
                  className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition flex items-center gap-2 cursor-pointer"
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
