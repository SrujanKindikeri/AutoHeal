"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { logoutUser } from "@/lib/authApi";
import { Drawer } from "@/components/ui/Drawer";
import { Avatar } from "@/components/ui/Avatar";
import {
  Compass,
  Film,
  Music,
  Users,
  UserSearch,
  UserPlus,
  Globe,
  Menu,
  Video,
  Radio,
  Bookmark,
  Bell,
  Settings,
  LogOut,
  ChevronRight,
  Copy,
  Check,
  Home,
  Flame,
  Clock,
  History,
  Heart,
  User as UserIcon,
  Activity,
  Plus,
} from "lucide-react";

export interface MobileNavigationProps {
  pendingRequestCount?: number;
  unreadNotificationCount?: number;
  onOpenNotifications?: () => void;
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({
  pendingRequestCount = 0,
  unreadNotificationCount = 0,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyId = () => {
    if (user?.movieflow_id) {
      navigator.clipboard.writeText(user.movieflow_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSignOut = async () => {
    setDrawerOpen(false);
    try {
      await logoutUser();
    } catch {
      // Ignore
    }
    logout();
    router.push("/login");
  };

  const bottomNavItems = [
    { href: "/", label: "Home", icon: <Home className="w-5 h-5" /> },
    { href: "/movies", label: "Movies", icon: <Film className="w-5 h-5" /> },
    { href: "/music", label: "Music", icon: <Music className="w-5 h-5" /> },
    {
      href: "/together",
      label: "Together",
      icon: <Users className="w-5 h-5" />,
      badge: pendingRequestCount > 0 ? pendingRequestCount : undefined,
    },
  ];

  return (
    <>
      {/* Fixed Bottom Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t px-2 py-1.5 flex items-center justify-around select-none backdrop-blur-2xl bg-white/95 border-[#E8EBF2] shadow-[0_-4px_20px_rgba(20,30,60,0.05)]"
      >
        {bottomNavItems.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center p-2 min-h-[44px] min-w-[44px] rounded-2xl transition-all duration-200 ${isActive ? "text-[#2964EE]" : "text-[#8B91A3] hover:text-[#171923]"
                }`}
            >
              <div className="relative">
                {item.icon}
                {item.badge && (
                  <span className="absolute -top-1 -right-2 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-[#2964EE] text-white ring-2 ring-white">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold tracking-tight mt-1">
                {item.label}
              </span>
            </Link>
          );
        })}

        {/* Menu / More Trigger */}
        <button
          onClick={() => setDrawerOpen(true)}
          className={`relative flex flex-col items-center justify-center p-2 min-h-[44px] min-w-[44px] rounded-2xl transition-all duration-200 ${drawerOpen ? "text-[#2964EE]" : "text-[#8B91A3] hover:text-[#171923]"
            }`}
        >
          <div className="relative">
            <Menu className="w-5 h-5" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2964EE] ring-2 ring-white" />
            )}
          </div>
          <span className="text-[10px] font-semibold tracking-tight mt-1">Menu</span>
        </button>
      </nav>

      {/* Slide-over Drawer for All Navigation Destinations */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="MovieFlow Navigation"
        side="right"
      >
        <div className="space-y-6 text-left">
          {/* User Card if Authenticated */}
          {isAuthenticated && user ? (
            <div
              onClick={() => {
                setDrawerOpen(false);
                router.push("/profile");
              }}
              className="p-4 rounded-2xl bg-[#F6F8FD] border border-[#E8EBF2] flex items-center justify-between cursor-pointer hover:bg-[#EEF2FA] transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  name={user.full_name || user.username}
                  size="md"
                  src={user.profile?.avatar_url}
                />
                <div className="min-w-0 text-left">
                  <div className="text-sm font-bold text-[#171923] truncate">
                    {user.full_name || user.username}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyId();
                    }}
                    className="flex items-center gap-1.5 text-xs font-mono text-[#8B91A3] hover:text-[#171923]"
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
              <ChevronRight className="w-5 h-5 text-[#8B91A3]" />
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#F6F8FD] border border-[#E8EBF2] space-y-3">
              <div className="text-sm font-bold text-[#171923]">
                Welcome to MovieFlow
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="py-2.5 text-center rounded-xl bg-[#2964EE] text-white text-xs font-bold shadow-md shadow-blue-500/20"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setDrawerOpen(false)}
                  className="py-2.5 text-center rounded-xl bg-white text-[#171923] text-xs font-semibold border border-[#E8EBF2]"
                >
                  Register
                </Link>
              </div>
            </div>
          )}

          {/* 1. DISCOVER */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold text-[#8B91A3] tracking-wider px-1">
              Discover
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Home className="w-4 h-4 text-[#8B91A3]" />
                <span>Home Dashboard</span>
              </Link>
              <Link
                href="/movies"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/movies" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Film className="w-4 h-4 text-[#8B91A3]" />
                <span>Movies</span>
              </Link>
              <div className="pl-4 space-y-1 border-l border-[#E8EBF2] ml-4">
                <Link
                  href="/movies/my-uploads"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[11px] font-semibold text-[#8B91A3] hover:text-[#171923] hover:bg-[#F8F9FD]"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>My Uploads</span>
                </Link>
                <Link
                  href="/movies/upload"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[11px] font-semibold text-[#8B91A3] hover:text-[#171923] hover:bg-[#F8F9FD]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Upload Video</span>
                </Link>
              </div>

              <Link
                href="/music"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/music" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Music className="w-4 h-4 text-[#8B91A3]" />
                <span>Music</span>
              </Link>
              <div className="pl-4 space-y-1 border-l border-[#E8EBF2] ml-4">
                <Link
                  href="/music/my-uploads"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[11px] font-semibold text-[#8B91A3] hover:text-[#171923] hover:bg-[#F8F9FD]"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>My Uploads</span>
                </Link>
                <Link
                  href="/music/upload"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[11px] font-semibold text-[#8B91A3] hover:text-[#171923] hover:bg-[#F8F9FD]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Upload Music</span>
                </Link>
              </div>

              <Link
                href="/search"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/search" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Compass className="w-4 h-4 text-[#8B91A3]" />
                <span>Explore</span>
              </Link>
              <Link
                href="/movies/trending"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/movies/trending" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Flame className="w-4 h-4 text-[#8B91A3]" />
                <span>Trending</span>
              </Link>
            </div>
          </div>

          {/* 2. YOUR LIBRARY */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold text-[#8B91A3] tracking-wider px-1">
              Your Library
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Link
                href="/continue-watching"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/continue-watching" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Clock className="w-4 h-4 text-[#8B91A3]" />
                <span>Continue Watching</span>
              </Link>
              <Link
                href="/history"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/history" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <History className="w-4 h-4 text-[#8B91A3]" />
                <span>Watch History</span>
              </Link>
              <Link
                href="/watchlist"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/watchlist" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Bookmark className="w-4 h-4 text-[#8B91A3]" />
                <span>My Watchlist</span>
              </Link>
              <Link
                href="/library/favorites"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/library/favorites" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Heart className="w-4 h-4 text-[#8B91A3]" />
                <span>Favorites</span>
              </Link>
            </div>
          </div>

          {/* 3. TOGETHER */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold text-[#8B91A3] tracking-wider px-1">
              Together
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Link
                href="/together"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/together" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Users className="w-4 h-4 text-[#8B91A3]" />
                <span>Together Hub</span>
              </Link>
              <Link
                href="/together?tab=watch"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#171923] hover:bg-[#F8F9FD] pl-8"
              >
                <Video className="w-3.5 h-3.5 text-[#8B91A3]" />
                <span>Watch Together</span>
              </Link>
              <Link
                href="/together?tab=listen"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#171923] hover:bg-[#F8F9FD] pl-8"
              >
                <Radio className="w-3.5 h-3.5 text-[#8B91A3]" />
                <span>Listen Together</span>
              </Link>
              <Link
                href="/together?tab=activity"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-[#171923] hover:bg-[#F8F9FD] pl-8"
              >
                <div className="flex items-center gap-3">
                  <Activity className="w-3.5 h-3.5 text-[#8B91A3]" />
                  <span>Activity</span>
                </div>
              </Link>
            </div>
          </div>

          {/* 4. FRIENDS & COMMUNITY */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold text-[#8B91A3] tracking-wider px-1 flex items-center justify-between">
              <span>Friends & Community</span>
              {pendingRequestCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-[#2964EE] text-white">
                  {pendingRequestCount}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Link
                href="/friends"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/friends" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Users className="w-4 h-4 text-[#8B91A3]" />
                <span>Friends</span>
              </Link>
              <Link
                href="/friends/find"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/friends/find" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <UserSearch className="w-4 h-4 text-[#8B91A3]" />
                <span>Find Friends</span>
              </Link>
              <Link
                href="/friends/requests"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/friends/requests" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <UserPlus className="w-4 h-4 text-[#8B91A3]" />
                  <span>Friend Requests</span>
                </div>
                {pendingRequestCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2964EE] text-white">
                    {pendingRequestCount}
                  </span>
                )}
              </Link>
              <Link
                href="/community"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/community" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Globe className="w-4 h-4 text-[#8B91A3]" />
                <span>Community</span>
              </Link>
            </div>
          </div>

          {/* 5. ACCOUNT */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold text-[#8B91A3] tracking-wider px-1">
              Account
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Link
                href="/profile"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/profile" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <UserIcon className="w-4 h-4 text-[#8B91A3]" />
                <span>Profile</span>
              </Link>
              <Link
                href="/notifications"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname === "/notifications" ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-[#8B91A3]" />
                  <span>Notifications</span>
                </div>
                {unreadNotificationCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2964EE] text-white">
                    {unreadNotificationCount}
                  </span>
                )}
              </Link>
              <Link
                href="/settings"
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${pathname?.startsWith("/settings") ? "bg-[#EEF4FF] text-[#2964EE]" : "text-[#171923] hover:bg-[#F8F9FD]"
                  }`}
              >
                <Settings className="w-4 h-4 text-[#8B91A3]" />
                <span>Settings</span>
              </Link>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </Drawer>
    </>
  );
};
