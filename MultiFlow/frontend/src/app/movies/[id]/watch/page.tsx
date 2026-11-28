"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Play, AlertCircle, Loader2, Film, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getMovieDetail } from "@/lib/entertainmentApi";
import { getUploadedMovie } from "@/lib/libraryApi";
import { API_BASE_URL } from "@/lib/authApi";

interface MovieMeta {
  id: string | number;
  title: string;
  runtime?: number | null;
  overview?: string;
  description?: string;
  backdrop_url?: string | null;
  poster_url?: string | null;
  release_year?: number | null;
  isUploaded?: boolean;
}

function buildAuthenticatedStreamUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  let cleanUrl = rawUrl;
  if (cleanUrl.startsWith("/")) {
    cleanUrl = `${API_BASE_URL}${cleanUrl}`;
  }
  if (cleanUrl.includes("/stream") && !cleanUrl.includes("/stream/")) {
    cleanUrl = cleanUrl.replace("/stream", "/stream/");
  }
  const token = typeof window !== "undefined" ? localStorage.getItem("mf_access_token") : null;
  if (!token) return cleanUrl;
  return cleanUrl.includes("?")
    ? `${cleanUrl}&token=${encodeURIComponent(token)}`
    : `${cleanUrl}?token=${encodeURIComponent(token)}`;
}

export default function MoviePlayerPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const rawId = params?.id || "";

  const isNumericTmdb = /^\d+$/.test(rawId);
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId);

  const [movie, setMovie] = useState<MovieMeta | null>(null);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [buffering, setBuffering] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  const loadMedia = () => {
    if (!rawId) return;
    setLoading(true);
    setError(null);
    setPlayerError(null);

    if (isUuid || !isNumericTmdb) {
      // User-uploaded movie
      getUploadedMovie(rawId)
        .then((data) => {
          setMovie({
            id: data.id,
            title: data.title,
            description: data.description,
            release_year: data.release_year,
            poster_url: data.poster_url,
            isUploaded: true,
          });
          document.title = `Watch ${data.title} | MovieFlow`;
          const rawStream = `${API_BASE_URL}/api/v1/library/uploads/movies/${encodeURIComponent(rawId)}/stream/`;
          setStreamUrl(buildAuthenticatedStreamUrl(rawStream));
        })
        .catch((err: Error) => {
          setError(err.message ?? "Failed to load movie details.");
        })
        .finally(() => setLoading(false));
    } else {
      // TMDB movie
      const tmdbId = Number(rawId);
      getMovieDetail(tmdbId)
        .then((data: any) => {
          setMovie({
            id: data.id,
            title: data.title,
            runtime: data.runtime,
            overview: data.overview,
            backdrop_url: data.backdrop_url,
            isUploaded: false,
          });
          document.title = `Watch ${data.title} | MovieFlow`;
        })
        .catch((err: Error) => setError(err.message ?? "Failed to load movie"))
        .finally(() => setLoading(false));
    }
  };

  useEffect(() => {
    loadMedia();
  }, [rawId]);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        {/* Back navigation */}
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-body-sm font-medium text-content-secondary hover:text-content-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <PageHeader
          title={loading ? "Loading…" : (movie?.title ?? "Movie Player")}
          icon={<Play className="w-5 h-5 text-accent-blue" />}
        />

        {error ? (
          <Card variant="default" padding="lg">
            <div className="flex flex-col sm:flex-row items-center gap-4 text-accent-coral justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-6 h-6 shrink-0" />
                <p className="text-body-md font-medium">{error}</p>
              </div>
              <Button variant="secondary" size="sm" onClick={loadMedia}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          </Card>
        ) : (
          <>
            {/* Player area */}
            <div
              className="relative w-full overflow-hidden rounded-3xl bg-black flex items-center justify-center shadow-2xl"
              style={{
                aspectRatio: "16/9",
                border: "1px solid var(--border-subtle)",
              }}
              role="region"
              aria-label="Video player"
            >
              {loading ? (
                <div className="flex flex-col items-center gap-3 text-white/70">
                  <Loader2 className="w-10 h-10 animate-spin text-[#2964EE]" />
                  <span className="text-sm font-medium">Loading video…</span>
                </div>
              ) : streamUrl ? (
                <>
                  <video
                    ref={videoRef}
                    src={streamUrl}
                    controls
                    autoPlay
                    playsInline
                    crossOrigin="anonymous"
                    onWaiting={() => setBuffering(true)}
                    onPlaying={() => setBuffering(false)}
                    onCanPlay={() => setBuffering(false)}
                    onError={(e) => {
                      const err = e.currentTarget.error;
                      let msg = "Unable to connect to the media server. Try again.";
                      if (err) {
                        switch (err.code) {
                          case 1:
                            msg = "Video fetching was aborted.";
                            break;
                          case 2:
                            msg = "Network error while streaming video. Please check your connection.";
                            break;
                          case 3:
                            msg = "This video format is not supported or the file is corrupted.";
                            break;
                          case 4:
                            msg = "Video not found or you don't have permission to stream this video.";
                            break;
                          default:
                            msg = "An unexpected video streaming error occurred.";
                        }
                      }
                      setPlayerError(msg);
                    }}
                    className="w-full h-full object-contain"
                  />

                  {/* Buffering Indicator */}
                  {buffering && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none">
                      <div className="flex flex-col items-center gap-2 text-white text-xs font-semibold bg-black/70 px-4 py-3 rounded-2xl backdrop-blur-md">
                        <Loader2 className="w-6 h-6 animate-spin text-[#2964EE]" />
                        <span>Buffering…</span>
                      </div>
                    </div>
                  )}

                  {/* Player Error Alert */}
                  {playerError && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center text-white space-y-3">
                      <AlertCircle className="w-10 h-10 text-red-500" />
                      <span className="font-semibold text-base text-red-300">{playerError}</span>
                      <Button variant="primary" size="sm" onClick={loadMedia}>
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Retry Video
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                /* Demo placeholder for non-uploaded TMDB preview */
                <div className="text-center space-y-4 px-6">
                  <div
                    className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
                    style={{
                      background: "var(--accent)",
                      boxShadow: "0 0 30px -5px rgba(37, 99, 235, 0.4)",
                    }}
                  >
                    <Film className="w-9 h-9 text-white ml-0.5" />
                  </div>
                  <div>
                    <p className="text-heading-sm font-semibold text-white">
                      Commercial TMDB Catalog Title
                    </p>
                    <p className="text-body-sm text-neutral-400 mt-1 max-w-md mx-auto">
                      Direct streaming is enabled for community uploads. To stream your own movies and videos with friends, visit Your Uploads.
                    </p>
                  </div>
                  <Link href="/movies/upload">
                    <Button variant="primary" size="sm" className="mt-2">
                      Upload Video to Stream
                    </Button>
                  </Link>
                </div>
              )}
            </div>

            {/* Movie info below player */}
            {movie && (
              <Card variant="default" padding="lg">
                <div className="space-y-3">
                  <h2 className="text-heading-sm font-bold text-content-primary">{movie.title}</h2>
                  {movie.runtime ? (
                    <p className="text-body-sm text-content-muted">
                      {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
                    </p>
                  ) : movie.release_year ? (
                    <p className="text-body-sm text-content-muted">
                      Released: {movie.release_year}
                    </p>
                  ) : null}
                  {(movie.overview || movie.description) && (
                    <p className="text-body-md text-content-secondary leading-relaxed line-clamp-3">
                      {movie.overview || movie.description}
                    </p>
                  )}
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
