import { apiRequest } from "./authApi";

export interface WatchHistoryItem {
  id: string;
  content_type: "movie" | "tv_show";
  content_id: string;
  content_title: string;
  content_artwork_url: string;
  genres: string[];
  series_id?: string;
  series_title?: string;
  season_number?: number | null;
  episode_number?: number | null;
  episode_title?: string;
  provider_id?: string;
  current_position_seconds: number;
  duration_seconds: number;
  completion_percentage: number;
  status: "not_started" | "in_progress" | "completed" | "abandoned";
  started_at: string;
  last_watched_at: string;
  completed_at?: string | null;
}

export interface ListeningHistoryItem {
  id: string;
  track_mbid: string;
  track_title: string;
  artist_name: string;
  album_title: string;
  artwork_url: string;
  genres: string[];
  listening_duration_seconds: number;
  playback_position_seconds: number;
  track_duration_seconds: number;
  completion_status: "started" | "meaningful_listen" | "completed" | "skipped";
  started_at: string;
  last_played_at: string;
}

export interface RoomSessionHistoryItem {
  id: string;
  room_name: string;
  room_type: "movie" | "music";
  content_type: string;
  content_id: string;
  content_title: string;
  content_artwork_url: string;
  provider_name?: string;
  started_at: string;
  ended_at?: string | null;
  duration_seconds: number;
  participant_count: number;
}

export async function getWatchHistory(params?: {
  limit?: number;
  status?: string;
}): Promise<WatchHistoryItem[]> {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", params.limit.toString());
  if (params?.status) query.set("status", params.status);
  const qStr = query.toString() ? `?${query.toString()}` : "";
  return apiRequest<WatchHistoryItem[]>(`/api/v1/history/watch/${qStr}`);
}

export async function updateWatchProgress(payload: {
  content_id: string;
  content_type?: "movie" | "tv_show";
  content_title?: string;
  content_artwork_url?: string;
  genres?: string[];
  position_seconds: number;
  duration_seconds: number;
}): Promise<WatchHistoryItem> {
  return apiRequest<WatchHistoryItem>("/api/v1/history/watch/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteWatchHistoryItem(itemId: string): Promise<{ detail: string }> {
  return apiRequest<{ detail: string }>(`/api/v1/history/watch/${encodeURIComponent(itemId)}/`, {
    method: "DELETE",
  });
}

export async function clearWatchHistory(): Promise<{ detail: string }> {
  return apiRequest<{ detail: string }>("/api/v1/history/watch/clear/", {
    method: "POST",
  });
}

export async function getListeningHistory(params?: {
  limit?: number;
}): Promise<ListeningHistoryItem[]> {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", params.limit.toString());
  const qStr = query.toString() ? `?${query.toString()}` : "";
  return apiRequest<ListeningHistoryItem[]>(`/api/v1/history/listening/${qStr}`);
}

export async function getRoomSessionHistory(params?: {
  limit?: number;
}): Promise<RoomSessionHistoryItem[]> {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", params.limit.toString());
  const qStr = query.toString() ? `?${query.toString()}` : "";
  return apiRequest<RoomSessionHistoryItem[]>(`/api/v1/history/rooms/${qStr}`);
}
