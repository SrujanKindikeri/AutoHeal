"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  AlertCircle,
  ExternalLink,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Loader2,
  Lock,
} from "lucide-react";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

interface YouTubeRoomPlayerProps {
  videoId: string;
  title?: string;
  isHost: boolean;
  isPlaying: boolean;
  syncPosition?: number;
  serverPosition?: number;
  syncVersion?: number;
  syncServerTime?: string;
  lastSenderId?: string;
  currentUserId?: string;
  onHostPlay: (position?: number) => void;
  onHostPause: (position?: number) => void;
  onHostSeek: (position: number) => void;
  onEnded?: () => void;
  onDurationChange?: (duration: number) => void;
  onTimeUpdate?: (currentTime: number) => void;
  onToggleFullscreen?: () => void;
  isCinemaMode?: boolean;
  musicMode?: boolean;
  volume?: number;
  isMuted?: boolean;
}

export function YouTubeRoomPlayer({
  videoId,
  title,
  isHost,
  isPlaying,
  syncPosition,
  serverPosition,
  syncVersion = 0,
  syncServerTime,
  lastSenderId,
  currentUserId,
  onHostPlay,
  onHostPause,
  onHostSeek,
  onEnded,
  onDurationChange,
  onTimeUpdate,
  onToggleFullscreen,
  isCinemaMode = false,
  musicMode = false,
  volume: externalVolume,
  isMuted: externalIsMuted,
}: YouTubeRoomPlayerProps) {
  const initialPosition =
    typeof syncPosition === "number"
      ? syncPosition
      : typeof serverPosition === "number"
        ? serverPosition
        : 0;
  const effectiveSyncPosition = initialPosition;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const playerReadyRef = useRef<boolean>(false);
  const currentVideoIdRef = useRef<string | null>(null);
  const isInternalActionRef = useRef<boolean>(false);
  const lastHostActionTimeRef = useRef<number>(0);

  const hasUnlockedAudioRef = useRef<boolean>(false);
  const pendingSyncRef = useRef<{ position: number; isPlaying: boolean; version: number } | null>(null);

  const [loading, setLoading] = useState(true);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(initialPosition);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hostWarning, setHostWarning] = useState<string | null>(null);
  const [isPlayerPaused, setIsPlayerPaused] = useState<boolean>(!isPlaying);
  const [audioMutedByAutoplay, setAudioMutedByAutoplay] = useState<boolean>(false);

  // Latency & Elapsed compensation for synchronized playback
  const calculateExpectedPosition = useCallback(
    (basePos: number, isCurrentlyPlaying: boolean, serverTimeStr?: string) => {
      if (!isCurrentlyPlaying || !serverTimeStr) return basePos;
      try {
        const elapsed = Math.max(0, (Date.now() - new Date(serverTimeStr).getTime()) / 1000);
        // Cap elapsed to avoid absurd offsets if system clocks diverge
        const cappedElapsed = Math.min(elapsed, 60);
        return basePos + cappedElapsed;
      } catch {
        return basePos;
      }
    },
    []
  );

  // Global user gesture listener: automatically un-mute once user interacts with page
  useEffect(() => {
    const unlockAudio = () => {
      if (!hasUnlockedAudioRef.current) {
        hasUnlockedAudioRef.current = true;
        if (playerRef.current && playerReadyRef.current) {
          try {
            playerRef.current.unMute();
            setIsMuted(false);
            setAudioMutedByAutoplay(false);
          } catch {
            // ignore
          }
        }
      }
    };

    window.addEventListener("click", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });
    return () => {
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
  }, []);

  // Stable mount container id
  const containerId = useRef(`yt-player-frame-${Math.random().toString(36).substring(2, 9)}`).current;

  // 1. Ensure YouTube IFrame API script is in document head
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName("script")[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
    }
  }, []);

  // 2. Initialize YouTube Player ONCE per videoId
  useEffect(() => {
    if (!videoId) return;
    let isCancelled = false;

    const initPlayer = () => {
      if (isCancelled || !window.YT || !window.YT.Player) return;

      // If player already exists and video has NOT changed, do nothing
      if (playerRef.current && currentVideoIdRef.current === videoId) {
        return;
      }

      // If player already exists and video changed, switch video smoothly
      if (playerRef.current && playerReadyRef.current && currentVideoIdRef.current !== videoId) {
        currentVideoIdRef.current = videoId;
        setLoading(true);
        setPlayerError(null);
        try {
          isInternalActionRef.current = true;
          if (!isHost && !hasUnlockedAudioRef.current) {
            playerRef.current.mute?.();
            setIsMuted(true);
            setAudioMutedByAutoplay(true);
          }
          if (isPlaying) {
            playerRef.current.loadVideoById(videoId, effectiveSyncPosition || 0);
          } else {
            playerRef.current.cueVideoById(videoId, effectiveSyncPosition || 0);
          }
        } catch {
          // ignore
        } finally {
          setTimeout(() => {
            isInternalActionRef.current = false;
          }, 500);
        }
        return;
      }

      currentVideoIdRef.current = videoId;
      setLoading(true);
      setPlayerError(null);

      try {
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        playerRef.current = new window.YT.Player(containerId, {
          videoId: videoId,
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            autoplay: isPlaying ? 1 : 0,
            mute: !isHost && !hasUnlockedAudioRef.current ? 1 : 0,
            controls: 0, // CRITICAL: Disable YouTube native controls completely
            disablekb: 1, // Disable YouTube native keyboard shortcuts
            fs: 0, // Disable native YouTube fullscreen
            iv_load_policy: 3, // Disable annotations
            modestbranding: 1, // Clean branding
            rel: 0, // No related videos from outside channel
            origin: origin,
            playsinline: 1,
            enablejsapi: 1,
            start: Math.floor(
              calculateExpectedPosition(effectiveSyncPosition, isPlaying, syncServerTime) || 0
            ),
          },
          events: {
            onReady: (event: any) => {
              if (isCancelled) return;
              playerReadyRef.current = true;
              setLoading(false);
              const dur = event.target.getDuration?.() || 0;
              setDuration(dur);
              if (onDurationChange && dur > 0) {
                onDurationChange(dur);
              }

              const initialTargetPos = pendingSyncRef.current
                ? pendingSyncRef.current.position
                : calculateExpectedPosition(effectiveSyncPosition, isPlaying, syncServerTime);
              const shouldPlay = pendingSyncRef.current ? pendingSyncRef.current.isPlaying : isPlaying;
              pendingSyncRef.current = null;

              if (initialTargetPos > 0) {
                event.target.seekTo(initialTargetPos, true);
                setCurrentTime(initialTargetPos);
              }

              if (shouldPlay) {
                if (isHost || hasUnlockedAudioRef.current) {
                  event.target.playVideo?.();
                } else {
                  // Participant without unlocked audio: Guarantee 100% instant playback without browser block by starting muted
                  event.target.mute?.();
                  setIsMuted(true);
                  setAudioMutedByAutoplay(true);
                  event.target.playVideo?.();
                }
              } else {
                event.target.pauseVideo?.();
              }
            },
            onStateChange: (event: any) => {
              if (isCancelled || !playerReadyRef.current) return;
              const state = event.data;

              // Any valid state transition (playing, paused, cued) means player has loaded
              if (state === 1 || state === 2 || state === 5) {
                setLoading(false);
              }

              // Playing (state === 1)
              if (state === 1) {
                const pos = event.target.getCurrentTime?.() || 0;
                setCurrentTime(pos);

                // If user just initiated action, don't auto-pause
                if (isInternalActionRef.current || Date.now() - lastHostActionTimeRef.current < 2000) {
                  setIsPlayerPaused(false);
                  return;
                }

                // If room is paused, enforce pause
                if (!isPlaying) {
                  setIsPlayerPaused(true);
                  try {
                    event.target.pauseVideo?.();
                  } catch {
                    // ignore
                  }
                  return;
                }

                setIsPlayerPaused(false);
                // UI buttons control playback exclusively — broadcast play if host and not internal
                if (isHost && !musicMode && !isInternalActionRef.current) {
                  const now = Date.now();
                  if (now - lastHostActionTimeRef.current > 600) {
                    onHostPlay(pos);
                  }
                }
              }
              // Paused (state === 2)
              else if (state === 2) {
                const pos = event.target.getCurrentTime?.() || 0;
                setCurrentTime(pos);
                setIsPlayerPaused(true);
                if (isHost && !musicMode && !isInternalActionRef.current) {
                  const now = Date.now();
                  if (now - lastHostActionTimeRef.current > 600) {
                    onHostPause(pos);
                  }
                }
              }
              // Unstarted (state === -1)
              else if (state === -1) {
                if (!isHost && isPlaying && !hasUnlockedAudioRef.current) {
                  try {
                    event.target.mute?.();
                    setIsMuted(true);
                    setAudioMutedByAutoplay(true);
                    event.target.playVideo?.();
                  } catch {
                    // ignore
                  }
                }
              }
              // Ended (state === 0)
              else if (state === 0) {
                if (onEnded) onEnded();
              }
            },
            onError: (event: any) => {
              if (isCancelled) return;
              setLoading(false);
              const errCode = event.data;
              let msg = "This YouTube video cannot be embedded.";
              if (errCode === 2) {
                msg = "Invalid YouTube video link or video ID.";
              } else if (errCode === 100) {
                msg = "This YouTube video was not found, has been removed, or is marked private.";
              } else if (errCode === 101 || errCode === 150) {
                msg = "The owner of this YouTube video does not allow it to be embedded outside of YouTube.";
              } else if (errCode === 5) {
                msg = "HTML5 player error while loading video.";
              }
              setPlayerError(msg);
            },
          },
        });
      } catch {
        setPlayerError("Failed to initialize YouTube player.");
        setLoading(false);
      }
    };

    let checkInterval: any = null;
    let pollCount = 0;

    const tryInit = () => {
      if (isCancelled) return true;
      if (typeof window !== "undefined" && window.YT && typeof window.YT.Player === "function") {
        if (checkInterval) {
          clearInterval(checkInterval);
          checkInterval = null;
        }
        initPlayer();
        return true;
      }
      return false;
    };

    if (!tryInit()) {
      const prevHandler = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevHandler) prevHandler();
        tryInit();
      };
      checkInterval = setInterval(() => {
        pollCount++;
        if (tryInit() || pollCount > 80) {
          if (checkInterval) {
            clearInterval(checkInterval);
            checkInterval = null;
          }
        }
      }, 100);
    }

    return () => {
      isCancelled = true;
      if (checkInterval) {
        clearInterval(checkInterval);
        checkInterval = null;
      }
    };
  }, [videoId, containerId]);

  // 3. Synchronize play / pause states
  useEffect(() => {
    if (!playerRef.current || !playerReadyRef.current) {
      if (syncVersion > 0) {
        pendingSyncRef.current = {
          position: calculateExpectedPosition(effectiveSyncPosition, isPlaying, syncServerTime),
          isPlaying,
          version: syncVersion,
        };
      }
      return;
    }

    // If host just initiated the play/pause action inside standard video iframe, skip duplicate triggers;
    // BUT in musicMode or custom controls, the user clicks the external UI button, so play/pause must always be enforced.
    const isRecentHostOrigin =
      !musicMode &&
      isHost &&
      (lastSenderId === currentUserId || Date.now() - lastHostActionTimeRef.current < 1000);
    if (isRecentHostOrigin) return;

    try {
      isInternalActionRef.current = true;
      const pState = playerRef.current.getPlayerState?.();
      if (isPlaying) {
        if (!isHost && !hasUnlockedAudioRef.current) {
          playerRef.current.mute?.();
          setIsMuted(true);
          setAudioMutedByAutoplay(true);
        } else {
          // If audio has been unlocked or this is host, ensure unmuted
          try {
            playerRef.current.unMute?.();
            setIsMuted(false);
            setAudioMutedByAutoplay(false);
          } catch {
            // ignore
          }
        }
        if (pState !== 1) {
          playerRef.current.playVideo?.();
        }
        setIsPlayerPaused(false);
      } else {
        if (pState !== 2) {
          playerRef.current.pauseVideo?.();
        }
        setIsPlayerPaused(true);
      }
    } catch {
      // ignore
    } finally {
      setTimeout(() => {
        isInternalActionRef.current = false;
      }, 400);
    }
  }, [isPlaying, isHost, musicMode, lastSenderId, currentUserId, syncVersion, effectiveSyncPosition, syncServerTime, calculateExpectedPosition]);

  // 4. Synchronize position updates (Seek / State Sync)
  // Authoritative server events: seek/play/state
  useEffect(() => {
    if (syncVersion === 0) return;
    const targetPos = calculateExpectedPosition(effectiveSyncPosition, isPlaying, syncServerTime);

    if (!playerRef.current || !playerReadyRef.current) {
      pendingSyncRef.current = { position: targetPos, isPlaying, version: syncVersion };
      return;
    }

    // In video mode, if this was host-initiated within the last second, local player already seeked;
    // in musicMode, external UI buttons trigger the action so we must allow position updates if drifted
    const isRecentHostOrigin =
      !musicMode &&
      isHost &&
      (lastSenderId === currentUserId || Date.now() - lastHostActionTimeRef.current < 1000);
    if (isRecentHostOrigin) return;

    try {
      const current = playerRef.current.getCurrentTime?.() || 0;
      // Drift tolerance: seek if difference is greater than 1.2s
      if (Math.abs(current - targetPos) > 1.2) {
        isInternalActionRef.current = true;
        playerRef.current.seekTo(targetPos, true);
        setCurrentTime(targetPos);
        if (!isPlaying) {
          try {
            playerRef.current.pauseVideo?.();
          } catch {
            // ignore
          }
        }
        setTimeout(() => {
          isInternalActionRef.current = false;
        }, 400);
      }

      if (isPlaying) {
        if (!isHost && !hasUnlockedAudioRef.current) {
          playerRef.current.mute?.();
          setIsMuted(true);
          setAudioMutedByAutoplay(true);
        }
        playerRef.current.playVideo?.();
        setIsPlayerPaused(false);
      } else {
        playerRef.current.pauseVideo?.();
        setIsPlayerPaused(true);
      }
    } catch {
      // ignore
    }
  }, [syncVersion, effectiveSyncPosition, isPlaying, syncServerTime, isHost, lastSenderId, currentUserId, calculateExpectedPosition]);

  // Periodic Drift Reconciliation (every 3.5s for participant while playing to maintain <0.5s sync)
  useEffect(() => {
    if (isHost || !isPlaying) return;

    const interval = setInterval(() => {
      if (playerRef.current && playerReadyRef.current) {
        try {
          const expected = calculateExpectedPosition(effectiveSyncPosition, true, syncServerTime);
          const actual = playerRef.current.getCurrentTime?.() || 0;
          const drift = Math.abs(actual - expected);
          if (drift > 1.5) {
            isInternalActionRef.current = true;
            playerRef.current.seekTo(expected, true);
            setCurrentTime(expected);
            setTimeout(() => {
              isInternalActionRef.current = false;
            }, 400);
          }
        } catch {
          // ignore
        }
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [isHost, isPlaying, effectiveSyncPosition, syncServerTime, calculateExpectedPosition]);

  // 5. Periodic Scrubber Position Updater (local UI tracker)
  useEffect(() => {
    const interval = setInterval(() => {
      if (playerRef.current && playerReadyRef.current) {
        try {
          const t = playerRef.current.getCurrentTime?.() || 0;
          setCurrentTime(t);
          if (onTimeUpdate) onTimeUpdate(t);
          const d = playerRef.current.getDuration?.() || 0;
          if (d > 0 && d !== duration) {
            setDuration(d);
            if (onDurationChange) onDurationChange(d);
          }
        } catch {
          // ignore
        }
      }
    }, 500);

    return () => clearInterval(interval);
  }, [duration, onDurationChange, onTimeUpdate]);

  // Synchronize external volume prop in musicMode
  useEffect(() => {
    if (typeof externalVolume === "number" && playerRef.current && playerReadyRef.current) {
      try {
        playerRef.current.setVolume(Math.round(externalVolume * 100));
      } catch {
        // ignore
      }
    }
  }, [externalVolume]);

  // Synchronize external isMuted prop in musicMode
  useEffect(() => {
    if (typeof externalIsMuted === "boolean" && playerRef.current && playerReadyRef.current) {
      try {
        if (externalIsMuted) {
          playerRef.current.mute();
        } else {
          playerRef.current.unMute();
        }
      } catch {
        // ignore
      }
    }
  }, [externalIsMuted]);

  // 6. Cleanup player on unmount
  useEffect(() => {
    return () => {
      if (playerRef.current && typeof playerRef.current.destroy === "function") {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
        playerReadyRef.current = false;
      }
    };
  }, []);

  // Participant Action Handler (Direct user gesture to un-mute and play in sync)
  const handleParticipantSyncPlay = useCallback(() => {
    if (playerRef.current && playerReadyRef.current) {
      try {
        isInternalActionRef.current = true;
        playerRef.current.unMute();
        setIsMuted(false);
        const targetPos = calculateExpectedPosition(effectiveSyncPosition, isPlaying, syncServerTime);
        if (targetPos > 0) {
          playerRef.current.seekTo(targetPos, true);
          setCurrentTime(targetPos);
        }
        if (isPlaying) {
          playerRef.current.playVideo();
          setIsPlayerPaused(false);
        } else {
          playerRef.current.pauseVideo();
          setIsPlayerPaused(true);
        }
        hasUnlockedAudioRef.current = true;
        setAudioMutedByAutoplay(false);
      } catch (err) {
        console.error("YouTube participant play error:", err);
      } finally {
        setTimeout(() => {
          isInternalActionRef.current = false;
        }, 500);
      }
    }
  }, [calculateExpectedPosition, effectiveSyncPosition, isPlaying, syncServerTime]);

  // Action Handlers (Optimistic Local Execution + Immediate Callback)
  const handleHostPlayClick = useCallback(() => {
    if (!isHost) {
      handleParticipantSyncPlay();
      return;
    }
    if (playerRef.current && playerReadyRef.current) {
      try {
        lastHostActionTimeRef.current = Date.now();
        isInternalActionRef.current = true;
        const pos = playerRef.current.getCurrentTime?.() || currentTime;
        playerRef.current.playVideo();
        setIsPlayerPaused(false);
        onHostPlay(pos);
      } catch {
        // ignore
      } finally {
        setTimeout(() => {
          isInternalActionRef.current = false;
        }, 600);
      }
    }
  }, [isHost, handleParticipantSyncPlay, currentTime, onHostPlay]);

  const handleHostPauseClick = useCallback(() => {
    if (!isHost) {
      setHostWarning("Only the host can pause shared playback.");
      setTimeout(() => setHostWarning(null), 3000);
      return;
    }
    if (playerRef.current && playerReadyRef.current) {
      try {
        lastHostActionTimeRef.current = Date.now();
        isInternalActionRef.current = true;
        const pos = playerRef.current.getCurrentTime?.() || currentTime;
        playerRef.current.pauseVideo();
        setIsPlayerPaused(true);
        onHostPause(pos);
      } catch {
        // ignore
      } finally {
        setTimeout(() => {
          isInternalActionRef.current = false;
        }, 600);
      }
    }
  }, [isHost, currentTime, onHostPause]);

  const handleHostSeekScrub = useCallback(
    (newTime: number) => {
      if (!isHost) {
        setHostWarning("Only the host can seek shared playback.");
        setTimeout(() => setHostWarning(null), 3000);
        return;
      }
      const maxDuration = duration > 0 ? duration : 3600;
      const bounded = Math.max(0, Math.min(newTime, maxDuration));
      setCurrentTime(bounded);

      if (playerRef.current && playerReadyRef.current) {
        try {
          lastHostActionTimeRef.current = Date.now();
          isInternalActionRef.current = true;
          playerRef.current.seekTo(bounded, true);
          onHostSeek(bounded);
        } catch {
          // ignore
        } finally {
          setTimeout(() => {
            isInternalActionRef.current = false;
          }, 600);
        }
      }
    },
    [isHost, duration, onHostSeek]
  );

  const handleHostSkip = useCallback(
    (delta: number) => {
      if (!isHost) {
        setHostWarning("Only the host can skip video.");
        setTimeout(() => setHostWarning(null), 3000);
        return;
      }
      const current = playerRef.current ? playerRef.current.getCurrentTime() : currentTime;
      handleHostSeekScrub(current + delta);
    },
    [isHost, currentTime, handleHostSeekScrub]
  );

  const toggleMute = () => {
    if (!playerRef.current || !playerReadyRef.current) return;
    try {
      if (isMuted) {
        playerRef.current.unMute();
        setIsMuted(false);
      } else {
        playerRef.current.mute();
        setIsMuted(true);
      }
    } catch {
      // ignore
    }
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    setIsMuted(newVol === 0);
    if (playerRef.current && playerReadyRef.current) {
      try {
        playerRef.current.setVolume(newVol * 100);
      } catch {
        // ignore
      }
    }
  };

  const toggleFullscreen = () => {
    if (onToggleFullscreen) {
      onToggleFullscreen();
      return;
    }
    const targetContainer = document.getElementById("movie-flow-room-container") || containerRef.current;
    if (!targetContainer) return;
    if (!document.fullscreenElement) {
      targetContainer.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => { });
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => { });
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return "0:00";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  if (musicMode) {
    return (
      <div
        ref={containerRef}
        className="fixed -top-[9999px] -left-[9999px] w-1 h-1 pointer-events-none opacity-0 overflow-hidden"
        aria-hidden="true"
      >
        <div id={containerId} className="w-1 h-1" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative select-none w-full h-full bg-black overflow-hidden group flex items-center justify-center ${
        isCinemaMode ? "fixed inset-0 z-50" : "rounded-3xl"
      }`}
    >
      {/* YouTube IFrame Mount Target (Pure video frame with native controls disabled) */}
      <div className="absolute inset-0 w-full h-full pointer-events-none">
        <div id={containerId} className="w-full h-full pointer-events-none" />
      </div>

      {/* Loading Overlay */}
      {loading && !playerError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/85 text-center text-xs text-white/90 space-y-3 backdrop-blur-sm">
          <Loader2 className="w-9 h-9 text-white animate-spin" />
          <span className="font-semibold tracking-tight">Loading synchronized YouTube stream…</span>
        </div>
      )}

      {/* Error Overlay (Embedding restricted, private, or not found) */}
      {playerError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0F1424] text-center p-6 space-y-3.5">
          <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-red-500" />
          </div>
          <div className="space-y-1 max-w-md">
            <h4 className="text-sm font-bold text-white tracking-tight">YouTube Playback Error</h4>
            <p className="text-xs text-white/70 leading-relaxed">{playerError}</p>
          </div>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white text-black hover:bg-white/90 text-xs font-bold transition shadow-lg cursor-pointer"
          >
            <span>Watch on YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Transparent Click Interceptor: clicking anywhere on the video plays or pauses */}
      {!loading && !playerError && (
        <div
          onClick={() => {
            if (audioMutedByAutoplay) {
              hasUnlockedAudioRef.current = true;
              setAudioMutedByAutoplay(false);
              setIsMuted(false);
              if (playerRef.current && playerReadyRef.current) {
                playerRef.current.unMute?.();
              }
            }
            if (isHost) {
              if (isPlaying && !isPlayerPaused) {
                handleHostPauseClick();
              } else {
                handleHostPlayClick();
              }
            } else {
              handleParticipantSyncPlay();
            }
          }}
          className="absolute inset-0 z-10 cursor-pointer"
        />
      )}

      {/* Center Play Button Overlay when paused */}
      {!loading && !playerError && (!isPlaying || isPlayerPaused) && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isHost) {
                handleHostPlayClick();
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

      {/* Top Banner */}
      <div className="absolute inset-x-0 top-0 z-20 p-4 bg-gradient-to-b from-black/85 via-black/45 to-transparent flex items-center justify-between text-white transition-opacity duration-200 opacity-90 group-hover:opacity-100">
        <div className="flex items-center gap-2.5 min-w-0 pr-4">
          <span className="px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold tracking-tight shrink-0 flex items-center gap-1.5 shadow-sm">
            <svg className="w-3 h-3 fill-white" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <span>Live Sync</span>
          </span>
          <span className="text-xs sm:text-sm font-semibold truncate drop-shadow text-white">
            {title || "YouTube Video"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono font-bold text-white/80 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 shadow-sm">
            MovieFlow Cinema
          </span>
        </div>
      </div>

      {/* Participant Audio Muted Notice */}
      {isPlaying && audioMutedByAutoplay && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-black/85 backdrop-blur-md text-white text-xs font-medium shadow-2xl flex items-center gap-3 border border-white/20 animate-in fade-in">
          <div className="flex items-center gap-1.5 text-white/90">
            <VolumeX className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Audio muted by browser policy</span>
          </div>
          <button
            type="button"
            onClick={() => {
              hasUnlockedAudioRef.current = true;
              setAudioMutedByAutoplay(false);
              setIsMuted(false);
              if (playerRef.current && playerReadyRef.current) {
                playerRef.current.unMute?.();
              }
            }}
            className="px-3 py-1 rounded-full bg-white text-black hover:bg-white/90 text-[11px] font-bold transition shadow-sm cursor-pointer"
          >
            Unmute
          </button>
        </div>
      )}

      {/* Host Warning Toast */}
      {hostWarning && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-amber-500/95 text-black text-xs font-bold shadow-lg flex items-center gap-1.5 animate-in fade-in">
          <Lock className="w-3.5 h-3.5" />
          <span>{hostWarning}</span>
        </div>
      )}

      {/* MovieFlow White Synchronized Controls Overlay: Pinned absolute to bottom */}
      <div className="absolute inset-x-0 bottom-0 z-30 p-4 sm:p-5 bg-gradient-to-t from-black/95 via-black/75 to-transparent flex flex-col gap-2.5 transition-opacity duration-200">
        {/* Scrubber Progress Bar - 100% White Glowing Line ("keep it white one") */}
        <div className="flex items-center gap-3 w-full">
          <span className="text-[11px] font-mono text-white/90 font-semibold shrink-0 select-none">
            {formatTime(currentTime)}
          </span>
          <div className="relative flex-1 h-5 flex items-center group/scrubber cursor-pointer">
            {/* Background Track */}
            <div className="w-full h-1.5 rounded-full bg-white/25 overflow-hidden">
              {/* White Played Bar with Glow */}
              <div
                className="h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] transition-[width] duration-75 ease-linear rounded-full"
                style={{
                  width: `${Math.min(100, Math.max(0, duration > 0 ? (currentTime / duration) * 100 : 0))}%`,
                }}
              />
            </div>

            {/* Glowing White Thumb Indicator */}
            <div
              className="absolute w-3.5 h-3.5 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.95)] pointer-events-none transition-transform duration-75 group-hover/scrubber:scale-125"
              style={{
                left: `calc(${Math.min(100, Math.max(0, duration > 0 ? (currentTime / duration) * 100 : 0))}% - 7px)`,
              }}
            />

            {/* Native transparent input overlay for smooth scrub drag */}
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.25}
              value={currentTime}
              onChange={(e) => handleHostSeekScrub(parseFloat(e.target.value))}
              className="w-full h-full opacity-0 cursor-pointer absolute inset-0 z-20"
            />
          </div>
          <span className="text-[11px] font-mono text-white/90 font-semibold shrink-0 select-none">
            {formatTime(duration)}
          </span>
        </div>

        {/* Control Buttons Row */}
        <div className="flex items-center justify-between pt-1">
          {/* Play/Pause/Skip Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleHostSkip(-10)}
              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition cursor-pointer"
              title="Rewind 10s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={isPlaying && !isPlayerPaused ? handleHostPauseClick : handleHostPlayClick}
              className="w-9 h-9 rounded-full bg-white hover:bg-white/90 text-black flex items-center justify-center shadow-lg shadow-white/20 transition-all active:scale-95 cursor-pointer"
              title={isPlaying && !isPlayerPaused ? "Pause" : "Play"}
            >
              {isPlaying && !isPlayerPaused ? (
                <Pause className="w-4 h-4 fill-black text-black" />
              ) : (
                <Play className="w-4 h-4 fill-black text-black ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleHostSkip(10)}
              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition cursor-pointer"
              title="Fast Forward 10s"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <div className="ml-2 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-[11px] font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Collaborative Sync Active</span>
            </div>
          </div>

          {/* Volume & Fullscreen Controls */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-white">
              <button
                type="button"
                onClick={toggleMute}
                className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer text-white/90 hover:text-white"
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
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
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition cursor-pointer"
              title={isFullscreen || isCinemaMode ? "Exit Cinema / Fullscreen" : "Cinema Mode & Fullscreen"}
            >
              {isFullscreen || isCinemaMode ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
