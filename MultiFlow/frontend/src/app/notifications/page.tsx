"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/navigation/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/store/authStore";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/lib/socialApi";
import { NotificationItem } from "@/types/social";
import {
  Bell,
  CheckCircle2,
  Users,
  Video,
  Radio,
  Clock,
  ArrowRight,
  Check,
  RefreshCw,
  Sparkles,
  Inbox,
} from "lucide-react";

export default function NotificationsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, initAuth } = useAuthStore();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?next=/notifications");
    }
  }, [authLoading, isAuthenticated, router]);

  const fetchNotifs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getNotifications();
      setNotifications(res.results || []);
      setUnreadCount(res.unread_count || 0);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifs();
    }
  }, [isAuthenticated, fetchNotifs]);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setActionLoading(true);
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    } finally {
      setActionLoading(false);
    }
  };

  const displayedNotifications =
    filter === "unread" ? notifications.filter((n) => !n.is_read) : notifications;

  const renderIcon = (verb: string) => {
    if (verb.includes("room_invitation")) {
      return <Video className="w-4 h-4 text-[#2964EE]" />;
    }
    if (verb.includes("friend")) {
      return <Users className="w-4 h-4 text-purple-600" />;
    }
    return <Bell className="w-4 h-4 text-[#8B91A3]" />;
  };

  const timeAgo = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
      if (diffSec < 60) return "Just now";
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
      return `${Math.floor(diffSec / 86400)}d ago`;
    } catch {
      return dateStr;
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 text-left">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E8EBF2] rounded-[28px] p-6 sm:p-7 shadow-[0_10px_30px_rgba(20,30,60,0.04)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] flex items-center justify-center text-[#2964EE]">
                <Bell className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#171923] tracking-tight">
                Notifications
              </h1>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#2964EE] text-white">
                  {unreadCount} new
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#8B91A3]">
              Stay informed on watch party invites, friend requests, and scheduled sessions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleMarkAllRead}
              disabled={actionLoading || unreadCount === 0}
              className="px-4 py-2 rounded-full border border-[#E8EBF2] bg-[#F8F9FD] hover:bg-[#EEF2FA] text-xs font-semibold text-[#171923] disabled:opacity-50 transition flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 text-[#2964EE]" />
              <span>Mark all as read</span>
            </button>
            <button
              onClick={fetchNotifs}
              disabled={loading}
              className="p-2 rounded-full border border-[#E8EBF2] bg-[#F8F9FD] hover:bg-[#EEF2FA] text-[#8B91A3] hover:text-[#171923] transition"
              title="Refresh notifications"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-[#E8EBF2] pb-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              filter === "all"
                ? "bg-[#2964EE] text-white shadow-sm"
                : "text-[#8B91A3] hover:text-[#171923] hover:bg-white"
            }`}
          >
            All Notifications ({notifications.length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              filter === "unread"
                ? "bg-[#2964EE] text-white shadow-sm"
                : "text-[#8B91A3] hover:text-[#171923] hover:bg-white"
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 bg-white/70 border border-[#E8EBF2] rounded-2xl animate-pulse"
                />
              ))}
            </div>
          ) : displayedNotifications.length === 0 ? (
            <div className="bg-white border border-[#E8EBF2] rounded-[28px] p-10 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-[#F8F9FD] flex items-center justify-center mx-auto text-[#8B91A3]">
                <Inbox className="w-6 h-6" />
              </div>
              <div className="text-base font-bold text-[#171923]">No notifications right now</div>
              <p className="text-xs text-[#8B91A3] max-w-sm mx-auto">
                {filter === "unread"
                  ? "You have caught up with all your updates."
                  : "When friends invite you to watch rooms or send requests, you'll see them here."}
              </p>
            </div>
          ) : (
            displayedNotifications.map((n) => {
              const token = n.data?.invitation_token;
              const roomId = n.data?.room_id;
              const joinHref = token
                ? `/invitations/${token}`
                : roomId
                ? `/rooms/${roomId}`
                : n.verb.includes("friend")
                ? "/friends"
                : null;

              return (
                <div
                  key={n.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                    n.is_read
                      ? "bg-white/80 border-[#E8EBF2] hover:bg-white"
                      : "bg-white border-[#2964EE]/30 shadow-sm shadow-[#2964EE]/5 ring-1 ring-[#2964EE]/10"
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="relative shrink-0 mt-0.5">
                      <Avatar
                        name={n.actor?.full_name || n.actor?.username || "MovieFlow"}
                        size="md"
                        src={n.actor?.avatar_url}
                      />
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white border border-[#E8EBF2] flex items-center justify-center shadow-xs">
                        {renderIcon(n.verb)}
                      </div>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#171923] truncate">
                          {n.title}
                        </span>
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-[#2964EE] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#8B91A3] leading-relaxed line-clamp-2">
                        {n.message}
                      </p>
                      <div className="text-[10px] text-[#8B91A3] font-medium flex items-center gap-1.5 pt-0.5">
                        <Clock className="w-3 h-3 opacity-60" />
                        <span>{timeAgo(n.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {joinHref && (
                      <Link
                        href={joinHref}
                        onClick={() => handleMarkRead(n.id)}
                        className="px-3.5 py-1.5 rounded-full bg-[#2964EE] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 transition"
                      >
                        <span>{token ? "View Invitation" : "Open"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                    {!n.is_read && (
                      <button
                        onClick={() => handleMarkRead(n.id)}
                        className="p-1.5 rounded-full hover:bg-[#F8F9FD] border border-[#E8EBF2] text-[#8B91A3] hover:text-[#171923] text-xs transition"
                        title="Mark as read"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
