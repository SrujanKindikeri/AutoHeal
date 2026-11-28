import logging
from django.db.models import Q
from django.contrib.auth import get_user_model
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response

from library.models import UserMovie, UserTrack
from rooms.models import Room, RoomParticipant

User = get_user_model()
logger = logging.getLogger(__name__)

class CommunityOverviewView(APIView):
    """
    GET /api/v1/community/overview/
    Returns real community discovery data:
    - Public uploaded movies
    - Public uploaded music tracks
    - Public active Watch & Listen Together rooms
    - Featured community creators
    - Real public activity feed
    Strictly filters out any private or friends-only content.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        # 1. Public Movies (Real uploaded movies marked as public)
        movies_qs = UserMovie.objects.filter(
            visibility=UserMovie.VISIBILITY_PUBLIC,
            processing_status=UserMovie.STATUS_READY
        ).select_related('owner', 'owner__profile').order_by('-created_at')[:12]

        public_movies = []
        for m in movies_qs:
            profile = getattr(m.owner, 'profile', None)
            poster_url = ""
            if m.poster:
                try:
                    poster_url = m.poster.url
                except Exception:
                    poster_url = ""
            public_movies.append({
                "id": str(m.id),
                "title": m.title,
                "description": m.description,
                "genre": m.get_genre_display() if hasattr(m, 'get_genre_display') else m.genre,
                "poster_url": poster_url,
                "stream_url": f"/api/v1/library/uploads/movies/{m.id}/stream/",
                "release_year": m.release_year,
                "owner_username": m.owner.username,
                "owner_full_name": m.owner.full_name or m.owner.username,
                "owner_avatar": getattr(profile, 'avatar_url', '') or '',
                "owner_movieflow_id": getattr(m.owner, 'movieflow_id', ''),
                "created_at": m.created_at.isoformat() if m.created_at else None,
            })

        # 2. Public Music Tracks (Real uploaded tracks marked as public)
        tracks_qs = UserTrack.objects.filter(
            visibility=UserTrack.VISIBILITY_PUBLIC
        ).select_related('owner', 'owner__profile').order_by('-created_at')[:12]

        public_tracks = []
        for t in tracks_qs:
            profile = getattr(t.owner, 'profile', None)
            cover_url = ""
            if t.cover_image:
                try:
                    cover_url = t.cover_image.url
                except Exception:
                    cover_url = ""
            public_tracks.append({
                "id": str(t.id),
                "track_name": t.track_name,
                "artist": t.artist or t.owner.username,
                "album": t.album,
                "genre": t.get_genre_display() if hasattr(t, 'get_genre_display') else t.genre,
                "cover_url": cover_url,
                "stream_url": f"/api/v1/library/uploads/tracks/{t.id}/stream/",
                "duration_seconds": t.duration_seconds,
                "owner_username": t.owner.username,
                "owner_full_name": t.owner.full_name or t.owner.username,
                "owner_avatar": getattr(profile, 'avatar_url', '') or '',
                "owner_movieflow_id": getattr(t.owner, 'movieflow_id', ''),
                "created_at": t.created_at.isoformat() if t.created_at else None,
            })

        # 3. Active Public Watch & Listen Rooms
        rooms_qs = Room.objects.filter(
            visibility=Room.VISIBILITY_PUBLIC,
            status__in=[Room.STATUS_WAITING, Room.STATUS_LIVE]
        ).select_related('host', 'host__profile').order_by('-created_at')[:8]

        active_rooms = []
        for r in rooms_qs:
            profile = getattr(r.host, 'profile', None)
            p_count = RoomParticipant.objects.filter(
                room=r,
                status=RoomParticipant.STATUS_JOINED
            ).count()
            active_rooms.append({
                "id": str(r.id),
                "name": r.name,
                "room_type": r.room_type,
                "status": r.status,
                "content_title": r.content_title or "Untitled Stream",
                "content_artwork_url": r.content_artwork_url or "",
                "playback_provider": r.playback_provider,
                "host_username": r.host.username,
                "host_full_name": r.host.full_name or r.host.username,
                "host_avatar": getattr(profile, 'avatar_url', '') or '',
                "host_movieflow_id": getattr(r.host, 'movieflow_id', ''),
                "participant_count": p_count,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            })

        # 4. Featured Community Creators (Users with public uploads or active accounts)
        creator_users = User.objects.filter(
            Q(uploaded_movies__visibility=UserMovie.VISIBILITY_PUBLIC) |
            Q(uploaded_tracks__visibility=UserTrack.VISIBILITY_PUBLIC)
        ).distinct().select_related('profile')[:8]

        # Fallback to active users if there are few uploads yet
        if creator_users.count() < 4:
            creator_users = User.objects.filter(is_active=True).select_related('profile').order_by('-created_at')[:8]

        featured_creators = []
        for u in creator_users:
            profile = getattr(u, 'profile', None)
            movie_count = u.uploaded_movies.filter(visibility=UserMovie.VISIBILITY_PUBLIC).count()
            track_count = u.uploaded_tracks.filter(visibility=UserTrack.VISIBILITY_PUBLIC).count()
            featured_creators.append({
                "id": str(u.id),
                "username": u.username,
                "full_name": u.full_name or u.username,
                "avatar_url": getattr(profile, 'avatar_url', '') or '',
                "movieflow_id": getattr(u, 'movieflow_id', ''),
                "bio": getattr(profile, 'bio', '') or 'MovieFlow Community Member',
                "movie_count": movie_count,
                "track_count": track_count,
            })

        # 5. Public Community Activity Feed
        activity_items = []
        for m in public_movies[:4]:
            activity_items.append({
                "id": f"movie-{m['id']}",
                "type": "movie_published",
                "title": f"published a movie: {m['title']}",
                "actor_name": m["owner_full_name"],
                "actor_username": m["owner_username"],
                "actor_avatar": m["owner_avatar"],
                "actor_movieflow_id": m["owner_movieflow_id"],
                "timestamp": m["created_at"],
                "target_title": m["title"],
                "target_link": "/movies",
            })

        for t in public_tracks[:4]:
            activity_items.append({
                "id": f"track-{t['id']}",
                "type": "track_published",
                "title": f"published a track: {t['track_name']}",
                "actor_name": t["owner_full_name"],
                "actor_username": t["owner_username"],
                "actor_avatar": t["owner_avatar"],
                "actor_movieflow_id": t["owner_movieflow_id"],
                "timestamp": t["created_at"],
                "target_title": t["track_name"],
                "target_link": "/music",
            })

        for r in active_rooms[:4]:
            activity_items.append({
                "id": f"room-{r['id']}",
                "type": "room_opened",
                "title": f"started a public {r['room_type']} room: {r['name']}",
                "actor_name": r["host_full_name"],
                "actor_username": r["host_username"],
                "actor_avatar": r["host_avatar"],
                "actor_movieflow_id": r["host_movieflow_id"],
                "timestamp": r["created_at"],
                "target_title": r["name"],
                "target_link": f"/rooms/{r['id']}" if r['room_type'] == 'movie' else f"/music-rooms/{r['id']}",
            })

        # Sort activity chronologically
        activity_items.sort(key=lambda x: x["timestamp"] or "", reverse=True)

        return Response({
            "public_movies": public_movies,
            "public_tracks": public_tracks,
            "active_rooms": active_rooms,
            "featured_creators": featured_creators,
            "activity_feed": activity_items,
        }, status=status.HTTP_200_OK)
