"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { NotificationItem } from "@/types/social";
import { Avatar } from "@/components/ui/Avatar";
import {
  Bell,
  Settings,
  User as UserIcon,
  LogOut,
  Activity,
  Film,
  Search,
  SlidersHorizontal,
  ChevronDown,
  X,
} from "lucide-react";

export interface AppHeaderProps {
  notifications?: NotificationItem[];
  unreadCount?: number;
  onMarkAllRead?: () => void;
  onOpenDiagnostics?: () => void;
  className?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  notifications = [],
  unreadCount = 0,
  onMarkAllRead,
  onOpenDiagnostics,
  className = "",
}) => {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [searchVal, setSearchVal] = useState("");
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);

  // Dynamic Greeting based on time
  const [timeGreeting, setTimeGreeting] = useState("Good evening");
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setTimeGreeting("Good morning");
    else if (hour < 18) setTimeGreeting("Good afternoon");
    else setTimeGreeting("Good evening");
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setFilterMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setFilterMenuOpen(false);
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchVal.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  const handleSignOut = () => {
    setUserMenuOpen(false);
    logout();
    router.push("/login");
  };

  return (
    <header
      className={`sticky top-0 z-30 min-h-[72px] bg-[#F2F4FC]/90 backdrop-blur-xl border-b border-[#E8EBF2] px-4 sm:px-8 py-3 flex items-center justify-between gap-4 select-none ${className}`}
    >
      {/* Left side: Personalized greeting or mobile brand */}
      <div className="flex items-center gap-3">
        {/* Mobile Brand Logo */}
        <Link
          href="/"
          className="shrink-0 flex items-center gap-2 md:hidden focus:outline-none"
          aria-label="MovieFlow home"
        >
          <span className="w-9 h-9 rounded-2xl bg-[#2964EE] flex items-center justify-center shadow-md shadow-blue-500/20">
            <Film className="w-4 h-4 text-white" />
          </span>
          <span className="font-bold text-base tracking-tight text-[#171923]">
            MovieFlow
          </span>
        </Link>

        {/* Desktop Greeting (Directly from LifeFlow screenshot) */}
        <div className="hidden md:block text-left">
          <h1 className="text-xl lg:text-2xl font-extrabold text-[#171923] tracking-tight">
            {isAuthenticated && user
              ? `${timeGreeting}, ${user.full_name || user.username} 👋`
              : "Good evening, MovieFlow 👋"}
          </h1>
          <p className="text-xs text-[#8B91A3] mt-0.5">
            Discover something great to watch tonight.
          </p>
        </div>
      </div>

      {/* Right side: Search, Filter, Notifications, Avatar */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative w-44 sm:w-64 lg:w-72">
          <Search className="w-4 h-4 text-[#8B91A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search movies, shows..."
            className="w-full pl-9 pr-8 py-2 rounded-full bg-white border border-[#E8EBF2] text-xs text-[#171923] placeholder:text-[#A0A5B5] shadow-sm focus:outline-none focus:border-[#2964EE] focus:ring-2 focus:ring-[#2964EE]/15 transition-all"
          />
          {searchVal && (
            <button
              type="button"
              onClick={() => setSearchVal("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B91A3] hover:text-[#171923]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* Filter Button */}
        <div ref={filterMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setFilterMenuOpen(!filterMenuOpen)}
            className="w-10 h-10 rounded-full bg-white border border-[#E8EBF2] shadow-sm flex items-center justify-center text-[#8B91A3] hover:text-[#171923] hover:border-[#D5DAE6] transition active:scale-95"
            aria-label="Filter media"
            title="Filter by Type"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          {filterMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-[#E8EBF2] shadow-lg p-2 z-50 animate-scale-in space-y-1">
              <div className="px-3 py-1 text-[10px] font-bold uppercase text-[#8B91A3]">Quick Filter</div>
              <button
                type="button"
                onClick={() => { setFilterMenuOpen(false); router.push("/movies"); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#171923] hover:bg-[#F4F6FC] transition text-left"
              >
                <Film className="w-3.5 h-3.5 text-[#2964EE]" />
                <span>All Movies</span>
              </button>
              <button
                type="button"
                onClick={() => { setFilterMenuOpen(false); router.push("/shows"); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#171923] hover:bg-[#F4F6FC] transition text-left"
              >
                <Film className="w-3.5 h-3.5 text-[#8B5CF6]" />
                <span>TV Series</span>
              </button>
              <button
                type="button"
                onClick={() => { setFilterMenuOpen(false); router.push("/movies/top-rated"); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#171923] hover:bg-[#F4F6FC] transition text-left"
              >
                <Film className="w-3.5 h-3.5 text-amber-500" />
                <span>Top Rated</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications Button */}
        {isAuthenticated && (
          <div className="relative">
            <button
              onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
              className="relative w-10 h-10 rounded-full bg-white border border-[#E8EBF2] shadow-sm flex items-center justify-center text-[#8B91A3] hover:text-[#171923] hover:border-[#D5DAE6] transition active:scale-95"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#2964EE] ring-2 ring-white" />
              )}
            </button>

            {notifDropdownOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-3xl bg-white border border-[#E8EBF2] shadow-xl p-4 z-50 animate-scale-in space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#E8EBF2]">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#171923]">
                    <Bell className="w-4 h-4 text-[#2964EE]" />
                    <span>Notifications</span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-blue-50 text-[#2964EE] text-[10px] font-mono">
                        {unreadCount}
                      </span>
                    )}
                  </div>

                  {unreadCount > 0 && onMarkAllRead && (
                    <button
                      onClick={() => {
                        onMarkAllRead();
                        setNotifDropdownOpen(false);
                      }}
                      className="text-[11px] text-[#8B91A3] hover:text-[#171923] transition"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-60 overflow-y-auto space-y-2 no-scrollbar">
                  {notifications.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#8B91A3]">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-2xl border text-left space-y-1 transition ${
                          n.is_read
                            ? "bg-[#FAFBFD] border-[#E8EBF2] text-[#8B91A3]"
                            : "bg-[#F4F6FC] border-[#D5DAE6] text-[#171923]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold truncate">
                            {n.title}
                          </span>
                          <span className="text-[10px] text-[#8B91A3] font-mono shrink-0">
                            {new Date(n.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8B91A3] line-clamp-2">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* User Avatar & Menu */}
        {isAuthenticated && user ? (
          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-1.5 p-0.5 rounded-full hover:ring-2 hover:ring-[#2964EE]/20 transition"
              aria-label="User menu"
              aria-expanded={userMenuOpen}
            >
              <Avatar
                name={user.full_name || user.username}
                size="sm"
                src={user.profile?.avatar_url}
              />
              <ChevronDown
                className={`w-3 h-3 text-[#8B91A3] transition-transform duration-200 hidden sm:block ${
                  userMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-3xl bg-white border border-[#E8EBF2] shadow-xl z-50 animate-scale-in overflow-hidden">
                <div
                  className="p-4 border-b border-[#E8EBF2] cursor-pointer hover:bg-[#FAFBFD] transition text-left"
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push("/profile");
                  }}
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={user.full_name || user.username}
                      size="md"
                      src={user.profile?.avatar_url}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#171923] truncate">
                        {user.full_name || user.username}
                      </div>
                      <div className="text-[11px] text-[#8B91A3] truncate">
                        {user.email}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => { setUserMenuOpen(false); router.push("/profile"); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#171923] hover:bg-[#F4F6FC] transition text-left"
                  >
                    <UserIcon className="w-4 h-4 text-[#8B91A3]" />
                    <span>My Profile</span>
                  </button>
                  <Link
                    href="/settings/account"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#171923] hover:bg-[#F4F6FC] transition"
                  >
                    <Settings className="w-4 h-4 text-[#8B91A3]" />
                    <span>Settings</span>
                  </Link>
                  {onOpenDiagnostics && (
                    <button
                      type="button"
                      onClick={() => { setUserMenuOpen(false); onOpenDiagnostics(); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#171923] hover:bg-[#F4F6FC] transition text-left"
                    >
                      <Activity className="w-4 h-4 text-[#2964EE]" />
                      <span>System Diagnostics</span>
                    </button>
                  )}
                  <div className="my-1 border-t border-[#E8EBF2]" />
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 transition text-left"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/login"
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2964EE] hover:bg-[#1D4ED8] text-white shadow-sm transition"
          >
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
};
