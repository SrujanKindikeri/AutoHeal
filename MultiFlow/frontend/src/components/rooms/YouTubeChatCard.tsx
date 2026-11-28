"use client";

import React, { useEffect, useState } from "react";
import { Play, Plus, Check, ExternalLink, AlertCircle, Music } from "lucide-react";
import { fetchYouTubeMetadata, type YouTubeMetadata } from "@/lib/youtube";

export interface YouTubeQueueItemPayload {
  id: string;
  title: string;
  artist: string;
  artwork_url: string;
  audio_url: string;
  provider: string;
}

interface YouTubeChatCardProps {
  videoId: string;
  originalUrl: string;
  isHost: boolean;
  mode?: "video" | "music";
  onPlayInRoom: (videoId: string, title?: string, artworkUrl?: string, artistName?: string) => void;
  onAddToQueue?: (item: YouTubeQueueItemPayload) => void;
}

export function YouTubeChatCard({
  videoId,
  originalUrl,
  isHost,
  mode = "video",
  onPlayInRoom,
  onAddToQueue,
}: YouTubeChatCardProps) {
  const [meta, setMeta] = useState<YouTubeMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [queued, setQueued] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchYouTubeMetadata(videoId)
      .then((data) => {
        if (!cancelled) {
          setMeta(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMeta({
            video_id: videoId,
            title: mode === "music" ? "YouTube Music Track" : "YouTube Video",
            author_name: "YouTube",
            thumbnail_url: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
            hq_thumbnail_url: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
            watch_url: `https://www.youtube.com/watch?v=${videoId}`,
            embed_url: `https://www.youtube-nocookie.com/embed/${videoId}`,
            valid: true,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [videoId, mode]);

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isHost) {
      setNotice("Only the host can start shared playback in the room.");
      setTimeout(() => setNotice(null), 3000);
      return;
    }
    if (meta && meta.is_embeddable === false) {
      setNotice("The owner of this video has disabled embedding.");
      setTimeout(() => setNotice(null), 3000);
      return;
    }
    const title = meta?.title || (mode === "music" ? "YouTube Music Track" : "YouTube Video");
    const thumb =
      meta?.hq_thumbnail_url ||
      meta?.thumbnail_url ||
      `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    const artist = meta?.author_name || "YouTube";
    onPlayInRoom(videoId, title, thumb, artist);
  };

  const handleQueueClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onAddToQueue) return;
    const title = meta?.title || (mode === "music" ? "YouTube Music Track" : "YouTube Video");
    const thumb =
      meta?.hq_thumbnail_url ||
      meta?.thumbnail_url ||
      `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    const artist = meta?.author_name || "YouTube";

    onAddToQueue({
      id: videoId,
      title,
      artist,
      artwork_url: thumb,
      audio_url: `https://www.youtube.com/watch?v=${videoId}`,
      provider: "youtube",
    });

    setQueued(true);
    setNotice("Added to room queue!");
    setTimeout(() => {
      setQueued(false);
      setNotice(null);
    }, 2500);
  };

  const title = meta?.title || (mode === "music" ? "YouTube Music Track" : "YouTube Video");
  const thumbnail =
    meta?.thumbnail_url || `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
  const isMusicMode = mode === "music";
  const isInvalid = Boolean(meta && meta.valid === false);

  return (
    <div className="mt-2 w-full max-w-sm rounded-2xl bg-[#FFFFFF] border border-[#E8EBF2] p-2.5 shadow-2xs hover:shadow-xs transition space-y-2 select-none text-left">
      {/* Top Media Thumbnail & Info Row */}
      <div className="flex items-start gap-2.5">
        {/* Thumbnail with YouTube Red/Music Badge */}
        <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-black/10 shrink-0 border border-[#E2E6F0] shadow-2xs group">
          <img
            src={thumbnail}
            alt={title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
          {/* Badge */}
          <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-[#FF0000] text-white flex items-center gap-1 shadow-sm">
            {isMusicMode ? (
              <Music className="w-2.5 h-2.5 text-white shrink-0" />
            ) : (
              <svg className="w-2.5 h-2.5 fill-white shrink-0" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            )}
            <span className="text-[9px] font-bold tracking-tight">
              {isMusicMode ? "Music" : "YouTube"}
            </span>
          </div>
        </div>

        {/* Video / Track Info */}
        <div className="flex-1 min-w-0 space-y-1">
          <h4
            className="text-xs font-bold text-[#171923] line-clamp-2 leading-tight"
            title={title}
          >
            {loading ? "Loading track info…" : title}
          </h4>
          <div className="flex items-center gap-1.5 text-[10px] text-[#6E6E73]">
            <span className="truncate font-medium">{meta?.author_name || "YouTube"}</span>
            <span>•</span>
            <span className="font-mono">{isMusicMode ? "YouTube Music" : "YouTube"}</span>
          </div>
        </div>
      </div>

      {/* Notice / Feedback Toast */}
      {notice && (
        <div
          className={`px-2.5 py-1 rounded-xl text-[10px] font-medium flex items-center gap-1.5 animate-in fade-in ${
            queued
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-amber-50 border border-amber-200 text-amber-800"
          }`}
        >
          {queued ? (
            <Check className="w-3 h-3 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
          )}
          <span>{notice}</span>
        </div>
      )}

      {/* Invalid / Removed Warning */}
      {isInvalid && (
        <div className="px-2.5 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[10px] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
          <span>{meta?.error || "This YouTube video is unavailable or deleted."}</span>
        </div>
      )}

      {/* Embed Restriction Warning */}
      {meta && meta.is_embeddable === false && (
        <div className="px-2.5 py-1.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-[10px] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Embedding disabled by creator. Open on YouTube.</span>
        </div>
      )}

      {/* Actions Row */}
      <div className="flex items-center justify-between pt-1 border-t border-[#EDF0F7]">
        {/* Buttons */}
        <div className="flex items-center gap-1.5">
          {/* Host Play in Room Button */}
          {isHost ? (
            <>
              <button
                type="button"
                onClick={handlePlayClick}
                disabled={isInvalid || meta?.is_embeddable === false}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-40 text-white cursor-pointer active:scale-95 transition shadow-xs select-none"
                title="Play this song in room now for everyone"
              >
                <Play className="w-3 h-3 fill-white text-white" />
                <span>Play in Room</span>
              </button>

              {/* Host can also queue */}
              {isMusicMode && onAddToQueue && (
                <button
                  type="button"
                  onClick={handleQueueClick}
                  disabled={isInvalid}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F8F9FD] hover:bg-[#EDF0F7] text-[#171923] border border-[#E8EBF2] cursor-pointer transition select-none"
                  title="Add to shared queue without interrupting"
                >
                  <Plus className="w-3 h-3 text-[#6E6E73]" />
                  <span>Queue</span>
                </button>
              )}
            </>
          ) : (
            /* Participant: Add to Queue Action */
            isMusicMode && onAddToQueue ? (
              <button
                type="button"
                onClick={handleQueueClick}
                disabled={isInvalid}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition shadow-xs select-none ${
                  queued
                    ? "bg-emerald-500 text-white cursor-default"
                    : "bg-[#8B5CF6] hover:bg-[#7C3AED] text-white cursor-pointer active:scale-95"
                }`}
                title="Add this song to the shared queue for the host to play"
              >
                {queued ? (
                  <>
                    <Check className="w-3 h-3 text-white" />
                    <span>Added to Queue!</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3 h-3 text-white" />
                    <span>Add to Queue</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePlayClick}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white hover:bg-[#F2F4FC] text-[#171923] border border-[#E8EBF2] cursor-pointer transition select-none"
                title="Only host can start shared playback"
              >
                <Play className="w-3 h-3 fill-[#8B5CF6] text-[#8B5CF6]" />
                <span>Shared Play (Host Only)</span>
              </button>
            )
          )}
        </div>

        <div className="flex items-center gap-1 text-[10px] text-[#8B91A3]">
          <span>MovieFlow</span>
        </div>
      </div>
    </div>
  );
}
