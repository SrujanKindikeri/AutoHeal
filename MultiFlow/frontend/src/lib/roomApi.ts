import { apiRequest } from "./authApi";
import { API_BASE_URL } from "./api";

export type RoomType = "movie" | "music";
export type RoomStatus =
  | "draft"
  | "scheduled"
  | "waiting"
  | "live"
  | "ended"
  | "cancelled";
export type RoomContentType =
  | "movie"
  | "tv_show"
  | "track"
  | "album"
  | "playlist"
  | "personal_movie"
  | "personal_track"
  | "youtube";

export interface RoomParticipant {
  id: string;
  user: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  movieflow_id: string;
  role: "host" | "co_host" | "participant";
  status: string;
  joined_at: string | null;
  readiness_state: string;
  connection_status: string;
}

export interface Room {
  id: string;
  name: string;
  description: string;
  room_type: RoomType;
  content_type: RoomContentType;
  content_id: string;
  content_title: string;
  content_artwork_url: string;
  content_metadata: Record<string, unknown>;
  playback_provider: string;
  visibility: "public" | "private";
  status: RoomStatus;
  max_participants: number;
  host: string;
  host_username: string;
  participant_count: number;
  participants: RoomParticipant[];
  scheduled_start_time: string | null;
  actual_start_time: string | null;
  end_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateRoomInput {
  name: string;
  roomType: RoomType;
  /**
   * Media the room is bound to. Optional for empty rooms where content will be
   * added later by the host.
   */
  contentId?: string;
  contentType?: RoomContentType;
  contentTitle?: string;
  contentArtworkUrl?: string;
  playbackProvider?: string;
  description?: string;
  visibility?: "public" | "private";
  maxParticipants?: number;
  scheduledStartTime?: string;
}

export interface UpdateRoomInput {
  room_type?: "movie" | "music" | string;
  content_id?: string;
  content_type?: string;
  content_title?: string;
  content_artwork_url?: string;
  playback_provider?: string;
  title?: string;
  visibility?: "public" | "private";
}

// POST /api/v1/rooms/ — create a Watch (movie) or Listen (music) room.
// Can be created empty without selecting content upfront.
export async function createRoom(input: CreateRoomInput): Promise<Room> {
  let resolvedContentType = input.contentType || "";
  if (resolvedContentType === "movie") {
    resolvedContentType = "personal_movie";
  } else if (resolvedContentType === "track" || resolvedContentType === "song") {
    resolvedContentType = "personal_track";
  }

  let resolvedProvider = input.playbackProvider;
  if (resolvedProvider === undefined || resolvedProvider === null) {
    resolvedProvider = resolvedContentType ? "personal" : "";
  } else if (!resolvedContentType) {
    resolvedProvider = "";
  }

  return apiRequest<Room>("/api/v1/rooms/", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      room_type: input.roomType,
      content_type: resolvedContentType,
      content_id: input.contentId || "",
      content_title: input.contentTitle || "",
      content_artwork_url: input.contentArtworkUrl || "",
      playback_provider: resolvedProvider,
      description: input.description || "",
      visibility: input.visibility || "public",
      max_participants: input.maxParticipants ?? 10,
      scheduled_start_time: input.scheduledStartTime || null,
    }),
  });
}

