from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from history.models import WatchHistory, ListeningHistory, RoomSessionHistory
from history.serializers import (
    WatchHistorySerializer,
    ListeningHistorySerializer,
    RoomSessionHistorySerializer,
)


class WatchHistoryListView(APIView):
    """
    GET /api/v1/history/watch/  – List user's watch history
    POST /api/v1/history/watch/ – Record or update watch progress
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        limit = int(request.query_params.get('limit', 50))
        status_filter = request.query_params.get('status')
        qs = WatchHistory.objects.filter(user=request.user)

        if status_filter:
            qs = qs.filter(status=status_filter)

        qs = qs.order_by('-last_watched_at')[:limit]
        serializer = WatchHistorySerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        content_id = str(request.data.get('content_id', '')).strip()
        content_type = request.data.get('content_type', 'movie')
        content_title = request.data.get('content_title', 'Untitled Content')
        content_artwork_url = request.data.get('content_artwork_url', '')
        genres = request.data.get('genres', [])
        position_seconds = float(request.data.get('position_seconds', 0.0))
        duration_seconds = float(request.data.get('duration_seconds', 0.0))

        if not content_id:
            return Response({'error': 'content_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Get existing or create new
        item, created = WatchHistory.objects.get_or_create(
            user=request.user,
            content_type=content_type,
            content_id=content_id,
            defaults={
                'content_title': content_title,
                'content_artwork_url': content_artwork_url,
                'genres': genres,
                'started_at': timezone.now(),
            }
        )

        if not created:
            if content_title:
                item.content_title = content_title
            if content_artwork_url:
                item.content_artwork_url = content_artwork_url
            if genres:
                item.genres = genres

        item.update_progress(position_seconds=position_seconds, duration_seconds=duration_seconds)
        item.save()

        serializer = WatchHistorySerializer(item)
        return Response(serializer.data, status=status.HTTP_200_OK if not created else status.HTTP_201_CREATED)


class WatchHistoryDetailView(APIView):
    """
    DELETE /api/v1/history/watch/<uuid:item_id>/ – Delete single history entry
    """
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, item_id):
        deleted_count, _ = WatchHistory.objects.filter(id=item_id, user=request.user).delete()
        if deleted_count == 0:
            return Response({'error': 'Item not found in your watch history.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({'detail': 'Item removed from watch history.'}, status=status.HTTP_200_OK)


class WatchHistoryClearView(APIView):
    """
    POST /api/v1/history/watch/clear/ – Clear all watch history for user
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        count, _ = WatchHistory.objects.filter(user=request.user).delete()
        return Response({'detail': f'Cleared {count} items from watch history.'}, status=status.HTTP_200_OK)


class ListeningHistoryListView(APIView):
    """
    GET /api/v1/history/listening/ – List user's listening history
    POST /api/v1/history/listening/ – Record listening item
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        limit = int(request.query_params.get('limit', 50))
        qs = ListeningHistory.objects.filter(user=request.user).order_by('-last_played_at')[:limit]
        serializer = ListeningHistorySerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        track_mbid = request.data.get('track_mbid', '')
        track_title = request.data.get('track_title', '')
        artist_name = request.data.get('artist_name', '')
        album_title = request.data.get('album_title', '')
        artwork_url = request.data.get('artwork_url', '')
        duration_listened = float(request.data.get('duration_listened', 0.0))
        track_duration = float(request.data.get('track_duration', 0.0))

        if not track_title or not artist_name:
            return Response({'error': 'track_title and artist_name are required.'}, status=status.HTTP_400_BAD_REQUEST)

        item = ListeningHistory.objects.create(
            user=request.user,
            track_mbid=track_mbid,
            track_title=track_title,
            artist_name=artist_name,
            album_title=album_title,
            artwork_url=artwork_url,
            started_at=timezone.now(),
        )
        item.record_listen_time(duration_listened, track_duration=track_duration)
        item.save()

        serializer = ListeningHistorySerializer(item)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class RoomSessionHistoryListView(APIView):
    """
    GET /api/v1/history/rooms/ – List user's completed room sessions
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        limit = int(request.query_params.get('limit', 50))
        qs = RoomSessionHistory.objects.filter(user=request.user).order_by('-started_at')[:limit]
        serializer = RoomSessionHistorySerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
