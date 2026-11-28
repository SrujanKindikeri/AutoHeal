"use client";

import React from "react";
import type { Genre } from "@/types/entertainment";

interface GenreChipsProps {
  genres: Genre[];
  selected: number | null;
  onSelect: (id: number | null) => void;
}

export const GenreChips: React.FC<GenreChipsProps> = ({
  genres,
  selected,
  onSelect,
}) => {
  return (
    <div
      role="listbox"
      aria-label="Filter by genre"
      className="flex flex-wrap gap-2"
    >
      {/* All chip */}
      <button
        role="option"
        aria-selected={selected === null}
        onClick={() => onSelect(null)}
        className={`px-4 py-2 rounded-2xl text-body-sm font-semibold transition-all duration-200 select-none active:scale-95 ${
          selected === null
            ? "bg-white text-black shadow-lg shadow-white/10"
            : "bg-white/[0.06] text-content-secondary border border-white/[0.08] hover:bg-white/[0.12] hover:text-white"
        }`}
      >
        All Genres
      </button>

      {genres.map((genre) => {
        const isActive = selected === genre.id;
        return (
          <button
            key={genre.id}
            role="option"
            aria-selected={isActive}
            onClick={() => onSelect(isActive ? null : genre.id)}
            className={`px-4 py-2 rounded-2xl text-body-sm font-semibold transition-all duration-200 select-none active:scale-95 ${
              isActive
                ? "bg-accent-blue text-white shadow-lg shadow-blue-500/25"
                : "bg-white/[0.06] text-content-secondary border border-white/[0.08] hover:bg-white/[0.12] hover:text-white"
            }`}
          >
            {genre.name}
          </button>
        );
      })}
    </div>
  );
};
