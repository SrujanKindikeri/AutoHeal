"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuthStore } from "@/store/authStore";
import { getIncomingRequests, getNotifications, markAllNotificationsRead } from "@/lib/socialApi";
import { NotificationItem, FriendRequest } from "@/types/social";
import { DesktopSidebar } from "./DesktopSidebar";
import { MobileNavigation } from "./MobileNavigation";
import { AppHeader } from "./AppHeader";
import { Modal } from "@/components/ui/Modal";
import { fetchBackendHealth, SystemHealthResponse } from "@/lib/api";
import { Activity, Server, Database, Radio, CheckCircle2, AlertCircle } from "lucide-react";

export interface AppShellProps {
  children: React.ReactNode;
  hideNavigation?: boolean;
}

export const AppShell: React.FC<AppShellProps> = ({ children, hideNavigation = false }) => {
  const { isAuthenticated, initAuth } = useAuthStore();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [systemHealth, setSystemHealth] = useState<SystemHealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Load social counters
  const fetchSocialCounts = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [notifs, incoming] = await Promise.all([
        getNotifications().catch(() => ({ unread_count: 0, results: [] })),
        getIncomingRequests().catch(() => []),
      ]);
      setNotifications(notifs.results || []);
      setUnreadCount(notifs.unread_count || 0);
      setIncomingRequests(incoming || []);
    } catch {
      // Ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchSocialCounts();
      const interval = setInterval(fetchSocialCounts, 20000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, fetchSocialCounts]);

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // Ignore
    }
  };

  const handleOpenDiagnostics = async () => {
    setDiagnosticsOpen(true);
    setHealthLoading(true);
    try {
      const data = await fetchBackendHealth();
      setSystemHealth(data);
    } catch {
      // Ignore
    } finally {
      setHealthLoading(false);
    }
  };

  return (
    <div
      className={
        hideNavigation
          ? "h-[100dvh] w-[100vw] max-w-full overflow-hidden bg-[#0A0D14] text-white selection:bg-[#2964EE]/15 selection:text-[#2964EE]"
          : "min-h-screen flex bg-[#F2F4FC] text-[#171923] selection:bg-[#2964EE]/15 selection:text-[#2964EE]"
      }
    >
      {/* Desktop Sidebar */}
      {!hideNavigation && (
        <DesktopSidebar
          pendingRequestCount={incomingRequests.length}
          unreadNotificationCount={unreadCount}
          onOpenNotifications={() => {}}
        />
      )}

      {/* Content Wrapper */}
      <div
        className={
          hideNavigation
            ? "flex-1 flex flex-col min-w-0 h-full w-full"
            : "flex-1 flex flex-col md:pl-64 min-w-0"
        }
      >
        {!hideNavigation && (
          <AppHeader
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkAllRead={handleMarkAllRead}
            onOpenDiagnostics={handleOpenDiagnostics}
          />
        )}

        <main
          className={
            hideNavigation
              ? "flex-1 min-w-0 h-full overflow-hidden"
              : "flex-1 pb-24 md:pb-12 min-w-0"
          }
        >
          {children}
        </main>
      </div>

      {/* Mobile Navigation */}
      {!hideNavigation && (
        <MobileNavigation
          pendingRequestCount={incomingRequests.length}
          unreadNotificationCount={unreadCount}
        />
      )}

      {/* System Diagnostics Modal */}
      <Modal
        isOpen={diagnosticsOpen}
        onClose={() => setDiagnosticsOpen(false)}
        title="System Architecture & Diagnostics"
        description="Live operational telemetry of MovieFlow ASGI, database, and channel layers."
        size="md"
      >
        <div className="space-y-4 pt-2">
          {healthLoading ? (
            <div className="p-8 text-center text-body-sm text-[#8B91A3] animate-pulse">
              Probing system endpoints...
            </div>
          ) : systemHealth ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F6F8FD] border border-[#E8EBF2]">
                <div className="flex items-center gap-3">
                  <Server className="w-5 h-5 text-[#2964EE]" />
                  <div className="text-left">
                    <div className="text-body-sm font-semibold text-[#171923]">
                      Daphne ASGI Server
                    </div>
                    <div className="text-caption text-[#8B91A3]">
                      Django v{systemHealth.django_version} • Service: {systemHealth.service}
                    </div>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 text-caption font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {systemHealth.status.toUpperCase()}
                </span>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F6F8FD] border border-[#E8EBF2]">
                <div className="flex items-center gap-3">
                  <Database className="w-5 h-5 text-[#8B5CF6]" />
                  <div className="text-left">
                    <div className="text-body-sm font-semibold text-[#171923]">
                      Database Engine
                    </div>
                    <div className="text-caption text-[#8B91A3]">
                      Engine: {systemHealth.components?.database?.engine || "PostgreSQL/SQLite"}
                    </div>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 text-caption font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {systemHealth.components?.database?.status.toUpperCase() || "UP"}
                </span>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F6F8FD] border border-[#E8EBF2]">
                <div className="flex items-center gap-3">
                  <Radio className="w-5 h-5 text-pink-500" />
                  <div className="text-left">
                    <div className="text-body-sm font-semibold text-[#171923]">
                      Channel Layer
                    </div>
                    <div className="text-caption text-[#8B91A3]">
                      Layer: {systemHealth.components?.channels?.layer || "InMemory / Redis"}
                    </div>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 text-caption font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {systemHealth.components?.channels?.status.toUpperCase() || "UP"}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-body-sm text-red-600 flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>Failed to query backend health</span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
