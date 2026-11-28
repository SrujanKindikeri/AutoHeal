"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Film,
  Upload,
  Globe,
  Users,
  Lock,
  Play,
  Search,
  Sparkles,
  Clock,
  Calendar,
  Loader2,
  AlertCircle,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Avatar } from "@/components/ui";
import { getUploadedMovies, type UploadedMovie } from "@/lib/libraryApi";
import { createRoom } from "@/lib/roomApi";

export default function DiscoverMoviesPage() {
  const router = useRouter();
  const [movies, setMovies] = useState<UploadedMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string>("All");
  const [creatingRoomId, setCreatingRoomId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getUploadedMovies("all")
      .then((res) => {
        if (!cancelled) {
          setMovies(res.movies || []);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setError(err?.message || "Failed to load discovered videos.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const genres = useMemo(() => {
    const set = new Set<string>();
    movies.forEach((m) => {
      if (m.genre) set.add(m.genre);
    });
    return ["All", ...Array.from(set)];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    return movies.filter((m) => {
      const matchesSearch =
        searchQuery === "" ||
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.description && m.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.owner?.username && m.owner.username.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.owner?.full_name && m.owner.full_name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesGenre = selectedGenre === "All" || m.genre === selectedGenre;
      return matchesSearch && matchesGenre;
    });
  }, [movies, searchQuery, selectedGenre]);

  const featuredMovie = useMemo(() => {
    if (movies.length === 0) return null;
    return movies.find((m) => m.visibility === "public" && m.poster_url) || movies[0];
  }, [movies]);

  const recentlyUploaded = useMemo(() => {
    return [...movies].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [movies]);

  const popularWithFriends = useMemo(() => {
    return movies.filter((m) => m.visibility === "friends");
  }, [movies]);

  const handleStartWatchParty = async (movie: UploadedMovie) => {
    try {
      setCreatingRoomId(movie.id);
      const room = await createRoom({
        name: `${movie.title} Party`,
        roomType: "movie",
        contentType: "personal_movie",
        contentId: movie.id,
        contentTitle: movie.title,
        contentArtworkUrl: movie.poster_url || "",
        visibility: movie.visibility === "private" ? "private" : "public",
      });
      router.push(`/rooms/${room.id}`);
    } catch (err: any) {
      alert(err?.message || "Failed to create watch party room.");
    } finally {
      setCreatingRoomId(null);
    }
  };

  const renderVisibilityBadge = (visibility: "public" | "friends" | "private") => {
    switch (visibility) {
      case "public":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Globe className="w-3 h-3 text-emerald-600" />
            <span>Public</span>
          </span>
        );
      case "friends":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#EEF4FF] text-[#2964EE] border border-[#DCE7FD]">
            <Users className="w-3 h-3 text-[#2964EE]" />
            <span>Friends</span>
          </span>
        );
      case "private":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
            <Lock className="w-3 h-3 text-amber-600" />
            <span>Private</span>
          </span>
        );
    }
  };

  const renderMovieCard = (movie: UploadedMovie) => (
    <div
      key={movie.id}
      className="bg-white rounded-3xl border border-[#E8EBF2] p-4 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group text-left"
    >
      <div>
        {/* Poster / Thumbnail with Play Hover */}
        <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#F8F9FD] border border-[#E8EBF2] mb-3.5 flex items-center justify-center">
          {movie.poster_url ? (
            <img
              src={movie.poster_url}
              alt={movie.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#2964EE]/60 bg-gradient-to-br from-[#EEF4FF] to-[#F8F9FD]">
              <Film className="w-12 h-12 stroke-[1.2]" />
            </div>
          )}

          {/* Quick Play Overlay */}
          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button
              onClick={() => handleStartWatchParty(movie)}
              disabled={creatingRoomId === movie.id}
              className="w-12 h-12 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-110 active:scale-95"
              title="Watch Together"
            >
              {creatingRoomId === movie.id ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Play className="w-5 h-5 fill-white ml-0.5" />
              )}
            </button>
          </div>

          <div className="absolute top-2.5 left-2.5">
            {renderVisibilityBadge(movie.visibility)}
          </div>
        </div>

        {/* Details */}
        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-[#171923] tracking-tight line-clamp-1 group-hover:text-[#2964EE] transition-colors">
            {movie.title}
          </h3>
          {movie.description && (
            <p className="text-xs text-[#8B91A3] line-clamp-2 leading-relaxed">
              {movie.description}
            </p>
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div className="pt-3.5 mt-3.5 border-t border-[#F0F2F7] flex items-center justify-between text-xs text-[#8B91A3]">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar
            name={movie.owner?.full_name || movie.owner?.username || "Creator"}
            src={movie.owner?.avatar_url}
            size="sm"
          />
          <div className="truncate">
            <span className="font-semibold text-[#171923] truncate block">
              {movie.owner?.full_name || movie.owner?.username || "Community Creator"}
            </span>
          </div>
        </div>

        <button
          onClick={() => handleStartWatchParty(movie)}
          disabled={creatingRoomId === movie.id}
          className="px-3 py-1 rounded-full bg-[#EEF4FF] hover:bg-[#2964EE] text-[#2964EE] hover:text-white text-xs font-bold transition flex items-center gap-1 shrink-0"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Watch</span>
        </button>
      </div>
    </div>
  );

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-10 text-left">
        {/* Header with Title and Primary Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2964EE]" />
              <span className="text-xs font-bold text-[#8B91A3] uppercase tracking-wider">
                COMMUNITY ENTERTAINMENT
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-[#171923] tracking-tight">
              Discover Movies & Videos
            </h1>
            <p className="text-sm text-[#8B91A3]">
              Watch real films and videos uploaded by fellow MovieFlow creators with synchronized watch parties.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/movies/my-uploads"
              className="px-4 py-2.5 rounded-full bg-white hover:bg-[#F8F9FD] border border-[#E8EBF2] text-xs font-bold text-[#171923] transition flex items-center gap-2 shadow-xs"
            >
              <Video className="w-4 h-4 text-[#8B91A3]" />
              <span>My Uploads</span>
            </Link>
            <Link
              href="/movies/upload"
              className="px-5 py-2.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-[#2964EE]/20 transition flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Video</span>
            </Link>
          </div>
        </div>

        {/* Search & Genre Filters */}
        <div className="bg-white rounded-3xl border border-[#E8EBF2] p-4 sm:p-5 shadow-sm space-y-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8B91A3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search movies by title, description, or creator…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F8F9FD] border border-[#E8EBF2] text-xs text-[#171923] placeholder:text-[#A0A5B5] focus:outline-none focus:bg-white focus:border-[#2964EE] focus:ring-4 focus:ring-[#2964EE]/10 transition"
            />
          </div>

          {/* Genre Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {genres.map((genre) => (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  selectedGenre === genre
                    ? "bg-[#2964EE] text-white shadow-xs"
                    : "bg-[#F8F9FD] border border-[#E8EBF2] text-[#8B91A3] hover:text-[#171923] hover:bg-white"
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>

        {/* Content Section */}
        {loading ? (
          <div className="rounded-[28px] bg-white border border-[#E8EBF2] p-16 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#2964EE] animate-spin mx-auto" />
            <p className="text-xs text-[#8B91A3]">Discovering genuine uploaded videos…</p>
          </div>
        ) : error ? (
          <div className="rounded-[28px] bg-white border border-[#E8EBF2] p-8 text-center space-y-3 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#171923]">Unable to load movies</h3>
            <p className="text-xs text-[#8B91A3]">{error}</p>
          </div>
        ) : movies.length === 0 ? (
          /* Empty Discovery State */
          <div className="rounded-[32px] bg-white border border-[#E8EBF2] p-12 sm:p-16 text-center space-y-5 shadow-sm max-w-xl mx-auto">
            <div className="w-16 h-16 rounded-full bg-[#EEF4FF] border border-[#DCE7FD] text-[#2964EE] mx-auto flex items-center justify-center shadow-xs">
              <Film className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-[#171923] tracking-tight">
                No videos available yet
              </h3>
              <p className="text-xs text-[#8B91A3] max-w-md mx-auto leading-relaxed">
                Be the first to share something with MovieFlow. Upload your own movies and host synchronized watch parties with friends.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/movies/upload"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-[#2964EE]/20 transition"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Video</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Featured Video Hero (when no search query) */}
            {!searchQuery && selectedGenre === "All" && featuredMovie && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2964EE]" />
                  <h2 className="text-lg font-bold text-[#171923]">Featured Video</h2>
                </div>

                <div className="relative rounded-[32px] overflow-hidden bg-black text-white shadow-lg min-h-[360px] flex items-end p-6 sm:p-10 border border-[#E8EBF2]">
                  {featuredMovie.poster_url ? (
                    <img
                      src={featuredMovie.poster_url}
                      alt={featuredMovie.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-50"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-r from-[#171923] to-[#2964EE]/30" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

                  <div className="relative z-10 space-y-4 max-w-2xl text-left">
                    <div className="flex items-center gap-2">
                      {renderVisibilityBadge(featuredMovie.visibility)}
                      {featuredMovie.genre && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white uppercase tracking-wider backdrop-blur-xs">
                          {featuredMovie.genre}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                        {featuredMovie.title}
                      </h2>
                      {featuredMovie.description && (
                        <p className="text-xs sm:text-sm text-white/80 line-clamp-3 leading-relaxed">
                          {featuredMovie.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        onClick={() => handleStartWatchParty(featuredMovie)}
                        disabled={creatingRoomId === featuredMovie.id}
                        className="px-6 py-3 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-lg shadow-[#2964EE]/30 transition flex items-center gap-2"
                      >
                        {creatingRoomId === featuredMovie.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Play className="w-4 h-4 fill-white" />
                        )}
                        <span>Start Watch Party</span>
                      </button>

                      <div className="flex items-center gap-2 text-xs text-white/80 bg-white/10 backdrop-blur-md px-3.5 py-2.5 rounded-full border border-white/10">
                        <Avatar
                          name={featuredMovie.owner?.full_name || featuredMovie.owner?.username || "Creator"}
                          src={featuredMovie.owner?.avatar_url}
                          size="sm"
                        />
                        <span>
                          Uploaded by <strong>@{featuredMovie.owner?.username || "user"}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Recently Uploaded Row */}
            {!searchQuery && selectedGenre === "All" && recentlyUploaded.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#2964EE]" />
                    <h2 className="text-lg font-bold text-[#171923]">Recently Uploaded</h2>
                  </div>
                  <span className="text-xs text-[#8B91A3] font-medium">
                    {recentlyUploaded.length} videos
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {recentlyUploaded.slice(0, 6).map(renderMovieCard)}
                </div>
              </section>
            )}

            {/* Popular with Friends Section */}
            {!searchQuery && selectedGenre === "All" && popularWithFriends.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#2964EE]" />
                    <h2 className="text-lg font-bold text-[#171923]">From Friends</h2>
                  </div>
                  <span className="text-xs text-[#8B91A3] font-medium">
                    {popularWithFriends.length} videos
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {popularWithFriends.map(renderMovieCard)}
                </div>
              </section>
            )}

            {/* Explore All Grid */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-[#2964EE]" />
                  <h2 className="text-lg font-bold text-[#171923]">
                    {searchQuery ? `Search Results (${filteredMovies.length})` : "Explore All Videos"}
                  </h2>
                </div>
                <span className="text-xs text-[#8B91A3] font-medium">
                  {filteredMovies.length} videos
                </span>
              </div>

              {filteredMovies.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E8EBF2] p-8 text-center text-xs text-[#8B91A3]">
                  No videos matched your filter criteria.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredMovies.map(renderMovieCard)}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
