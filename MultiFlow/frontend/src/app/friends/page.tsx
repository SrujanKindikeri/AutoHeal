"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/navigation/AppShell";
import {
  getFriends,
  removeFriend,
  getIncomingRequests,
  getOutgoingRequests,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
  searchSocialUsers,
  getUserDetail,
  blockUser,
  unblockUser,
  getBlockedUsers,
} from "@/lib/socialApi";
import {
  Friendship,
  FriendRequest,
  UserBlock,
  SocialUser,
  PaginatedUsers,
} from "@/types/social";
import { PublicUser } from "@/types/auth";
import {
  Users,
  UserPlus,
  UserCheck,
  UserX,
  Search,
  Shield,
  ShieldAlert,
  Check,
  X,
  Copy,
  Clock,
  Sparkles,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Film,
  Music,
  RefreshCw,
  Video,
  Radio,
  Inbox,
  Send,
  Globe,
} from "lucide-react";

type ActiveTab = "friends" | "find" | "received" | "sent" | "blocked";

export default function FriendsPage() {
  const router = useRouter();
  const { user: currentUser, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  // Active navigation tab (Default: "friends" or "find")
  const [activeTab, setActiveTab] = useState<ActiveTab>("friends");

  // Data state
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserBlock[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PaginatedUsers | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchPage, setSearchPage] = useState(1);

  // Filter within friends list
  const [friendFilter, setFriendFilter] = useState("");

  // Modals & previews
  const [previewUser, setPreviewUser] = useState<SocialUser | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Confirmation modal
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: "",
    description: "",
    confirmLabel: "Confirm",
    onConfirm: async () => {},
  });

  // Action status message / Toast
  const [toast, setToast] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  // Copied indicator
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Initialize auth
  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?redirect=/friends");
    }
  }, [authLoading, isAuthenticated, router]);

  // Load all social data
  const loadAllData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingData(true);
    try {
      const [friendsRes, incomingRes, outgoingRes, blockedRes] = await Promise.all([
        getFriends(),
        getIncomingRequests(),
        getOutgoingRequests(),
        getBlockedUsers(),
      ]);
      setFriends(friendsRes);
      setIncomingRequests(incomingRes);
      setOutgoingRequests(outgoingRes);
      setBlockedUsers(blockedRes);
    } catch (err: any) {
      showToast(err.message || "Failed to load social data", "error");
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAllData();
    }
  }, [isAuthenticated, loadAllData]);

  // Debounce search query input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
      setSearchPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Execute user search
  const executeSearch = useCallback(
    async (query: string, page: number) => {
      if (!query || query.length < 2) {
        setSearchResults(null);
        return;
      }
      setSearching(true);
      try {
        const res = await searchSocialUsers(query, page);
        setSearchResults(res);
      } catch (err: any) {
        showToast(err.message || "Search failed", "error");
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
    }
  }, [debouncedQuery, searchPage, executeSearch]);

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length >= 2) {
      executeSearch(searchQuery.trim(), 1);
    }
  };

  // Handle copy MovieFlow ID
  const handleCopyId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Open user profile preview
  const handleOpenPreview = async (user: PublicUser | SocialUser) => {
    setLoadingPreview(true);
    try {
      const detail = await getUserDetail(user.id);
      setPreviewUser(detail);
    } catch {
      setPreviewUser({
        ...user,
        relationship_status: "relationship_status" in user ? user.relationship_status : "none",
      } as SocialUser);
    } finally {
      setLoadingPreview(false);
    }
  };

  // Actions: Send Friend Request
  const handleSendRequest = async (target: string, targetName: string) => {
    try {
      const res = await sendFriendRequest(target);
      if (res.status === "accepted_reciprocal") {
        showToast(`Mutual request! You and ${targetName} are now friends!`, "success");
        await loadAllData();
      } else {
        showToast(`Friend request sent to ${targetName}!`, "success");
        const out = await getOutgoingRequests();
        setOutgoingRequests(out);
      }
      if (debouncedQuery) {
        executeSearch(debouncedQuery, searchPage);
      }
      if (previewUser) {
        const updated = await getUserDetail(previewUser.id);
        setPreviewUser(updated);
      }
    } catch (err: any) {
      showToast(err.message || "Could not send friend request", "error");
    }
  };

  // Actions: Accept Friend Request
  const handleAcceptRequest = async (requestId: string, senderName: string) => {
    try {
      await acceptFriendRequest(requestId);
      showToast(`You are now friends with ${senderName}!`, "success");
      await loadAllData();
      if (debouncedQuery) executeSearch(debouncedQuery, searchPage);
    } catch (err: any) {
      showToast(err.message || "Failed to accept request", "error");
    }
  };

  // Actions: Reject / Decline Friend Request
  const handleRejectRequest = async (requestId: string) => {
    try {
      await rejectFriendRequest(requestId);
      showToast("Friend request declined", "info");
      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
      if (debouncedQuery) executeSearch(debouncedQuery, searchPage);
    } catch (err: any) {
      showToast(err.message || "Failed to decline request", "error");
    }
  };

  // Actions: Cancel Outgoing Request
  const handleCancelRequest = async (requestId: string) => {
    try {
      await cancelFriendRequest(requestId);
      showToast("Friend request canceled", "info");
      setOutgoingRequests((prev) => prev.filter((r) => r.id !== requestId));
      if (debouncedQuery) executeSearch(debouncedQuery, searchPage);
    } catch (err: any) {
      showToast(err.message || "Failed to cancel request", "error");
    }
  };

  // Actions: Remove Friend (with confirmation)
  const promptRemoveFriend = (friendship: Friendship) => {
    setConfirmModal({
      isOpen: true,
      title: "Remove Friend",
      description: `Are you sure you want to remove ${friendship.friend.full_name || friendship.friend.username} from your friends? They will no longer see your friends-only activity.`,
      confirmLabel: "Remove Friend",
      danger: true,
      onConfirm: async () => {
        try {
          await removeFriend(friendship.id);
          showToast(`Removed ${friendship.friend.username} from friends`, "info");
          setFriends((prev) => prev.filter((f) => f.id !== friendship.id));
          if (debouncedQuery) executeSearch(debouncedQuery, searchPage);
          if (previewUser?.id === friendship.friend.id) {
            setPreviewUser(null);
          }
        } catch (err: any) {
          showToast(err.message || "Failed to remove friend", "error");
        }
      },
    });
  };

  // Actions: Block User (with confirmation)
  const promptBlockUser = (userToBlock: PublicUser) => {
    setConfirmModal({
      isOpen: true,
      title: "Block User",
      description: `Are you sure you want to block @${userToBlock.username}? This will permanently remove any friendship or pending requests. Neither of you will be able to search or interact with each other.`,
      confirmLabel: "Block User",
      danger: true,
      onConfirm: async () => {
        try {
          await blockUser(userToBlock.id);
          showToast(`Blocked @${userToBlock.username}`, "info");
          await loadAllData();
          if (debouncedQuery) executeSearch(debouncedQuery, searchPage);
          if (previewUser?.id === userToBlock.id) {
            setPreviewUser(null);
          }
        } catch (err: any) {
          showToast(err.message || "Failed to block user", "error");
        }
      },
    });
  };

  // Actions: Unblock User (with confirmation)
  const promptUnblockUser = (block: UserBlock) => {
    setConfirmModal({
      isOpen: true,
      title: "Unblock User",
      description: `Unblock @${block.blocked_user.username}? You will be able to search for each other and send friend requests again.`,
      confirmLabel: "Unblock",
      danger: false,
      onConfirm: async () => {
        try {
          await unblockUser(block.blocked_user.id);
          showToast(`Unblocked @${block.blocked_user.username}`, "success");
          setBlockedUsers((prev) => prev.filter((b) => b.id !== block.id));
          if (debouncedQuery) executeSearch(debouncedQuery, searchPage);
        } catch (err: any) {
          showToast(err.message || "Failed to unblock user", "error");
        }
      },
    });
  };

  // Filtered friends list
  const filteredFriends = friends.filter((f) => {
    if (!friendFilter.trim()) return true;
    const q = friendFilter.toLowerCase();
    return (
      f.friend.username.toLowerCase().includes(q) ||
      (f.friend.full_name && f.friend.full_name.toLowerCase().includes(q)) ||
      f.friend.movieflow_id.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell>
      {/* Toast Alert */}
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
          {toast.type === "info" && <Sparkles className="w-5 h-5 text-[#0071E3] shrink-0" />}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md p-6 rounded-3xl bg-white border border-[#E5E5EA] shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  confirmModal.danger
                    ? "bg-rose-50 text-rose-600 border border-rose-200"
                    : "bg-blue-50 text-[#0071E3] border border-blue-200"
                }`}
              >
                {confirmModal.danger ? <ShieldAlert className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
              </div>
              <h3 className="text-lg font-bold tracking-tight text-[#1D1D1F]">{confirmModal.title}</h3>
            </div>
            <p className="text-sm text-[#6E6E73] leading-relaxed">{confirmModal.description}</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl text-sm font-medium text-[#6E6E73] hover:text-[#1D1D1F] bg-[#F5F5F7] hover:bg-[#E8E8ED] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = confirmModal.onConfirm;
                  setConfirmModal((prev) => ({ ...prev, isOpen: false }));
                  await action();
                }}
                className={`px-5 py-2 rounded-xl text-sm font-semibold transition ${
                  confirmModal.danger
                    ? "bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20"
                    : "bg-[#0071E3] hover:bg-[#0077ED] text-white shadow-md shadow-[#0071E3]/20"
                }`}
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Profile Preview Modal */}
      {previewUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E5EA] shadow-2xl space-y-6">
            <button
              onClick={() => setPreviewUser(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-[#86868B] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Profile Header */}
            <div className="flex items-center gap-5">
              <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-tr from-[#0071E3] to-[#5856D6] flex items-center justify-center text-2xl font-bold text-white shadow-md border border-white shrink-0 overflow-hidden">
                {previewUser.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUser.avatar_url}
                    alt={previewUser.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (previewUser.full_name || previewUser.username).charAt(0).toUpperCase()
                )}
              </div>
              <div className="space-y-1 min-w-0">
                <h3 className="text-xl font-bold tracking-tight truncate text-[#1D1D1F]">
                  {previewUser.full_name || previewUser.username}
                </h3>
                <p className="text-sm text-[#0071E3] font-medium">@{previewUser.username}</p>
                <button
                  type="button"
                  onClick={() => handleCopyId(previewUser.movieflow_id)}
                  className="flex items-center gap-1.5 text-xs text-[#6E6E73] hover:text-[#1D1D1F] bg-[#F5F5F7] hover:bg-[#E8E8ED] px-2.5 py-1 rounded-full border border-[#E5E5EA] transition mt-1"
                >
                  <span className="font-mono">{previewUser.movieflow_id}</span>
                  {copiedId === previewUser.movieflow_id ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
            </div>

            {/* Bio */}
            {previewUser.bio && (
              <div className="p-4 rounded-2xl bg-[#F5F5F7] border border-[#E5E5EA]">
                <p className="text-xs font-semibold text-[#86868B] uppercase tracking-wider mb-1">About</p>
                <p className="text-sm text-[#1D1D1F] leading-relaxed">{previewUser.bio}</p>
              </div>
            )}

            {/* Movie & Music Interests */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#F5F5F7] border border-[#E5E5EA] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0071E3] uppercase tracking-wider">
                  <Film className="w-3.5 h-3.5" />
                  <span>Favorite Movies</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {previewUser.preferred_movie_genres?.length ? (
                    previewUser.preferred_movie_genres.map((g) => (
                      <span
                        key={g}
                        className="text-xs px-2 py-0.5 rounded-lg bg-white text-[#1D1D1F] border border-[#E5E5EA]"
                      >
                        {g}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#86868B] italic">None specified</span>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F5F5F7] border border-[#E5E5EA] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-pink-600 uppercase tracking-wider">
                  <Music className="w-3.5 h-3.5" />
                  <span>Favorite Music</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {previewUser.preferred_music_genres?.length ? (
                    previewUser.preferred_music_genres.map((g) => (
                      <span
                        key={g}
                        className="text-xs px-2 py-0.5 rounded-lg bg-white text-[#1D1D1F] border border-[#E5E5EA]"
                      >
                        {g}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#86868B] italic">None specified</span>
                  )}
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-[#E5E5EA]">
              {previewUser.relationship_status === "friends" ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const f = friends.find((item) => item.friend.id === previewUser.id);
                      if (f) promptRemoveFriend(f);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
                  >
                    Remove Friend
                  </button>
                  <button
                    onClick={() => promptBlockUser(previewUser)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] bg-[#F5F5F7] hover:bg-[#E8E8ED] transition"
                  >
                    Block
                  </button>
                </div>
              ) : previewUser.relationship_status === "request_sent" ? (
                <span className="text-xs text-[#6E6E73] flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 text-amber-800">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  Friend request pending
                </span>
              ) : previewUser.relationship_status === "request_received" ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      const req = incomingRequests.find((r) => r.sender.id === previewUser.id);
                      if (req) await handleAcceptRequest(req.id, previewUser.username);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0071E3] hover:bg-[#0077ED] text-white transition shadow-sm"
                  >
                    Accept Request
                  </button>
                  <button
                    onClick={async () => {
                      const req = incomingRequests.find((r) => r.sender.id === previewUser.id);
                      if (req) await handleRejectRequest(req.id);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-medium bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] transition"
                  >
                    Decline
                  </button>
                </div>
              ) : previewUser.relationship_status === "none" ? (
                <button
                  onClick={() => handleSendRequest(previewUser.movieflow_id, previewUser.username)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#0071E3] hover:bg-[#0077ED] text-white transition shadow-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Send Friend Request</span>
                </button>
              ) : previewUser.relationship_status === "blocked" ? (
                <span className="text-xs text-rose-600 font-medium">User is blocked</span>
              ) : (
                <span className="text-xs text-[#86868B]">This is your profile</span>
              )}

              <button
                type="button"
                onClick={() => setPreviewUser(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] bg-[#F5F5F7] transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E5E5EA]">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1D1D1F]">
              Friends & Community
            </h1>
            <p className="text-sm text-[#6E6E73]">
              Find friends, manage requests, and watch movies or listen to music together in sync.
            </p>
          </div>

          {/* Quick Stats Pills & Dedicated Page Links */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={loadAllData}
              disabled={loadingData}
              title="Refresh social data"
              className="p-2.5 rounded-2xl bg-white hover:bg-[#F5F5F7] border border-[#E5E5EA] text-[#6E6E73] hover:text-[#1D1D1F] transition shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? "animate-spin" : ""}`} />
            </button>
            <Link
              href="/friends/find"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white hover:bg-[#F5F5F7] border border-[#E5E5EA] text-xs font-semibold text-[#1D1D1F] shadow-sm transition"
            >
              <Search className="w-3.5 h-3.5 text-[#0071E3]" />
              <span>Find Friends</span>
            </Link>
            <Link
              href="/friends/requests"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white hover:bg-[#F5F5F7] border border-[#E5E5EA] text-xs font-semibold text-[#1D1D1F] shadow-sm transition"
            >
              <Inbox className="w-3.5 h-3.5 text-[#0071E3]" />
              <span>Requests</span>
              {incomingRequests.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                  {incomingRequests.length}
                </span>
              )}
            </Link>
            <Link
              href="/community"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white hover:bg-[#F5F5F7] border border-[#E5E5EA] text-xs font-semibold text-[#1D1D1F] shadow-sm transition"
            >
              <Globe className="w-3.5 h-3.5 text-[#0071E3]" />
              <span>Community</span>
            </Link>
          </div>
        </div>

        {/* 4 Apple-White Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setActiveTab("friends")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "friends"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>My Friends</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                activeTab === "friends" ? "bg-white/20 text-white" : "bg-[#F5F5F7] text-[#86868B]"
              }`}
            >
              {friends.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("find")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "find"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Find Friends</span>
          </button>

          <button
            onClick={() => setActiveTab("received")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "received"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Inbox className="w-4 h-4" />
            <span>Received Requests</span>
            {incomingRequests.length > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500 text-white font-bold">
                {incomingRequests.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("sent")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
              activeTab === "sent"
                ? "bg-[#0071E3] text-white shadow-[#0071E3]/20"
                : "bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA]"
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Sent Requests</span>
            {outgoingRequests.length > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#F5F5F7] text-[#86868B]">
                {outgoingRequests.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("blocked")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium transition-all whitespace-nowrap ${
              activeTab === "blocked"
                ? "bg-[#1D1D1F] text-white"
                : "text-[#86868B] hover:text-[#1D1D1F]"
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Blocked ({blockedUsers.length})</span>
          </button>
        </div>

        {/* Tab 1: My Friends */}
        {activeTab === "friends" && (
          <div className="space-y-6">
            {friends.length > 0 && (
              <div className="relative max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#86868B]" />
                <input
                  type="text"
                  placeholder="Filter friends by name or ID..."
                  value={friendFilter}
                  onChange={(e) => setFriendFilter(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-2xl bg-white border border-[#E5E5EA] text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:border-[#0071E3] shadow-sm transition"
                />
              </div>
            )}

            {loadingData ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-48 rounded-3xl bg-white border border-[#E5E5EA] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredFriends.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredFriends.map((friendship) => {
                  const friend = friendship.friend;
                  return (
                    <div
                      key={friendship.id}
                      className="p-5 rounded-3xl bg-white border border-[#E5E5EA] hover:border-[#0071E3]/40 transition-all duration-200 flex flex-col justify-between space-y-4 shadow-sm hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div
                          onClick={() => handleOpenPreview(friend)}
                          className="flex items-center gap-3.5 min-w-0 cursor-pointer"
                        >
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#5856D6] flex items-center justify-center font-bold text-white shrink-0 shadow-sm overflow-hidden">
                            {friend.avatar_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={friend.avatar_url}
                                alt={friend.username}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              (friend.full_name || friend.username).charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-[#1D1D1F] hover:text-[#0071E3] transition truncate">
                              {friend.full_name || friend.username}
                            </h4>
                            <p className="text-xs text-[#6E6E73] truncate">@{friend.username}</p>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 mt-1">
                              <UserCheck className="w-3 h-3" />
                              Friends
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => promptRemoveFriend(friendship)}
                          title="Remove Friend"
                          className="p-2 rounded-xl text-[#86868B] hover:text-rose-600 hover:bg-rose-50 transition"
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                      </div>

                      {/* MovieFlow ID tag */}
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#F5F5F7]">
                        <button
                          type="button"
                          onClick={(e) => handleCopyId(friend.movieflow_id, e)}
                          className="flex items-center gap-1.5 text-[#6E6E73] hover:text-[#1D1D1F] font-mono bg-[#F5F5F7] px-2.5 py-1 rounded-lg border border-[#E5E5EA] transition"
                        >
                          <span>{friend.movieflow_id}</span>
                          {copiedId === friend.movieflow_id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        <span className="text-[11px] text-[#86868B]">
                          Since {new Date(friendship.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Invite Buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Link
                          href={`/together?tab=watch&friend=${friend.id}`}
                          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0071E3] text-xs font-semibold border border-blue-200 transition"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Watch Together</span>
                        </Link>
                        <Link
                          href={`/together?tab=listen&friend=${friend.id}`}
                          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-600 text-xs font-semibold border border-pink-200 transition"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          <span>Listen Together</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-12 text-center rounded-3xl bg-white border border-[#E5E5EA] space-y-4 max-w-lg mx-auto shadow-sm">
                <div className="w-16 h-16 rounded-3xl bg-blue-50 text-[#0071E3] flex items-center justify-center mx-auto border border-blue-100">
                  <Users className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-[#1D1D1F]">No friends yet</h3>
                  <p className="text-xs text-[#6E6E73] leading-relaxed">
                    Connect with other movie enthusiasts and music listeners. Find friends by their
                    unique MovieFlow ID or registered email.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("find")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-semibold shadow-md shadow-[#0071E3]/20 transition"
                >
                  <Search className="w-4 h-4" />
                  <span>Find Friends</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Find Friends (Search by MovieFlow ID or Email) */}
        {activeTab === "find" && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-white border border-[#E5E5EA] shadow-sm space-y-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#1D1D1F]">Find Friends</h3>
                <p className="text-xs text-[#6E6E73]">
                  Search for other MovieFlow users using their exact MovieFlow User ID (e.g. MF-778899) or registered email address.
                </p>
              </div>

              <form onSubmit={handleManualSearch} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#86868B]" />
                  <input
                    type="text"
                    placeholder="Search by MovieFlow User ID (MF-XXXXXX) or registered email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-10 py-3 rounded-2xl bg-[#F5F5F7] border border-[#E5E5EA] text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:border-[#0071E3] focus:bg-white transition"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#86868B] hover:text-[#1D1D1F] transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={searching || searchQuery.trim().length < 2}
                  className="px-6 py-3 rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold text-sm shadow-md shadow-[#0071E3]/20 disabled:opacity-50 transition shrink-0"
                >
                  {searching ? "Searching..." : "Search"}
                </button>
              </form>
            </div>

            {/* Results section */}
            {searching ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-32 rounded-3xl bg-white border border-[#E5E5EA] animate-pulse"
                  />
                ))}
              </div>
            ) : searchResults ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[#6E6E73] px-1">
                  <span>
                    Found {searchResults.count} {searchResults.count === 1 ? "user" : "users"}
                  </span>
                  <span>
                    Page {searchResults.current_page} of {searchResults.total_pages || 1}
                  </span>
                </div>

                {searchResults.results.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {searchResults.results.map((resUser) => (
                      <div
                        key={resUser.id}
                        className="p-5 rounded-3xl bg-white border border-[#E5E5EA] hover:border-[#0071E3]/30 transition-all flex items-center justify-between gap-4 shadow-sm"
                      >
                        <div
                          onClick={() => handleOpenPreview(resUser)}
                          className="flex items-center gap-3.5 min-w-0 cursor-pointer"
                        >
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#5856D6] flex items-center justify-center font-bold text-white shrink-0 shadow-sm overflow-hidden">
                            {resUser.avatar_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={resUser.avatar_url}
                                alt={resUser.username}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              (resUser.full_name || resUser.username).charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-[#1D1D1F] hover:text-[#0071E3] transition truncate">
                              {resUser.full_name || resUser.username}
                            </h4>
                            <p className="text-xs text-[#6E6E73] truncate">@{resUser.username}</p>
                            <span className="inline-block mt-0.5 text-[11px] font-mono text-[#0071E3] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                              {resUser.movieflow_id}
                            </span>
                          </div>
                        </div>

                        {/* Relationship status action */}
                        <div className="shrink-0">
                          {resUser.relationship_status === "friends" ? (
                            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200">
                              <UserCheck className="w-3.5 h-3.5" />
                              Friends
                            </span>
                          ) : resUser.relationship_status === "request_sent" ? (
                            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200">
                              <Clock className="w-3.5 h-3.5" />
                              Pending
                            </span>
                          ) : resUser.relationship_status === "request_received" ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  const req = incomingRequests.find((r) => r.sender.id === resUser.id);
                                  if (req) handleAcceptRequest(req.id, resUser.username);
                                }}
                                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#0071E3] hover:bg-[#0077ED] text-white transition shadow-sm"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => {
                                  const req = incomingRequests.find((r) => r.sender.id === resUser.id);
                                  if (req) handleRejectRequest(req.id);
                                }}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] transition"
                              >
                                Decline
                              </button>
                            </div>
                          ) : resUser.relationship_status === "none" ? (
                            <button
                              onClick={() => handleSendRequest(resUser.movieflow_id, resUser.username)}
                              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#0071E3] hover:bg-[#0077ED] text-white transition shadow-sm"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Add Friend</span>
                            </button>
                          ) : resUser.relationship_status === "blocked" ? (
                            <span className="px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200">
                              Blocked
                            </span>
                          ) : (
                            <span className="px-3 py-1.5 rounded-xl text-xs font-medium text-[#86868B] bg-[#F5F5F7]">
                              You
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-10 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#6E6E73] text-sm shadow-sm">
                    No users found matching &ldquo;{debouncedQuery}&rdquo;.
                  </div>
                )}

                {/* Pagination */}
                {searchResults.total_pages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-4">
                    <button
                      onClick={() => setSearchPage((p) => Math.max(1, p - 1))}
                      disabled={searchPage === 1}
                      className="p-2 rounded-xl bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA] disabled:opacity-40 transition shadow-sm"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs text-[#6E6E73]">
                      Page {searchResults.current_page} of {searchResults.total_pages}
                    </span>
                    <button
                      onClick={() => setSearchPage((p) => Math.min(searchResults.total_pages, p + 1))}
                      disabled={searchPage >= searchResults.total_pages}
                      className="p-2 rounded-xl bg-white hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] border border-[#E5E5EA] disabled:opacity-40 transition shadow-sm"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#86868B] text-xs shadow-sm">
                Enter a MovieFlow User ID (MF-XXXXXX) or a user&apos;s registered email above to find friends.
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Received Requests */}
        {activeTab === "received" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1D1D1F] flex items-center gap-2">
                <span>Received Friend Requests</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0071E3] font-semibold border border-blue-200">
                  {incomingRequests.length}
                </span>
              </h3>
            </div>

            {incomingRequests.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-5 rounded-3xl bg-white border border-[#E5E5EA] flex items-center justify-between gap-4 shadow-sm"
                  >
                    <div
                      onClick={() => handleOpenPreview(req.sender)}
                      className="flex items-center gap-3.5 min-w-0 cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#5856D6] flex items-center justify-center font-bold text-white shrink-0 shadow-sm overflow-hidden">
                        {req.sender.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={req.sender.avatar_url}
                            alt={req.sender.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (req.sender.full_name || req.sender.username).charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#1D1D1F] hover:text-[#0071E3] transition truncate">
                          {req.sender.full_name || req.sender.username}
                        </h4>
                        <p className="text-xs text-[#6E6E73] truncate">@{req.sender.username}</p>
                        <span className="text-[11px] font-mono text-[#0071E3]">
                          {req.sender.movieflow_id}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleAcceptRequest(req.id, req.sender.username)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#0071E3] hover:bg-[#0077ED] text-white transition shadow-sm"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleRejectRequest(req.id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] border border-[#E5E5EA] transition"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#86868B] text-xs shadow-sm space-y-2">
                <Inbox className="w-8 h-8 mx-auto text-[#86868B]" />
                <p className="font-medium text-sm text-[#1D1D1F]">No received friend requests</p>
                <p>When someone sends you a friend request, it will appear here.</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Sent Requests */}
        {activeTab === "sent" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1D1D1F] flex items-center gap-2">
                <span>Sent Friend Requests</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-[#6E6E73] font-semibold border border-[#E5E5EA]">
                  {outgoingRequests.length}
                </span>
              </h3>
            </div>

            {outgoingRequests.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {outgoingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-5 rounded-3xl bg-white border border-[#E5E5EA] flex items-center justify-between gap-4 shadow-sm"
                  >
                    <div
                      onClick={() => handleOpenPreview(req.recipient)}
                      className="flex items-center gap-3.5 min-w-0 cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#5856D6] flex items-center justify-center font-bold text-white shrink-0 shadow-sm overflow-hidden">
                        {req.recipient.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={req.recipient.avatar_url}
                            alt={req.recipient.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (req.recipient.full_name || req.recipient.username).charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#1D1D1F] hover:text-[#0071E3] transition truncate">
                          {req.recipient.full_name || req.recipient.username}
                        </h4>
                        <p className="text-xs text-[#6E6E73] truncate">@{req.recipient.username}</p>
                        <span className="text-[11px] font-mono text-[#86868B]">
                          Sent {new Date(req.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                        Pending
                      </span>
                      <button
                        onClick={() => handleCancelRequest(req.id)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] border border-[#E5E5EA] transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#86868B] text-xs shadow-sm space-y-2">
                <Send className="w-8 h-8 mx-auto text-[#86868B]" />
                <p className="font-medium text-sm text-[#1D1D1F]">No pending sent requests</p>
                <p>Requests you send to other users will show here until accepted or declined.</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Blocked Users */}
        {activeTab === "blocked" && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#1D1D1F]">Blocked Users</h3>
              <p className="text-xs text-[#6E6E73]">
                Blocked users cannot find your profile, view your friends-only content, or send you friend requests.
              </p>
            </div>

            {blockedUsers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {blockedUsers.map((b) => (
                  <div
                    key={b.id}
                    className="p-5 rounded-3xl bg-white border border-[#E5E5EA] flex items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-[#F5F5F7] border border-[#E5E5EA] flex items-center justify-center font-bold text-[#86868B] shrink-0">
                        {b.blocked_user.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={b.blocked_user.avatar_url}
                            alt={b.blocked_user.username}
                            className="w-full h-full rounded-2xl object-cover grayscale"
                          />
                        ) : (
                          (b.blocked_user.full_name || b.blocked_user.username).charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#1D1D1F] truncate">
                          {b.blocked_user.full_name || b.blocked_user.username}
                        </h4>
                        <p className="text-xs text-[#6E6E73] truncate">@{b.blocked_user.username}</p>
                        <span className="text-[11px] text-[#86868B]">
                          Blocked on {new Date(b.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => promptUnblockUser(b)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] border border-[#E5E5EA] transition"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center rounded-3xl bg-white border border-[#E5E5EA] text-[#86868B] text-xs shadow-sm">
                You have not blocked any users.
              </div>
            )}
          </div>
        )}
      </main>
    </AppShell>
  );
}
