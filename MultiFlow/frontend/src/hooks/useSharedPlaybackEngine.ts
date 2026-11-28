"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { API_BASE_URL } from "@/lib/api";
import { personalStreamUrl } from "@/lib/roomApi";

export interface SharedPlaybackState {
  mediaId: string | null;
  mediaType: string;
  mediaTitle: string;
  mediaArtwork: string;
  mediaUrl: string | null;
  playbackProvider: string;
  isYouTube: boolean;
  hasContent: boolean;

  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  version: number;
  serverTime: string | null;
  lastSenderId: string | null;

  isHost: boolean;
  hostId: string | null;
  hostUsername: string | null;

  autoplayBlocked: boolean;
  mediaLoading: boolean;
  mediaError: string | null;
  hostWarning: string | null;
}

export interface UseSharedPlaybackEngineProps {
  roomId: string;
  roomType: "movie" | "music";
  currentUser: { id: string; username: string; full_name?: string } | null;
  roomHostId?: string | null;
  roomHostUsername?: string | null;
  socketRef: React.RefObject<WebSocket | null>;
  mediaElementRef?: React.RefObject<HTMLMediaElement | null>;
  onTrackEnded?: () => void;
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

export function useSharedPlaybackEngine({
  roomId,
  roomType,
  currentUser,
  roomHostId,
  roomHostUsername,
  socketRef,
  mediaElementRef,
  onTrackEnded,
}: UseSharedPlaybackEngineProps) {
  // 1. Authoritative Media Content State
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<string>(roomType === "movie" ? "movie" : "track");
  const [mediaTitle, setMediaTitle] = useState<string>("");
  const [mediaArtwork, setMediaArtwork] = useState<string>("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [playbackProvider, setPlaybackProvider] = useState<string>("");

  // 2. Authoritative Playback Synchronization State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [version, setVersion] = useState<number>(1);
  const [serverTime, setServerTime] = useState<string | null>(null);
  const [lastSenderId, setLastSenderId] = useState<string | null>(null);

  // 3. Status and Error States
  const [mediaLoading, setMediaLoading] = useState<boolean>(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [hostWarning, setHostWarning] = useState<string | null>(null);

  // Controller Host State
  const [effectiveHostId, setEffectiveHostId] = useState<string | null>(roomHostId || null);
  const [effectiveHostUsername, setEffectiveHostUsername] = useState<string | null>(roomHostUsername || null);

  const currentContentIdRef = useRef<string | null>(null);
  const hasUnlockedAudioRef = useRef<boolean>(false);
  const isInternalActionRef = useRef<boolean>(false);
  const lastHostActionTimeRef = useRef<number>(0);
  const pendingSyncRef = useRef<{ position: number; isPlaying: boolean; version: number } | null>(null);

  const isHost = Boolean(
    currentUser &&
      ((effectiveHostId && effectiveHostId === currentUser.id) ||
        (effectiveHostUsername && effectiveHostUsername === currentUser.username))
  );

  const hasContent = Boolean(mediaId);

  const isYouTube = Boolean(
    mediaId &&
      (mediaType === "youtube" ||
        playbackProvider === "youtube" ||
        playbackProvider === "youtube-embed" ||
        /^[a-zA-Z0-9_-]{11}$/.test(mediaId) ||
        mediaId.includes("youtube.com") ||
        mediaId.includes("youtu.be"))
  );

  // Latency compensation calculation
  const calculateExpectedPosition = useCallback(
    (basePos: number, isCurrentlyPlaying: boolean, serverTimeStr?: string | null, rate: number = 1.0) => {
      if (!isCurrentlyPlaying || !serverTimeStr) return basePos;
      try {
        const elapsed = Math.max(0, (Date.now() - new Date(serverTimeStr).getTime()) / 1000);
        const cappedElapsed = Math.min(elapsed, 60);
        return basePos + cappedElapsed * rate;
      } catch {
        return basePos;
      }
    },
    []
  );

  // Universal User Gesture Listener to unlock browser audio
  useEffect(() => {
    const unlock = () => {
      if (!hasUnlockedAudioRef.current) {
        hasUnlockedAudioRef.current = true;
        setAutoplayBlocked(false);
        if (mediaElementRef?.current) {
          try {
            mediaElementRef.current.muted = false;
          } catch {
            // ignore
          }
        }
      }
    };
    window.addEventListener("click", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, [mediaElementRef]);

  // Safe HTML5 Play Trigger (with Muted Fallback)
  const safePlayMedia = useCallback(() => {
    const el = mediaElementRef?.current;
    if (!el) return;
    el.play()
      .then(() => {
        setAutoplayBlocked(false);
      })
      .catch((err) => {
        if (err?.name === "NotAllowedError") {
          // Attempt muted autoplay fallback so participant playback starts visually in sync
          el.muted = true;
          el.play()
            .then(() => {
              setAutoplayBlocked(!hasUnlockedAudioRef.current);
            })
            .catch(() => {
              setAutoplayBlocked(true);
            });
        }
      });
  }, [mediaElementRef]);

  // Media Stream Resolver
  const loadMediaStream = useCallback(
    (contentType: string, contentId: string, directUrl?: string) => {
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
      let url = directUrl || personalStreamUrl(contentType, contentId, roomType);
      if (!url && contentId) {
        const sub = roomType === "movie" ? "movies" : "tracks";
        url = `${API_BASE_URL}/api/v1/library/uploads/${sub}/${encodeURIComponent(contentId)}/stream/`;
      }
      if (!url) return;
      setMediaError(null);
      setMediaUrl(buildAuthenticatedStreamUrl(url, roomId));
      setMediaLoading(false);
    },
    [roomId, roomType]
  );

  // Playback Action Handlers (Master host for movies; collaborative party for music)
  const handleHostPlay = useCallback(
    (pos?: number) => {
      if (!isHost && roomType !== "music") {
        setHostWarning("Only the host can control shared playback.");
        setTimeout(() => setHostWarning(null), 3000);
        return;
      }
      const el = mediaElementRef?.current;
      const finalPos = typeof pos === "number" ? pos : (el ? el.currentTime : currentTime);
      setIsPlaying(true);
      setCurrentTime(finalPos);
      setVersion((v) => v + 1);
      lastHostActionTimeRef.current = Date.now();
      isInternalActionRef.current = true;

      if (el) {
        el.currentTime = finalPos;
        safePlayMedia();
      }

      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: "play",
            position: finalPos,
          })
        );
      }

      setTimeout(() => {
        isInternalActionRef.current = false;
      }, 400);
    },
    [isHost, roomType, currentTime, mediaElementRef, safePlayMedia, socketRef]
  );

  const handleHostPause = useCallback(
    (pos?: number) => {
      if (!isHost && roomType !== "music") {
        setHostWarning("Only the host can control shared playback.");
        setTimeout(() => setHostWarning(null), 3000);
        return;
      }
      const el = mediaElementRef?.current;
      const finalPos = typeof pos === "number" ? pos : (el ? el.currentTime : currentTime);
      setIsPlaying(false);
      setCurrentTime(finalPos);
      setVersion((v) => v + 1);
      lastHostActionTimeRef.current = Date.now();
      isInternalActionRef.current = true;

      if (el) {
        el.currentTime = finalPos;
        el.pause();
      }

      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: "pause",
            position: finalPos,
          })
        );
      }

      setTimeout(() => {
        isInternalActionRef.current = false;
      }, 400);
    },
    [isHost, roomType, currentTime, mediaElementRef, socketRef]
  );

  const handleHostSeek = useCallback(
    (pos: number) => {
      if (!isHost && roomType !== "music") {
        setHostWarning("Only the host can control shared playback.");
        setTimeout(() => setHostWarning(null), 3000);
        return;
      }
      const bounded = Math.max(0, pos);
      setCurrentTime(bounded);
      setVersion((v) => v + 1);
      lastHostActionTimeRef.current = Date.now();
      isInternalActionRef.current = true;

      const el = mediaElementRef?.current;
      if (el) {
        el.currentTime = bounded;
      }

      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: "seek",
            position: bounded,
          })
        );
      }

      setTimeout(() => {
        isInternalActionRef.current = false;
      }, 400);
    },
    [isHost, roomType, mediaElementRef, socketRef]
  );

  const handleHostChangeContent = useCallback(
    (params: {
      contentId: string;
      contentType: string;
      title?: string;
      artworkUrl?: string;
      playbackProvider?: string;
      mediaUrl?: string;
      isPlaying?: boolean;
    }) => {
      if (!isHost) return;
      const {
        contentId,
        contentType,
        title = "",
        artworkUrl = "",
        playbackProvider = "",
        mediaUrl = "",
        isPlaying = true,
      } = params;

      setMediaId(contentId);
      setMediaType(contentType);
      setMediaTitle(title);
      setMediaArtwork(artworkUrl);
      setPlaybackProvider(playbackProvider);
      setIsPlaying(isPlaying);
      setCurrentTime(0);

      loadMediaStream(contentType, contentId, mediaUrl);

      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: "change_content",
            content_id: contentId,
            content_type: contentType,
            content_title: title,
            content_artwork_url: artworkUrl,
            playback_provider: playbackProvider,
            media_url: mediaUrl,
            is_playing: isPlaying,
          })
        );
        if (isPlaying) {
          socketRef.current.send(
            JSON.stringify({
              type: "play",
              position: 0,
            })
          );
        }
      }
    },
    [isHost, loadMediaStream, socketRef]
  );

  // Participant "Tap to Join Playback" / Sync Action
  const handleParticipantTapToJoin = useCallback(() => {
    hasUnlockedAudioRef.current = true;
    setAutoplayBlocked(false);

    const targetPos = calculateExpectedPosition(currentTime, isPlaying, serverTime, playbackRate);
    const el = mediaElementRef?.current;
    if (el) {
      el.muted = false;
      el.currentTime = targetPos;
      if (isPlaying) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    }
  }, [calculateExpectedPosition, currentTime, isPlaying, mediaElementRef, playbackRate, serverTime]);

  // Authoritative WebSocket Event Dispatcher
  const handleIncomingPlaybackEvent = useCallback(
    (data: any) => {
      const msgType = data.event || data.type;
      const sTime = data.server_time || new Date().toISOString();

      if (data.host_id) setEffectiveHostId(data.host_id);
      if (data.host_username) setEffectiveHostUsername(data.host_username);

      // 1. Authoritative State on Join or Sync
      if (msgType === "state" || msgType === "playback:state") {
        const sPos = typeof data.position === "number" ? data.position : 0;
        const sPlaying = Boolean(data.is_playing);
        const sRate = typeof data.playback_rate === "number" ? data.playback_rate : 1.0;
        const sVer = data.playback_version || 1;

        setIsPlaying(sPlaying);
        setPlaybackRate(sRate);
        setVersion(sVer);
        setServerTime(sTime);
        if (data.sender_id) setLastSenderId(data.sender_id);

        if (data.content_id) {
          setMediaId(data.content_id);
          setMediaType(data.content_type || (roomType === "movie" ? "movie" : "track"));
          setMediaTitle(data.content_title || "");
          setMediaArtwork(data.content_artwork_url || "");
          setPlaybackProvider(data.playback_provider || "");

          if (data.content_id !== currentContentIdRef.current) {
            currentContentIdRef.current = data.content_id;
            loadMediaStream(data.content_type, data.content_id, data.media_url);
          }
        }

        const expectedPos = calculateExpectedPosition(sPos, sPlaying, sTime, sRate);
        setCurrentTime(expectedPos);

        const el = mediaElementRef?.current;
        if (el) {
          el.currentTime = expectedPos;
          if (sPlaying) {
            safePlayMedia();
          } else {
            el.pause();
          }
        } else {
          pendingSyncRef.current = { position: expectedPos, isPlaying: sPlaying, version: sVer };
        }
      }

      // 2. Playback: Play
      else if (msgType === "play" || msgType === "playback:play") {
        const targetPos = typeof data.position === "number" ? data.position : currentTime;
        const sVer = data.playback_version || version + 1;
        setIsPlaying(true);
        setVersion(sVer);
        setServerTime(sTime);
        if (data.sender_id) setLastSenderId(data.sender_id);

        const expectedPos = calculateExpectedPosition(targetPos, true, sTime, playbackRate);
        setCurrentTime(expectedPos);

        const el = mediaElementRef?.current;
        if (el) {
          if (Math.abs(el.currentTime - expectedPos) > 1.2) {
            el.currentTime = expectedPos;
          }
          safePlayMedia();
        } else {
          pendingSyncRef.current = { position: expectedPos, isPlaying: true, version: sVer };
        }
      }

      // 3. Playback: Pause
      else if (msgType === "pause" || msgType === "playback:pause") {
        const targetPos = typeof data.position === "number" ? data.position : currentTime;
        const sVer = data.playback_version || version + 1;
        setIsPlaying(false);
        setVersion(sVer);
        setServerTime(sTime);
        if (data.sender_id) setLastSenderId(data.sender_id);
        setCurrentTime(targetPos);

        const el = mediaElementRef?.current;
        if (el) {
          if (Math.abs(el.currentTime - targetPos) > 1.2) {
            el.currentTime = targetPos;
          }
          el.pause();
        }
        pendingSyncRef.current = null;
      }

      // 4. Playback: Seek
      else if (msgType === "seek" || msgType === "playback:seek") {
        if (typeof data.position === "number") {
          const sPos = data.position;
          const sVer = data.playback_version || version + 1;
          setVersion(sVer);
          setServerTime(sTime);
          if (data.sender_id) setLastSenderId(data.sender_id);
          setCurrentTime(sPos);

          const el = mediaElementRef?.current;
          if (el) {
            el.currentTime = sPos;
          }
        }
      }

      // 5. Playback: Content Changed
      else if (msgType === "content_changed" || msgType === "playback:change") {
        const newContentId = data.content_id;
        const newType = data.content_type || (roomType === "movie" ? "movie" : "track");
        const newTitle = data.content_title || "";
        const newArtwork = data.content_artwork_url || "";
        const newProvider = data.playback_provider || "";
        const shouldPlay = Boolean(data.is_playing);
        const sPos = typeof data.position === "number" ? data.position : 0;
        const sVer = data.playback_version || version + 1;

        currentContentIdRef.current = newContentId;
        setMediaId(newContentId);
        setMediaType(newType);
        setMediaTitle(newTitle);
        setMediaArtwork(newArtwork);
        setPlaybackProvider(newProvider);
        setIsPlaying(shouldPlay);
        setCurrentTime(sPos);
        setVersion(sVer);
        setServerTime(sTime);
        if (data.sender_id) setLastSenderId(data.sender_id);

        loadMediaStream(newType, newContentId, data.media_url);

        const el = mediaElementRef?.current;
        if (el) {
          el.currentTime = sPos;
          if (shouldPlay) {
            safePlayMedia();
          } else {
            el.pause();
          }
        } else {
          pendingSyncRef.current = { position: sPos, isPlaying: shouldPlay, version: sVer };
        }
      }
    },
    [
      calculateExpectedPosition,
      currentTime,
      loadMediaStream,
      mediaElementRef,
      playbackRate,
      roomType,
      safePlayMedia,
      version,
    ]
  );

  // Periodic Drift Reconciliation (every 3.5s for non-host participants during active playback)
  useEffect(() => {
    if (isHost || !isPlaying || !serverTime) return;

    const interval = setInterval(() => {
      const el = mediaElementRef?.current;
      if (!el || el.paused) return;

      const expected = calculateExpectedPosition(currentTime, true, serverTime, playbackRate);
      const actual = el.currentTime;
      const drift = Math.abs(actual - expected);

      // Only seek if drift exceeds tolerance threshold (1.2s), preserving smooth continuous playback
      if (drift > 1.2) {
        el.currentTime = expected;
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [calculateExpectedPosition, currentTime, isHost, isPlaying, mediaElementRef, playbackRate, serverTime]);

  return {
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
    hostId: effectiveHostId,
    hostUsername: effectiveHostUsername,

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
    onParticipantTapToJoin: handleParticipantTapToJoin,
    loadMediaStream,
    safePlayMedia,
    handleIncomingPlaybackEvent,
    calculateExpectedPosition,
  };
}
