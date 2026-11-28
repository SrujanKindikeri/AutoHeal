"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/navigation/AppShell";
import {
  getIncomingRequests,
  getOutgoingRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
} from "@/lib/socialApi";
import { FriendRequest } from "@/types/social";
import {
  UserPlus,
  Users,
  UserSearch,
  Inbox,
  Send,
  Check,
  X,
  Clock,
  AlertCircle,
  Sparkles,
  Copy,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

export default function FriendRequestsPage() {
  const router = useRouter();
  const { user: currentUser, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();

  const [activeSubTab, setActiveSubTab] = useState<"received" | "sent">("received");
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Toast / Feedback message
  const [toast, setToast] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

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
      router.push("/login?redirect=/friends/requests");
    }
  }, [authLoading, isAuthenticated, router]);

  // Load incoming & outgoing requests
  const loadRequests = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [incoming, outgoing] = await Promise.all([
        getIncomingRequests(),
        getOutgoingRequests(),
      ]);
      setIncomingRequests(incoming);
      setOutgoingRequests(outgoing);
    } catch (err: any) {
      showToast(err.message || "Failed to load requests", "error");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    if (isAuthenticated) {
      loadRequests();
    }
  }, [isAuthenticated, loadRequests]);

  const handleCopyId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Actions
  const handleAccept = async (requestId: string, senderName: string) => {
    try {
      await acceptFriendRequest(requestId);
      showToast(`You are now friends with ${senderName}!`, "success");
      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err: any) {
      showToast(err.message || "Failed to accept friend request", "error");
    }
  };

  const handleDecline = async (requestId: string) => {
    try {
      await rejectFriendRequest(requestId);
      showToast("Friend request declined", "info");
      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err: any) {
      showToast(err.message || "Failed to decline friend request", "error");
    }
  };

  const handleCancel = async (requestId: string) => {
    try {
      await cancelFriendRequest(requestId);
      showToast("Friend request canceled", "info");
      setOutgoingRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err: any) {
      showToast(err.message || "Failed to cancel friend request", "error");
    }
  };

  const formatTimestamp = (isoString?: string) => {
    if (!isoString) return "";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    } catch {
      return "";
    }
  };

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
              <span className="text-[#2964EE]">Requests</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#171923]">
              Friend Requests
            </h1>
            <p className="text-sm text-[#8B91A3]">
              Review incoming friend invitations and manage sent requests.
            </p>
          </div>

          {/* Action buttons / Refresh */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadRequests}
              disabled={loading}
              title="Refresh requests"
              className="p-2.5 rounded-2xl bg-white hover:bg-[#F2F4FC] border border-[#E8EBF2] text-[#8B91A3] hover:text-[#171923] transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <Link
              href="/friends"
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-[#F2F4FC] border border-[#E8EBF2] text-xs font-semibold text-[#171923] transition shadow-xs"
            >
              <Users className="w-4 h-4 text-[#2964EE]" />
              <span>Accepted Friends</span>
            </Link>
            <Link
              href="/friends/find"
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold transition shadow-md shadow-blue-500/20"
            >
              <UserSearch className="w-4 h-4" />
              <span>Find Friends</span>
            </Link>
          </div>
        </div>

        {/* Tab Switcher (Received vs Sent) */}
        <div className="flex items-center gap-2 border-b border-[#E8EBF2] pb-3">
          <button
            type="button"
            onClick={() => setActiveSubTab("received")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === "received"
                ? "bg-[#2964EE] text-white shadow-md shadow-blue-500/20"
                : "bg-white hover:bg-[#F2F4FC] text-[#8B91A3] hover:text-[#171923] border border-[#E8EBF2]"
            }`}
          >
            <Inbox className="w-4 h-4" />
            <span>Received Requests</span>
            {incomingRequests.length > 0 && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                  activeSubTab === "received" ? "bg-white/20 text-white" : "bg-rose-500 text-white"
                }`}
              >
                {incomingRequests.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("sent")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === "sent"
                ? "bg-[#2964EE] text-white shadow-md shadow-blue-500/20"
                : "bg-white hover:bg-[#F2F4FC] text-[#8B91A3] hover:text-[#171923] border border-[#E8EBF2]"
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Sent Requests</span>
            {outgoingRequests.length > 0 && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                  activeSubTab === "sent" ? "bg-white/20 text-white" : "bg-[#F2F4FC] text-[#8B91A3]"
                }`}
              >
                {outgoingRequests.length}
              </span>
            )}
          </button>
        </div>

        {/* Tab Content */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-32 rounded-3xl bg-white border border-[#E8EBF2] animate-pulse" />
            ))}
          </div>
        ) : activeSubTab === "received" ? (
          incomingRequests.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {incomingRequests.map((req) => {
                const sender = req.sender;
                return (
                  <div
                    key={req.id}
                    className="p-5 rounded-3xl bg-white border border-[#E8EBF2] shadow-xs hover:border-[#2964EE]/30 transition flex flex-col justify-between space-y-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {/* Avatar */}
                      <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#2964EE] to-[#8B5CF6] flex items-center justify-center text-lg font-bold text-white shadow-sm shrink-0 overflow-hidden">
                        {sender.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={sender.avatar_url}
                            alt={sender.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (sender.full_name || sender.username).charAt(0).toUpperCase()
                        )}
                      </div>

                      <div className="space-y-1 min-w-0 text-left">
                        <div className="text-sm font-bold text-[#171923] truncate">
                          {sender.full_name || sender.username}
                        </div>
                        <div className="text-xs text-[#2964EE] font-medium">@{sender.username}</div>
                        <button
                          type="button"
                          onClick={() => handleCopyId(sender.movieflow_id)}
                          className="flex items-center gap-1 text-[11px] font-mono text-[#8B91A3] hover:text-[#171923] bg-[#F8F9FD] px-2 py-0.5 rounded-full border border-[#E8EBF2] transition"
                        >
                          <span>{sender.movieflow_id}</span>
                          {copiedId === sender.movieflow_id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#E8EBF2]">
                      <span className="text-[11px] text-[#8B91A3] flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatTimestamp(req.created_at)}</span>
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDecline(req.id)}
                          className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#F2F4FC] hover:bg-[#E8EBF2] text-[#171923] transition cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAccept(req.id, sender.full_name || sender.username)}
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2964EE] hover:bg-[#1D4ED8] text-white shadow-md shadow-blue-500/20 transition cursor-pointer"
                        >
                          Accept
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-20 text-center space-y-4 rounded-3xl bg-white border border-[#E8EBF2] p-8">
              <div className="w-14 h-14 rounded-full bg-[#F2F4FC] text-[#8B91A3] flex items-center justify-center mx-auto">
                <Inbox className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#171923]">No Pending Friend Requests</h3>
                <p className="text-xs text-[#8B91A3] max-w-sm mx-auto">
                  When other MovieFlow members send you friend invitations, they will appear here for you to accept or decline.
                </p>
              </div>
            </div>
          )
        ) : outgoingRequests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {outgoingRequests.map((req) => {
              const recipient = req.recipient;
              return (
                <div
                  key={req.id}
                  className="p-5 rounded-3xl bg-white border border-[#E8EBF2] shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Avatar */}
                    <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#2964EE] to-[#8B5CF6] flex items-center justify-center text-lg font-bold text-white shadow-sm shrink-0 overflow-hidden">
                      {recipient.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={recipient.avatar_url}
                          alt={recipient.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        (recipient.full_name || recipient.username).charAt(0).toUpperCase()
                      )}
                    </div>

                    <div className="space-y-1 min-w-0 text-left">
                      <div className="text-sm font-bold text-[#171923] truncate">
                        {recipient.full_name || recipient.username}
                      </div>
                      <div className="text-xs text-[#2964EE] font-medium">@{recipient.username}</div>
                      <span className="inline-block text-[11px] font-mono text-[#8B91A3] bg-[#F8F9FD] px-2 py-0.5 rounded-full border border-[#E8EBF2]">
                        {recipient.movieflow_id}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#E8EBF2]">
                    <span className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>Pending response</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCancel(req.id)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
                    >
                      Cancel Request
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-20 text-center space-y-4 rounded-3xl bg-white border border-[#E8EBF2] p-8">
            <div className="w-14 h-14 rounded-full bg-[#F2F4FC] text-[#8B91A3] flex items-center justify-center mx-auto">
              <Send className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#171923]">No Sent Requests</h3>
              <p className="text-xs text-[#8B91A3] max-w-sm mx-auto">
                You have no outgoing friend requests pending response. Use &ldquo;Find Friends&rdquo; to connect with members.
              </p>
            </div>
            <Link
              href="/friends/find"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-blue-500/20 transition"
            >
              <UserSearch className="w-4 h-4" />
              <span>Find Friends</span>
            </Link>
          </div>
        )}
      </main>
    </AppShell>
  );
}

