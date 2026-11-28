"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, Calendar, Play, Info, Video, Film, Tv } from "lucide-react";
import type { TMDBMovie, TMDBTVShow } from "@/types/entertainment";
import { Button } from "@/components/ui/Button";

interface MediaHeroProps {
  item: TMDBMovie | TMDBTVShow;
  mediaType: "movie" | "tv";
  onWatchTogether?: () => void;
}

function getTitle(item: TMDBMovie | TMDBTVShow): string {
  return "title" in item ? item.title : item.name;
}

function getReleaseYear(item: TMDBMovie | TMDBTVShow): string | null {
  const raw = "release_date" in item ? item.release_date : item.first_air_date;
  if (!raw) return null;
  return raw.slice(0, 4);
}

export const MediaHero: React.FC<MediaHeroProps> = ({
  item,
  mediaType,
  onWatchTogether,
}) => {
  const [imageError, setImageError] = useState(false);

  const title = getTitle(item);
  const year = getReleaseYear(item);
  const backdropUrl = item.backdrop_url || item.poster_url;
  const detailPath = mediaType === "movie" ? `/movies/${item.id}` : `/shows/${item.id}`;
  const watchPath = mediaType === "movie" ? `/movies/${item.id}/watch` : detailPath;
  const showBackdrop = !!backdropUrl && !imageError;

  return (
    <section
      aria-label={`Featured: ${title}`}
      className="relative w-full overflow-hidden rounded-3xl border border-white/[0.08] shadow-2xl shadow-black/80 group"
      style={{ minHeight: "480px" }}
    >
      {/* Background Poster / Backdrop */}
      {showBackdrop ? (
        <Image
          src={backdropUrl!}
          alt={`${title} backdrop`}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center transition-transform duration-1000 ease-out group-hover:scale-[1.02]"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#1c1e2b] via-[#12131b] to-[#090a0f]" />
      )}

      {/* Cinematic Multi-layered Dark Vignette Gradients */}
      {/* Left-to-right fade for text contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/70 to-transparent sm:w-3/4" />
      {/* Bottom fade for clean shelf transition */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#090a0f] via-black/40 to-transparent" />
      {/* Subtle top vignette */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-transparent h-24" />

      {/* Content Container */}
      <div
        className="relative z-10 flex flex-col justify-end h-full p-6 sm:p-10 lg:p-14"
        style={{ minHeight: "480px" }}
      >
        <div className="max-w-2xl space-y-4">
          {/* Metadata Badges */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-caption font-semibold text-white uppercase tracking-wider">
              {mediaType === "movie" ? (
                <>
                  <Film className="w-3.5 h-3.5 text-accent-blue" />
                  <span>Featured Movie</span>
                </>
              ) : (
                <>
                  <Tv className="w-3.5 h-3.5 text-accent-purple" />
                  <span>Featured Series</span>
                </>
              )}
            </span>

            {item.vote_average > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-caption font-bold text-white">
                <Star className="w-3.5 h-3.5 text-accent-gold fill-accent-gold" />
                {item.vote_average.toFixed(1)}
              </span>
            )}

            {year && (
              <span className="inline-flex items-center gap-1 text-caption font-medium text-white/70 px-2 py-1 rounded-full bg-black/40 backdrop-blur-sm border border-white/5">
                <Calendar className="w-3.5 h-3.5" />
                {year}
              </span>
            )}
          </div>

          {/* Cinematic Title */}
          <h1 className="text-display-lg sm:text-display-xl font-extrabold text-white leading-tight tracking-tight drop-shadow-md">
            {title}
          </h1>

          {/* Professional Overview */}
          {item.overview && (
            <p className="text-body-md sm:text-body-lg text-white/80 line-clamp-3 leading-relaxed max-w-xl drop-shadow">
              {item.overview}
            </p>
          )}

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href={watchPath}>
              <Button
                variant="primary"
                size="lg"
                leftIcon={<Play className="w-4 h-4 fill-white text-white" />}
              >
                Watch Now
              </Button>
            </Link>

            <Link href={detailPath}>
              <Button
                variant="secondary"
                size="lg"
                leftIcon={<Info className="w-4 h-4" />}
              >
                More Info
              </Button>
            </Link>

            {onWatchTogether && (
              <Button
                variant="glass"
                size="lg"
                onClick={onWatchTogether}
                leftIcon={<Video className="w-4 h-4 text-accent-purple" />}
              >
                Watch Together
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
