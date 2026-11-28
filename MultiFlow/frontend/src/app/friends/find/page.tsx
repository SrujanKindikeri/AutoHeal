"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/navigation/AppShell";
import { searchSocialUsers, sendFriendRequest, getUserDetail } from "@/lib/socialApi";
import { SocialUser, PaginatedUsers } from "@/types/social";
import {
  UserSearch,
  Search,
  Users,
  UserPlus,
  UserCheck,
  Clock,
  Check,
  Copy,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Shield,
  Film,
  Music,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function FindFriendsPage() {
  const router = useRouter();
  const { user: currentUser, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PaginatedUsers | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchPage, setSearchPage] = useState(1);
  const [hasSearched, setHasSearched] = useState(false);

  // Toast / feedback state
  const [toast, setToast] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?redirect=/friends/find");
    }
  }, [authLoading, isAuthenticated, router]);

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
      setSearchPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const executeSearch = useCallback(
    async (query: string, page: number) => {
      if (!query || query.length < 2) {
        setSearchResults(null);
        setHasSearched(false);
        return;
      }
      setSearching(true);
      setHasSearched(true);
      try {
        const res = await searchSocialUsers(query, page);
        setSearchResults(res);
      } catch (err: any) {
        showToast(err.message || "Search failed. Please check your query.", "error");
      } finally {
        setSearching(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (debouncedQuery && debouncedQuery.length >= 2) {
      executeSearch(debouncedQuery, searchPage);
    } else {
      setSearchResults(null);
      setHasSearched(false);
    }
  }, [debouncedQuery, searchPage, executeSearch]);

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length >= 2) {
      executeSearch(searchQuery.trim(), 1);
    }
  };

  const handleCopyId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendRequest = async (target: string, targetName: string) => {
    try {
      const res = await sendFriendRequest(target);
      if (res.status === "accepted_reciprocal") {
        showToast(`Mutual request! You and ${targetName} are now friends!`, "success");
      } else {
        showToast(`Friend request sent to ${targetName}!`, "success");
      }
      if (debouncedQuery) {
        executeSearch(debouncedQuery, searchPage);
      }
    } catch (err: any) {
      showToast(err.message || "Could not send friend request", "error");
    }
  };

  return (
    <AppShell>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-xl backdrop-blur-xl border transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 ${
            toast.type === "success"
              ? "bg-white border-emerald-300 text-emerald-800"
              : toast.type === "error"
              ? "bg-white border-rose-300 text-rose-800"
              : "bg-white border-[#E5E5EA] text-[#1D1D1F]"
          }`}
        >
          {toast.type === "success" && <Check className="w-5 h-5 text-emerald-600 shrink-0" />}
          {toast.type === "error" && <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
          {toast.type === "info" && <Sparkles className="w-5 h-5 text-[#2964EE] shrink-0" />}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 select-none">
        {/* Navigation Breadcrumb / Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E8EBF2]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#8B91A3] uppercase tracking-wider">
              <Link href="/friends" className="hover:text-[#2964EE] transition">
                Friends
              </Link>
              <span>/</span>
              <span className="text-[#2964EE]">Find Friends</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#171923]">
              Find Friends
            </h1>
            <p className="text-sm text-[#8B91A3]">
              Search for MovieFlow members using their registered email or public MovieFlow ID (e.g. MF-XXXXXXXX).
            </p>
          </div>

          {/* Quick Shortcuts to other Friends sections */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/friends"
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-[#F2F4FC] border border-[#E8EBF2] text-xs font-semibold text-[#171923] transition shadow-xs"
            >
              <Users className="w-4 h-4 text-[#2964EE]" />
              <span>Accepted Friends</span>
            </Link>
            <Link
              href="/friends/requests"
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-[#F2F4FC] border border-[#E8EBF2] text-xs font-semibold text-[#171923] transition shadow-xs"
            >
              <UserPlus className="w-4 h-4 text-[#8B91A3]" />
              <span>Requests</span>
            </Link>
          </div>
        </div>

        {/* Search Input Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E8EBF2] shadow-sm space-y-4">
          <form onSubmit={handleManualSearch} className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8B91A3]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by MovieFlow User ID (MF-XXXXX) or registered email..."
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-[#F8F9FD] border border-[#E8EBF2] text-sm text-[#171923] placeholder:text-[#8B91A3] focus:outline-none focus:border-[#2964EE] focus:bg-white transition"
              />
            </div>
            <button
              type="submit"
              disabled={searching || searchQuery.trim().length < 2}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#2964EE] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-sm font-bold shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <UserSearch className="w-4 h-4" />
              <span>{searching ? "Searching…" : "Search"}</span>
            </button>
          </form>

          {/* Search privacy disclosure */}
          <div className="flex items-center gap-2 text-xs text-[#8B91A3] pt-1">
            <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Your search is private and secure. Personal contact details are never exposed to other members.
            </span>
          </div>
        </div>

        {/* Results Section */}
        {searching ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-32 rounded-3xl bg-white border border-[#E8EBF2] animate-pulse" />
            ))}
          </div>
        ) : searchResults && searchResults.results.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-[#171923] uppercase tracking-wider">
                Matching Profiles ({searchResults.count})
              </h2>
              <span className="text-xs text-[#8B91A3]">
                Page {searchResults.current_page} of {searchResults.total_pages}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {searchResults.results.map((user) => {
                const isSelf = currentUser && currentUser.id === user.id;
                const isFriend = user.relationship_status === "friends";
                const isPendingSent = user.relationship_status === "request_sent";
                const isPendingReceived = user.relationship_status === "request_received";

                return (
                  <div
                    key={user.id}
                    className="p-5 rounded-3xl bg-white border border-[#E8EBF2] hover:border-[#2964EE]/30 transition shadow-xs flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {/* Avatar */}
                      <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#2964EE] to-[#8B5CF6] flex items-center justify-center text-lg font-bold text-white shadow-sm shrink-0 overflow-hidden">
                        {user.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={user.avatar_url}
                            alt={user.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (user.full_name || user.username).charAt(0).toUpperCase()
                        )}
                      </div>

                      <div className="space-y-1 min-w-0 text-left">
                        <div className="text-sm font-bold text-[#171923] truncate">
                          {user.full_name || user.username}
                        </div>
                        <div className="text-xs text-[#2964EE] font-medium">@{user.username}</div>
                        <button
                          type="button"
                          onClick={() => handleCopyId(user.movieflow_id)}
                          className="flex items-center gap-1 text-[11px] font-mono text-[#8B91A3] hover:text-[#171923] bg-[#F8F9FD] px-2 py-0.5 rounded-full border border-[#E8EBF2] transition"
                        >
                          <span>{user.movieflow_id}</span>
                          {copiedId === user.movieflow_id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="shrink-0">
                      {isSelf ? (
                        <span className="px-3 py-1.5 rounded-xl bg-[#F2F4FC] text-xs font-semibold text-[#8B91A3]">
                          You
                        </span>
                      ) : isFriend ? (
                        <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                          <UserCheck className="w-4 h-4" />
                          <span>Friends</span>
                        </div>
                      ) : isPendingSent ? (
                        <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Sent</span>
                        </div>
                      ) : isPendingReceived ? (
                        <Link
                          href="/friends/requests"
                          className="px-3.5 py-2 rounded-2xl bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold transition shadow-xs"
                        >
                          Respond
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSendRequest(user.movieflow_id, user.username)}
                          className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-blue-500/20 transition cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>Add Friend</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {searchResults.total_pages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  disabled={searchResults.current_page <= 1}
                  onClick={() => setSearchPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-xl border border-[#E8EBF2] bg-white text-xs font-semibold text-[#171923] disabled:opacity-40 hover:bg-[#F2F4FC] transition"
                >
                  <ChevronLeft className="w-4 h-4 inline mr-1" />
                  Previous
                </button>
                <span className="text-xs text-[#8B91A3] font-medium">
                  {searchResults.current_page} / {searchResults.total_pages}
                </span>
                <button
                  type="button"
                  disabled={searchResults.current_page >= searchResults.total_pages}
                  onClick={() => setSearchPage((p) => p + 1)}
                  className="px-4 py-2 rounded-xl border border-[#E8EBF2] bg-white text-xs font-semibold text-[#171923] disabled:opacity-40 hover:bg-[#F2F4FC] transition"
                >
                  Next
                  <ChevronRight className="w-4 h-4 inline ml-1" />
                </button>
              </div>
            )}
          </div>
        ) : hasSearched ? (
          <div className="py-16 text-center space-y-4 rounded-3xl bg-white border border-[#E8EBF2] p-8">
            <div className="w-14 h-14 rounded-full bg-[#F2F4FC] text-[#8B91A3] flex items-center justify-center mx-auto">
              <UserSearch className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#171923]">No Users Found</h3>
              <p className="text-xs text-[#8B91A3] max-w-sm mx-auto">
                No matching MovieFlow accounts were found for &ldquo;{debouncedQuery}&rdquo;. Try searching with an exact registered email address or public User ID (e.g. MF-XXXXXXXX).
              </p>
            </div>
          </div>
        ) : (
          <div className="py-16 text-center space-y-4 rounded-3xl bg-white border border-[#E8EBF2] p-8">
            <div className="w-14 h-14 rounded-full bg-[#F2F4FC] text-[#2964EE] flex items-center justify-center mx-auto">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#171923]">Find and Connect with Friends</h3>
              <p className="text-xs text-[#8B91A3] max-w-sm mx-auto">
                Enter a MovieFlow User ID or email above to discover profiles, send friend requests, and stream movies or music together in real time.
              </p>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}
