"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Star, Play, Film } from "lucide-react";
import type { TMDBMovie, TMDBTVShow } from "@/types/entertainment";

interface MediaCardProps {
  item: TMDBMovie | TMDBTVShow;
  mediaType: "movie" | "tv";
  onClick?: () => void;
}

function getTitle(item: TMDBMovie | TMDBTVShow): string {
  return "title" in item ? item.title : item.name;
}

function getReleaseYear(item: TMDBMovie | TMDBTVShow): string | null {
  const raw = "release_date" in item ? item.release_date : item.first_air_date;
  if (!raw) return null;
  return raw.slice(0, 4);
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  mediaType,
  onClick,
}) => {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);

  const title = getTitle(item);
  const year = getReleaseYear(item);
  const posterUrl = item.poster_url;
  const detailPath = mediaType === "movie" ? `/movies/${item.id}` : `/shows/${item.id}`;

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      router.push(detailPath);
    }
  };

  const showPlaceholder = !posterUrl || imageError;

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && handleClick()}
      aria-label={`${title}${year ? `, ${year}` : ""}`}
      className="group relative flex flex-col cursor-pointer transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-accent-blue focus-visible:ring-offset-2 focus-visible:ring-offset-[#090a0f] rounded-2xl hover:-translate-y-1"
    >
      {/* Poster Artwork Container */}
      <div className="relative w-full aspect-[2/3] overflow-hidden rounded-2xl bg-white border border-[#E8EBF2] shadow-sm group-hover:shadow-xl group-hover:shadow-black/10 group-hover:border-[#2964EE]/40 transition-all duration-300">
        {showPlaceholder ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-3 bg-gradient-to-br from-[#F4F6FC] to-[#E8EBF2] text-center">
            <Film className="w-8 h-8 text-[#8B91A3] mb-2" />
            <span className="text-body-sm font-semibold text-[#8B91A3] select-none line-clamp-2">
              {title}
            </span>
          </div>
        ) : (
          <Image
            src={posterUrl!}
            alt={title}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 200px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            onError={() => setImageError(true)}
          />
        )}

        {/* Hover overlay with overview and quick play action */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-3.5">
          <div className="flex justify-end">
            <div className="w-9 h-9 rounded-full bg-[#2964EE] text-white flex items-center justify-center shadow-lg group-hover:scale-100 transition-transform">
              <Play className="w-4 h-4 ml-0.5 fill-current" />
            </div>
          </div>

          {item.overview && (
            <p className="text-[12px] text-white/95 line-clamp-3 leading-snug drop-shadow">
              {item.overview}
            </p>
          )}
        </div>

        {/* Rating badge */}
        {item.vote_average > 0 && (
          <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/10 shadow-sm">
            <Star className="w-3 h-3 text-accent-gold fill-accent-gold" />
            <span className="text-[11px] font-bold text-white">
              {item.vote_average.toFixed(1)}
            </span>
          </div>
        )}
      </div>

      {/* Title & year */}
      <div className="pt-2.5 space-y-0.5 text-left">
        <h4 className="text-body-md font-semibold text-[#171923] truncate group-hover:text-[#2964EE] transition-colors">
          {title}
        </h4>
        <div className="flex items-center gap-2 text-body-sm text-[#8B91A3]">
          {year && <span>{year}</span>}
          <span>•</span>
          <span className="capitalize">{mediaType === "movie" ? "Movie" : "Series"}</span>
        </div>
      </div>
    </div>
  );
};