// PATCH /api/v1/rooms/{roomId}/ — update room content or metadata
export async function updateRoom(
  roomId: string,
  data: UpdateRoomInput
): Promise<Room> {
  return apiRequest<Room>(`/api/v1/rooms/${encodeURIComponent(roomId)}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// GET /api/v1/rooms/discover/ — discover public rooms
export async function getDiscoverRooms(): Promise<{ rooms: Room[] }> {
  return apiRequest<{ rooms: Room[] }>("/api/v1/rooms/discover/");
}

// GET /api/v1/rooms/?scheduled=true — list scheduled rooms
export async function getScheduledRooms(): Promise<{ rooms: Room[] }> {
  return apiRequest<{ rooms: Room[] }>("/api/v1/rooms/?scheduled=true");
}

// POST /api/v1/rooms/{roomId}/invite/ — invite a friend by their user id.
export async function inviteToRoom(
  roomId: string,
  inviteeId: string
): Promise<{ id: string; token: string; status: string }> {
  return apiRequest(`/api/v1/rooms/${encodeURIComponent(roomId)}/invite/`, {
    method: "POST",
    body: JSON.stringify({ invitee_id: inviteeId }),
  });
}

// GET /api/v1/rooms/ — list rooms the authenticated user belongs to.
export async function getMyRooms(): Promise<{ rooms: Room[] }> {
  return apiRequest<{ rooms: Room[] }>("/api/v1/rooms/");
}

// GET /api/v1/rooms/{roomId}/ — room detail (participants must be able to view
// private rooms; anyone may view public rooms).
export async function getRoom(roomId: string): Promise<Room> {
  return apiRequest<Room>(`/api/v1/rooms/${encodeURIComponent(roomId)}/`);
}

export interface RoomMessagePayload {
  id: string | number;
  user_id?: string | number;
  sender_id?: string | number;
  username?: string;
  sender_username?: string;
  full_name?: string;
  sender_full_name?: string;
  avatar_url?: string;
  sender_avatar_url?: string;
  message?: string;
  content?: string;
  timestamp?: string;
  created_at?: string;
}

// GET /api/v1/rooms/{roomId}/messages/ — load room chat history
export async function getRoomMessages(roomId: string): Promise<{ messages: any[] }> {
  return apiRequest<{ messages: any[] }>(`/api/v1/rooms/${encodeURIComponent(roomId)}/messages/`);
}

// POST /api/v1/rooms/{roomId}/messages/ — post a persistent chat message
export async function sendRoomMessage(roomId: string, message: string): Promise<{ message: RoomMessagePayload }> {
  return apiRequest<{ message: RoomMessagePayload }>(`/api/v1/rooms/${encodeURIComponent(roomId)}/messages/`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

// POST /api/v1/rooms/{roomId}/join/ — join a room (no-op if already joined).
export async function joinRoom(roomId: string): Promise<Room> {
  return apiRequest<Room>(`/api/v1/rooms/${encodeURIComponent(roomId)}/join/`, {
    method: "POST",
  });
}

// POST /api/v1/rooms/{roomId}/leave/ — leave a room.
export async function leaveRoom(
  roomId: string
): Promise<{ detail: string }> {
  return apiRequest<{ detail: string }>(
    `/api/v1/rooms/${encodeURIComponent(roomId)}/leave/`,
    { method: "POST" }
  );
}

// POST /api/v1/rooms/{roomId}/end/ — end a room session (host only).
export async function endRoom(
  roomId: string
): Promise<{ detail: string; room?: Room }> {
  return apiRequest<{ detail: string; room?: Room }>(
    `/api/v1/rooms/${encodeURIComponent(roomId)}/end/`,
    { method: "POST" }
  );
}

// DELETE /api/v1/rooms/{roomId}/ — permanently delete a room (host only).
export async function deleteRoom(
  roomId: string
): Promise<{ detail: string }> {
  return apiRequest<{ detail: string }>(
    `/api/v1/rooms/${encodeURIComponent(roomId)}/`,
    { method: "DELETE" }
  );
}

/**
 * Absolute URL of the authenticated streaming endpoint for a personal upload
 * bound to a room. The <video>/<audio> element cannot send a Bearer header, so
 * callers fetch this URL with the Authorization header and play the resulting
 * Blob URL (the backend authorizes the request via room participation).
 */
export function personalStreamUrl(
  contentType: RoomContentType | string,
  contentId: string,
  roomType?: "movie" | "music"
): string {
  if (!contentId) return "";
  if (
    contentType === "personal_movie" ||
    contentType === "movie" ||
    contentType === "video" ||
    contentType === "tv_show" ||
    (contentType === "personal" && roomType === "movie")
  ) {
    return `${API_BASE_URL}/api/v1/library/uploads/movies/${encodeURIComponent(
      contentId
    )}/stream/`;
  }
  if (
    contentType === "personal_track" ||
    contentType === "track" ||
    contentType === "music" ||
    contentType === "audio" ||
    contentType === "library" ||
    contentType === "personal" ||
    (contentType === "personal" && roomType === "music")
  ) {
    return `${API_BASE_URL}/api/v1/library/uploads/tracks/${encodeURIComponent(
      contentId
    )}/stream/`;
  }
  return "";
}
