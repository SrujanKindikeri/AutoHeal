"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { logoutUser } from "@/lib/authApi";
import { NavigationItem } from "@/components/ui/NavigationItem";
import { Avatar } from "@/components/ui/Avatar";
import {
  Film,
  Home,
  Music,
  Compass,
  Flame,
  Clock,
  History,
  Bookmark,
  Heart,
  Users,
  UserSearch,
  UserPlus,
  Globe,
  Video,
  Radio,
  Activity,
  User as UserIcon,
  Bell,
  Settings,
  LogOut,
  ChevronRight,
  Copy,
  Check,
  Plus,
} from "lucide-react";

export interface DesktopSidebarProps {
  pendingRequestCount?: number;
  unreadNotificationCount?: number;
  onOpenNotifications?: () => void;
  className?: string;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  pendingRequestCount = 0,
  unreadNotificationCount = 0,
  className = "",
}) => {
  const pathname = usePathname();
  const [currentTab, setCurrentTab] = useState("");
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setCurrentTab(params.get("tab") || "");
    }
  }, [pathname]);
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [copied, setCopied] = useState(false);

  const handleCopyId = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (user?.movieflow_id) {
      navigator.clipboard.writeText(user.movieflow_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore
    }
    logout();
    router.push("/login");
  };

  return (
    <aside
      className={`fixed top-0 left-0 bottom-0 w-64 z-30 hidden md:flex flex-col justify-between p-4 overflow-y-auto no-scrollbar select-none bg-white/95 backdrop-blur-xl border-r border-[#E8EBF2] shadow-[4px_0_24px_rgba(20,30,60,0.03)] ${className}`}
    >
      <div className="space-y-5">
        {/* Brand Header */}
        <Link href="/" className="flex items-center gap-3 px-2 py-1.5 group">
          <div className="w-10 h-10 rounded-2xl bg-[#2964EE] flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform duration-200">
            <Film className="w-5 h-5 text-white" />
          </div>
          <div className="space-y-0.5 text-left">
            <div className="font-extrabold text-base text-[#171923] tracking-tight">
              MovieFlow
            </div>
            <div className="text-[10px] text-[#8B91A3] uppercase tracking-wider font-semibold">
              Social Entertainment
            </div>
          </div>
        </Link>

        {/* 1. DISCOVER */}
        <div className="space-y-0.5">
          <div className="px-3.5 pb-1 text-[10px] font-bold text-[#8B91A3] uppercase tracking-wider">
            Discover
          </div>
          <NavigationItem
            href="/"
            label="Home Dashboard"
            icon={<Home className="w-4 h-4" />}
            isActive={pathname === "/"}
          />
          <NavigationItem
            href="/movies"
            label="Movies"
            icon={<Film className="w-4 h-4" />}
            isActive={pathname === "/movies" || pathname === "/movies/trending" || pathname === "/movies/my-uploads" || pathname === "/movies/upload"}
          />
          <div className="pl-2 space-y-0.5 border-l border-[#E8EBF2] ml-4 my-0.5">
            <NavigationItem
              href="/movies"
              label="Discover Movies"
              icon={<Film className="w-3.5 h-3.5" />}
              isActive={pathname === "/movies"}
            />
            <NavigationItem
              href="/movies/trending"
              label="Trending"
              icon={<Flame className="w-3.5 h-3.5" />}
              isActive={pathname === "/movies/trending"}
            />
            <NavigationItem
              href="/movies/my-uploads"
              label="My Uploads"
              icon={<Video className="w-3.5 h-3.5" />}
              isActive={pathname === "/movies/my-uploads"}
            />
            <NavigationItem
              href="/movies/upload"
              label="Upload Video"
              icon={<Plus className="w-3.5 h-3.5" />}
              isActive={pathname === "/movies/upload"}
            />
          </div>

          <NavigationItem
            href="/music"
            label="Music"
            icon={<Music className="w-4 h-4" />}
            isActive={pathname === "/music" || pathname === "/music/trending" || pathname === "/music/my-uploads" || pathname === "/music/upload"}
          />
          <div className="pl-2 space-y-0.5 border-l border-[#E8EBF2] ml-4 my-0.5">
            <NavigationItem
              href="/music"
              label="Discover Music"
              icon={<Music className="w-3.5 h-3.5" />}
              isActive={pathname === "/music"}
            />
            <NavigationItem
              href="/music/trending"
              label="Trending"
              icon={<Flame className="w-3.5 h-3.5" />}
              isActive={pathname === "/music/trending"}
            />
            <NavigationItem
              href="/music/my-uploads"
              label="My Uploads"
              icon={<Radio className="w-3.5 h-3.5" />}
              isActive={pathname === "/music/my-uploads"}
            />
            <NavigationItem
              href="/music/upload"
              label="Upload Music"
              icon={<Plus className="w-3.5 h-3.5" />}
              isActive={pathname === "/music/upload"}
            />
          </div>

          <NavigationItem
            href="/search"
            label="Explore"
            icon={<Compass className="w-4 h-4" />}
            isActive={pathname === "/search" || pathname === "/explore"}
          />
        </div>

        {/* 2. YOUR LIBRARY */}
        <div className="space-y-0.5">
          <div className="px-3.5 pb-1 text-[10px] font-bold text-[#8B91A3] uppercase tracking-wider">
            Your Library
          </div>
          <NavigationItem
            href="/continue-watching"
            label="Continue Watching"
            icon={<Clock className="w-4 h-4" />}
            isActive={pathname === "/continue-watching"}
          />
          <NavigationItem
            href="/history"
            label="Watch History"
            icon={<History className="w-4 h-4" />}
            isActive={pathname === "/history"}
          />
          <NavigationItem
            href="/watchlist"
            label="My Watchlist"
            icon={<Bookmark className="w-4 h-4" />}
            isActive={pathname === "/watchlist"}
          />
          <NavigationItem
            href="/library/favorites"
            label="Favorites"
            icon={<Heart className="w-4 h-4" />}
            isActive={pathname === "/library/favorites"}
          />
        </div>

        {/* 3. TOGETHER (Unified Social Hub) */}
        <div className="space-y-0.5">
          <div className="px-3.5 pb-1 text-[10px] font-bold text-[#8B91A3] uppercase tracking-wider flex items-center justify-between">
            <span>Together</span>
            {pendingRequestCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#2964EE] animate-pulse" />
            )}
          </div>
          <NavigationItem
            href="/together"
            label="Together Hub"
            icon={<Users className="w-4 h-4" />}
            isActive={pathname === "/together" && !currentTab}
          />
          <div className="pl-2 space-y-0.5 border-l border-[#E8EBF2] ml-4 my-1">
            <NavigationItem
              href="/together?tab=watch"
              label="Watch Together"
              icon={<Video className="w-3.5 h-3.5" />}
              isActive={pathname === "/together" && currentTab === "watch"}
            />
            <NavigationItem
              href="/together?tab=listen"
              label="Listen Together"
              icon={<Radio className="w-3.5 h-3.5" />}
              isActive={pathname === "/together" && currentTab === "listen"}
            />
            <NavigationItem
              href="/together?tab=activity"
              label="Active Rooms"
              icon={<Activity className="w-3.5 h-3.5" />}
              isActive={pathname === "/together" && currentTab === "activity"}
            />
          </div>
        </div>

        {/* 4. FRIENDS & COMMUNITY */}
        <div className="space-y-0.5">
          <div className="px-3.5 pb-1 text-[10px] font-bold text-[#8B91A3] uppercase tracking-wider flex items-center justify-between">
            <span>Friends & Community</span>
            {pendingRequestCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#2964EE] animate-pulse" />
            )}
          </div>
          <NavigationItem
            href="/friends"
            label="Friends"
            icon={<Users className="w-4 h-4" />}
            isActive={pathname === "/friends"}
          />
          <NavigationItem
            href="/friends/find"
            label="Find Friends"
            icon={<UserSearch className="w-4 h-4" />}
            isActive={pathname === "/friends/find"}
          />
          <NavigationItem
            href="/friends/requests"
            label="Friend Requests"
            icon={<UserPlus className="w-4 h-4" />}
            isActive={pathname === "/friends/requests"}
            badge={pendingRequestCount > 0 ? pendingRequestCount : undefined}
          />
          <NavigationItem
            href="/community"
            label="Community"
            icon={<Globe className="w-4 h-4" />}
            isActive={pathname === "/community"}
          />
        </div>

        {/* 5. ACCOUNT */}
        <div className="space-y-0.5">
          <div className="px-3.5 pb-1 text-[10px] font-bold text-[#8B91A3] uppercase tracking-wider">
            Account
          </div>
          <NavigationItem
            href="/profile"
            label="Profile"
            icon={<UserIcon className="w-4 h-4" />}
            isActive={pathname === "/profile"}
          />
          <NavigationItem
            href="/notifications"
            label="Notifications"
            icon={<Bell className="w-4 h-4" />}
            isActive={pathname === "/notifications"}
            badge={unreadNotificationCount > 0 ? unreadNotificationCount : undefined}
          />
          <NavigationItem
            href="/settings"
            label="Settings"
            icon={<Settings className="w-4 h-4" />}
            isActive={pathname?.startsWith("/settings")}
          />
        </div>
      </div>

      {/* Bottom Identity Card / Auth state */}
      <div className="pt-3 border-t border-[#E8EBF2] space-y-2">
        {isAuthenticated && user ? (
          <div className="space-y-2">
            <div
              onClick={() => router.push("/profile")}
              className="p-3 rounded-2xl bg-[#F6F8FD] hover:bg-[#EEF2FA] border border-[#E8EBF2] transition-colors cursor-pointer group flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar
                  name={user.full_name || user.username}
                  size="sm"
                  src={user.profile?.avatar_url}
                />
                <div className="min-w-0 text-left">
                  <div className="text-xs font-bold text-[#171923] truncate group-hover:text-[#2964EE] transition-colors">
                    {user.full_name || user.username}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    title="Click to copy MovieFlow ID"
                    className="flex items-center gap-1 text-[10px] font-mono text-[#8B91A3] hover:text-[#171923] transition"
                  >
                    <span>{user.movieflow_id}</span>
                    {copied ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-60" />
                    )}
                  </button>
                </div>
              </div>

              <ChevronRight className="w-3.5 h-3.5 text-[#8B91A3] group-hover:text-[#171923] transition-transform group-hover:translate-x-0.5" />
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-[#F6F8FD] border border-[#E8EBF2] space-y-2 text-left">
            <div className="text-xs font-bold text-[#171923]">
              Join MovieFlow
            </div>
            <p className="text-[11px] text-[#8B91A3] leading-relaxed">
              Sign in to save watchlists and join shared watch rooms.
            </p>
            <Link
              href="/login"
              className="block w-full py-2 text-center rounded-xl bg-[#2964EE] text-white text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-[#1D4ED8] transition"
            >
              Sign In
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
};
