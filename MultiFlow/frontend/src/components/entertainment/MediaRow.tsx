"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { TMDBMovie, TMDBTVShow } from "@/types/entertainment";
import { MediaCard } from "./MediaCard";
import { SkeletonCard } from "./SkeletonCard";

interface MediaRowProps {
  title: string;
  items: Array<TMDBMovie | TMDBTVShow>;
  mediaType: "movie" | "tv";
  loading?: boolean;
  viewAllHref?: string;
  subtitle?: string;
}

const SCROLL_AMOUNT = 360;
const SKELETON_COUNT = 6;

export const MediaRow: React.FC<MediaRowProps> = ({
  title,
  items,
  mediaType,
  loading = false,
  viewAllHref,
  subtitle,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -SCROLL_AMOUNT : SCROLL_AMOUNT,
      behavior: "smooth",
    });
  };

  return (
    <section className="space-y-3.5">
      {/* Row header */}
      <div className="flex items-end justify-between px-1">
        <div className="space-y-0.5">
          <h2 className="text-heading-md font-bold text-[#171923] tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-body-sm text-[#8B91A3]">
              {subtitle}
            </p>
          )}
        </div>
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="text-body-sm font-semibold text-[#2964EE] hover:text-[#1D4ED8] transition-colors flex items-center gap-1 group py-1"
          >
            <span>See all</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>

      {/* Scroll container wrapper */}
      <div className="relative group/row overflow-x-hidden">
        {/* Left arrow */}
        <button
          onClick={() => scroll("left")}
          aria-label="Scroll left"
          className="absolute left-1 top-1/2 -translate-y-1/2 z-20 w-10 h-10 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/95 hover:bg-white border border-[#E8EBF2] text-[#171923] backdrop-blur-md shadow-lg opacity-0 group-hover/row:opacity-100 transition-all duration-200 disabled:opacity-0 active:scale-95"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Scrollable track */}
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth px-1"
        >
          {loading
            ? Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                <div key={i} className="shrink-0 w-36 sm:w-44 md:w-48">
                  <SkeletonCard />
                </div>
              ))
            : items.length === 0
            ? (
                <p className="text-body-sm text-[#8B91A3] py-8 px-2">
                  No content available in this category.
                </p>
              )
            : items.map((item) => (
                <div key={item.id} className="shrink-0 w-36 sm:w-44 md:w-48">
                  <MediaCard item={item} mediaType={mediaType} />
                </div>
              ))}
        </div>

        {/* Right arrow */}
        <button
          onClick={() => scroll("right")}
          aria-label="Scroll right"
          className="absolute right-1 top-1/2 -translate-y-1/2 z-20 w-10 h-10 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/95 hover:bg-white border border-[#E8EBF2] text-[#171923] backdrop-blur-md shadow-lg opacity-0 group-hover/row:opacity-100 transition-all duration-200 active:scale-95"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
};
