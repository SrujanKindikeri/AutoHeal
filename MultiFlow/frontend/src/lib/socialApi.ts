import { apiRequest } from "./authApi";
import {
  Friendship,
  FriendRequest,
  UserBlock,
  SocialUser,
  NotificationItem,
  PaginatedUsers,
} from "@/types/social";

// Friendships API
export async function getFriends(): Promise<Friendship[]> {
  return apiRequest<Friendship[]>("/api/v1/friends/");
}

export async function removeFriend(friendshipId: string): Promise<{ message: string }> {
  return apiRequest(`/api/v1/friends/${friendshipId}/`, {
    method: "DELETE",
  });
}

// Friend Requests API
export async function getIncomingRequests(): Promise<FriendRequest[]> {
  return apiRequest<FriendRequest[]>("/api/v1/friends/requests/incoming/");
}

export async function getOutgoingRequests(): Promise<FriendRequest[]> {
  return apiRequest<FriendRequest[]>("/api/v1/friends/requests/outgoing/");
}

export async function sendFriendRequest(target: string): Promise<{
  status: "pending" | "accepted_reciprocal";
  message: string;
  request_id?: string;
  friendship_id?: string;
}> {
  return apiRequest("/api/v1/friends/requests/", {
    method: "POST",
    body: JSON.stringify({ target }),
  });
}

export async function acceptFriendRequest(requestId: string): Promise<{
  message: string;
  friendship: Friendship;
}> {
  return apiRequest(`/api/v1/friends/requests/${requestId}/accept/`, {
    method: "POST",
  });
}

export async function rejectFriendRequest(requestId: string): Promise<{ message: string }> {
  return apiRequest(`/api/v1/friends/requests/${requestId}/reject/`, {
    method: "POST",
  });
}

export async function cancelFriendRequest(requestId: string): Promise<{ message: string }> {
  return apiRequest(`/api/v1/friends/requests/${requestId}/cancel/`, {
    method: "POST",
  });
}

// User Search & Discovery API
export async function searchSocialUsers(query: string, page = 1): Promise<PaginatedUsers> {
  return apiRequest<PaginatedUsers>(
    `/api/v1/users/search/?q=${encodeURIComponent(query)}&page=${page}`
  );
}

export async function getUserDetail(userId: string): Promise<SocialUser> {
  return apiRequest<SocialUser>(`/api/v1/users/${encodeURIComponent(userId)}/`);
}

// User Blocking API
export async function blockUser(userId: string, reason = ""): Promise<{ message: string }> {
  return apiRequest(`/api/v1/users/${encodeURIComponent(userId)}/block/`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function unblockUser(userId: string): Promise<{ message: string }> {
  return apiRequest(`/api/v1/users/${encodeURIComponent(userId)}/block/`, {
    method: "DELETE",
  });
}

export async function getBlockedUsers(): Promise<UserBlock[]> {
  return apiRequest<UserBlock[]>("/api/v1/users/blocked/");
}

// Notifications API
export async function getNotifications(): Promise<{
  unread_count: number;
  results: NotificationItem[];
}> {
  return apiRequest("/api/v1/notifications/");
}

// Community API
export interface CommunityOverview {
  public_movies: Array<{
    id: string;
    title: string;
    description: string;
    genre: string;
    poster_url: string;
    stream_url: string;
    release_year: number | null;
    owner_username: string;
    owner_full_name: string;
    owner_avatar: string;
    owner_movieflow_id: string;
    created_at: string;
  }>;
  public_tracks: Array<{
    id: string;
    track_name: string;
    artist: string;
    album: string;
    genre: string;
    cover_url: string;
    stream_url: string;
    duration_seconds: number | null;
    owner_username: string;
    owner_full_name: string;
    owner_avatar: string;
    owner_movieflow_id: string;
    created_at: string;
  }>;
  active_rooms: Array<{
    id: string;
    name: string;
    room_type: "movie" | "music";
    status: string;
    content_title: string;
    content_artwork_url: string;
    playback_provider: string;
    host_username: string;
    host_full_name: string;
    host_avatar: string;
    host_movieflow_id: string;
    participant_count: number;
    created_at: string;
  }>;
  featured_creators: Array<{
    id: string;
    username: string;
    full_name: string;
    avatar_url: string;
    movieflow_id: string;
    bio: string;
    movie_count: number;
    track_count: number;
  }>;
  activity_feed: Array<{
    id: string;
    type: string;
    title: string;
    actor_name: string;
    actor_username: string;
    actor_avatar: string;
    actor_movieflow_id: string;
    timestamp: string;
    target_title: string;
    target_link: string;
  }>;
}

export async function getCommunityOverview(): Promise<CommunityOverview> {
  return apiRequest<CommunityOverview>("/api/v1/community/overview/");
}


export async function markNotificationRead(notificationId: string): Promise<NotificationItem> {
  return apiRequest(`/api/v1/notifications/${notificationId}/read/`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsRead(): Promise<{ message: string }> {
  return apiRequest("/api/v1/notifications/read-all/", {
    method: "POST",
  });
}
