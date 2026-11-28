from rest_framework import serializers
from history.models import WatchHistory, ListeningHistory, RoomSessionHistory

class WatchHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = WatchHistory
        fields = [
            'id',
            'content_type',
            'content_id',
            'content_title',
            'content_artwork_url',
            'genres',
            'series_id',
            'series_title',
            'season_number',
            'episode_number',
            'episode_title',
            'provider_id',
            'current_position_seconds',
            'duration_seconds',
            'completion_percentage',
            'status',
            'started_at',
            'last_watched_at',
            'completed_at',
        ]
        read_only_fields = ['id', 'started_at', 'last_watched_at', 'completed_at']


class ListeningHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ListeningHistory
        fields = [
            'id',
            'track_mbid',
            'track_title',
            'artist_name',
            'album_title',
            'artwork_url',
            'genres',
            'listening_duration_seconds',
            'playback_position_seconds',
            'track_duration_seconds',
            'completion_status',
            'started_at',
            'last_played_at',
        ]
        read_only_fields = ['id', 'started_at', 'last_played_at']


class RoomSessionHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomSessionHistory
        fields = [
            'id',
            'room_name',
            'room_type',
            'content_type',
            'content_id',
            'content_title',
            'content_artwork_url',
            'provider_name',
            'started_at',
            'ended_at',
            'duration_seconds',
            'participant_count',
        ]
        read_only_fields = ['id', 'started_at']
