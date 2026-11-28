"""
Rooms REST API views.

Endpoints:
  POST   /api/v1/rooms/                        – create room
  GET    /api/v1/rooms/                        – list my rooms
  GET    /api/v1/rooms/discover/               – discoverable public rooms
  GET    /api/v1/rooms/<room_id>/              – room detail
  POST   /api/v1/rooms/<room_id>/join/         – join room
  POST   /api/v1/rooms/<room_id>/leave/        – leave room
  POST   /api/v1/rooms/<room_id>/end/          – end room (host only)
  POST   /api/v1/rooms/<room_id>/kick/         – kick participant (host only)
  POST   /api/v1/rooms/<room_id>/invite/       – create invitation
  GET    /api/v1/invitations/<token>/          – get invitation by token
  POST   /api/v1/invitations/<token>/accept/   – accept invitation
  POST   /api/v1/invitations/<token>/reject/   – reject invitation
"""
import hashlib
import secrets
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import IntegrityError, models
from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from rooms.models import Room, RoomParticipant, RoomInvitation
from rooms.permissions import IsHost
from rooms.serializers import (
    RoomSerializer,
    RoomCreateSerializer,
    RoomInvitationSerializer,
    RoomInvitationCreateSerializer,
)

User = get_user_model()


def _check_password(room: Room, plain: str) -> bool:
    if not room.password_hash:
        return True
    if not plain:
        return False
    try:
        _, salt, stored_hash = room.password_hash.split(':')
        candidate = hashlib.pbkdf2_hmac('sha256', plain.encode(), salt.encode(), 100000).hex()
        return candidate == stored_hash
    except Exception:
        return False


class RoomListCreateView(APIView):
    """List my rooms or create a new room."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        participations = RoomParticipant.objects.filter(
            user=request.user,
            status=RoomParticipant.STATUS_JOINED,
        ).select_related('room').values_list('room_id', flat=True)
        rooms = Room.objects.filter(id__in=participations).order_by('-created_at')
        serializer = RoomSerializer(rooms, many=True, context={'request': request})
        return Response({'rooms': serializer.data})

    def post(self, request):
        serializer = RoomCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        room = serializer.save(host=request.user)
        # Add creator as host participant
        RoomParticipant.objects.create(
            room=room,
            user=request.user,
            role=RoomParticipant.ROLE_HOST,
            status=RoomParticipant.STATUS_JOINED,
            joined_at=timezone.now(),
        )
        return Response(RoomSerializer(room, context={'request': request}).data,
                        status=status.HTTP_201_CREATED)


class RoomDiscoverView(APIView):
    """List public, live/waiting rooms."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        rooms = Room.objects.filter(
            visibility=Room.VISIBILITY_PUBLIC,
            status__in=[Room.STATUS_WAITING, Room.STATUS_LIVE],
        ).order_by('-created_at')[:50]
        serializer = RoomSerializer(rooms, many=True, context={'request': request})
        return Response({'rooms': serializer.data})


class RoomDetailView(APIView):
    """Retrieve, update, or delete room."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, room_id):
        try:
            room = Room.objects.prefetch_related('participants__user').get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)
        # Private rooms: host, participants, or invited users may view
        if room.visibility == Room.VISIBILITY_PRIVATE and room.host != request.user:
            is_participant = RoomParticipant.objects.filter(
                room=room, user=request.user,
                status=RoomParticipant.STATUS_JOINED,
            ).exists()
            if not is_participant:
                has_invite = RoomInvitation.objects.filter(
                    room=room,
                    status__in=[RoomInvitation.STATUS_PENDING, RoomInvitation.STATUS_ACCEPTED],
                ).filter(
                    models.Q(invitee=request.user) | models.Q(email=request.user.email)
                ).exists()
                if not has_invite:
                    return Response({'error': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

        # Validate that personal uploaded content still exists on server; clear orphan references if deleted
        if room.content_id:
            if room.room_type == Room.ROOM_TYPE_MUSIC and (room.playback_provider == 'personal' or room.content_type in ('personal_track', 'track', 'audio')):
                from library.models import UserTrack
                try:
                    if not UserTrack.objects.filter(id=room.content_id).exists():
                        room.content_id = ''
                        room.content_title = ''
                        room.content_artwork_url = ''
                        room.save(update_fields=['content_id', 'content_title', 'content_artwork_url'])
                except Exception:
                    pass
            elif room.room_type == Room.ROOM_TYPE_MOVIE and (room.playback_provider == 'personal' or room.content_type in ('personal_movie', 'movie', 'video')):
                from library.models import UserMovie
                try:
                    if not UserMovie.objects.filter(id=room.content_id).exists():
                        room.content_id = ''
                        room.content_title = ''
                        room.content_artwork_url = ''
                        room.save(update_fields=['content_id', 'content_title', 'content_artwork_url'])
                except Exception:
                    pass

        return Response(RoomSerializer(room, context={'request': request}).data)

    def patch(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        is_host = IsHost().has_object_permission(request, self, room)
        is_participant = RoomParticipant.objects.filter(
            room=room,
            user=request.user,
            status=RoomParticipant.STATUS_JOINED
        ).exists()

        if not is_host and not is_participant:
            return Response(
                {
                    'detail': 'You do not have permission to perform this action.',
                    'error': 'Only the room host or joined participants can update room details.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        allowed_fields = [
            'name', 'description', 'room_type', 'content_id', 'content_type',
            'content_title', 'content_artwork_url', 'playback_provider',
            'visibility', 'max_participants'
        ] if is_host else [
            'content_id', 'content_type', 'content_title',
            'content_artwork_url', 'playback_provider'
        ]
        updated_fields = []
        for field in allowed_fields:
            if field in request.data:
                setattr(room, field, request.data[field])
                updated_fields.append(field)

        if updated_fields:
            room.save(update_fields=updated_fields)

            from playback.models import RoomPlaybackState
            state, _ = RoomPlaybackState.objects.get_or_create(
                room=room,
                defaults={
                    'is_playing': False,
                    'position_seconds': 0.0,
                    'status': 'idle',
                    'version': 1,
                    'last_updated_at': timezone.now(),
                    'updated_by': request.user,
                }
            )
            state_updated = False
            if any(f in updated_fields for f in ('content_id', 'content_type', 'content_title', 'content_artwork_url', 'playback_provider')):
                state.current_content = {
                    'content_id': room.content_id,
                    'content_type': room.content_type,
                    'content_title': room.content_title,
                    'content_artwork_url': room.content_artwork_url,
                    'playback_provider': room.playback_provider,
                }
                state.position_seconds = 0.0
                state.status = 'playing' if state.is_playing else 'idle'
                state.version += 1
                state.last_updated_at = timezone.now()
                state.updated_by = request.user
                state.save(update_fields=['current_content', 'position_seconds', 'status', 'version', 'last_updated_at', 'updated_by'])
                state_updated = True

            try:
                from asgiref.sync import async_to_sync
                from channels.layers import get_channel_layer
                channel_layer = get_channel_layer()
                if channel_layer:
                    media_url = ""
                    if room.content_id:
                        if room.playback_provider in ('youtube', 'youtube-embed') or room.content_type == 'youtube':
                            media_url = f"https://www.youtube.com/watch?v={room.content_id}"
                        elif room.room_type == Room.ROOM_TYPE_MOVIE:
                            media_url = f"/api/v1/library/uploads/movies/{room.content_id}/stream/"
                        elif room.room_type == Room.ROOM_TYPE_MUSIC:
                            media_url = f"/api/v1/library/uploads/tracks/{room.content_id}/stream/"
                    async_to_sync(channel_layer.group_send)(
                        f"room_{room_id}",
                        {
                            "type": "room.content_changed",
                            "content_id": room.content_id,
                            "content_type": room.content_type,
                            "content_title": room.content_title,
                            "content_artwork_url": room.content_artwork_url,
                            "playback_provider": room.playback_provider,
                            "media_url": media_url,
                            "is_playing": state.is_playing,
                            "position": state.compute_current_position(),
                            "playback_version": state.version,
                            "playback_status": state.status,
                            "sender_id": str(request.user.id),
                            "room_id": str(room.id),
                            "server_time": timezone.now().isoformat(),
                        }
                    )
            except Exception:
                pass

        return Response(RoomSerializer(room, context={'request': request}).data)

    def delete(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        if room.host != request.user:
            return Response(
                {
                    'detail': 'You do not have permission to perform this action.',
                    'error': 'Only the room host can delete this room.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        # Broadcast realtime room.deleted event before deletion
        try:
            from asgiref.sync import async_to_sync
            from channels.layers import get_channel_layer
            channel_layer = get_channel_layer()
            if channel_layer:
                async_to_sync(channel_layer.group_send)(
                    f"room_{room_id}",
                    {
                        "type": "room.deleted",
                        "event": "room.deleted",
                        "room_id": str(room_id),
                        "deleted_by": request.user.username,
                    }
                )
        except Exception:
            pass

        # Safely remove room record. UserMovie and UserTrack uploads remain 100% untouched.
        room.delete()
        return Response({'detail': 'Room deleted successfully.'}, status=status.HTTP_200_OK)


class RoomJoinView(APIView):
    """Join a room."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        if room.status == Room.STATUS_ENDED:
            return Response({'error': 'Room has ended.'}, status=status.HTTP_410_GONE)

        # Capacity check
        current_count = RoomParticipant.objects.filter(
            room=room, status=RoomParticipant.STATUS_JOINED
        ).count()
        if current_count >= room.max_participants:
            return Response({'error': 'Room is full.'}, status=status.HTTP_409_CONFLICT)

        # Private room access: valid invite token OR matching password OR already a participant
        existing = RoomParticipant.objects.filter(room=room, user=request.user).first()
        if existing and existing.status == RoomParticipant.STATUS_JOINED:
            return Response(RoomSerializer(room, context={'request': request}).data)

        if room.visibility == Room.VISIBILITY_PRIVATE:
            invite_token = request.data.get('invite_token', '') or request.query_params.get('invite_token', '')
            password = request.data.get('password', '')
            granted = False

            # 1. Host is always granted access
            if room.host == request.user:
                granted = True

            # 2. Check if user has an existing invitation for this room (invitee FK or email match)
            if not granted:
                inv = RoomInvitation.objects.filter(
                    room=room,
                    status__in=[RoomInvitation.STATUS_PENDING, RoomInvitation.STATUS_ACCEPTED],
                ).filter(
                    Q(invitee=request.user) | Q(email=request.user.email)
                ).first()
                if inv:
                    granted = True
                    if inv.status == RoomInvitation.STATUS_PENDING:
                        inv.status = RoomInvitation.STATUS_ACCEPTED
                        inv.responded_at = timezone.now()
                        inv.save(update_fields=['status', 'responded_at'])

            # 3. Check invite token if provided
            if not granted and invite_token:
                try:
                    inv = RoomInvitation.objects.get(
                        token=invite_token, room=room, status=RoomInvitation.STATUS_PENDING
                    )
                    if inv.expires_at < timezone.now():
                        inv.status = RoomInvitation.STATUS_EXPIRED
                        inv.save(update_fields=['status'])
                        return Response({'error': 'Invitation has expired.'}, status=status.HTTP_403_FORBIDDEN)
                    # Must match the invitee or the email or be an unassigned invite
                    if (inv.invitee and inv.invitee == request.user) or (inv.email == request.user.email) or not inv.invitee:
                        granted = True
                        inv.status = RoomInvitation.STATUS_ACCEPTED
                        inv.responded_at = timezone.now()
                        inv.save(update_fields=['status', 'responded_at'])
                except RoomInvitation.DoesNotExist:
                    pass

            # 4. Check room password
            if not granted and room.password_hash and _check_password(room, password):
                granted = True

            # 5. Check if host and user are friends
            if not granted:
                from friendships.models import Friendship
                if Friendship.are_friends(room.host, request.user):
                    granted = True

            if not granted:
                return Response(
                    {'error': 'Private room: a valid invitation or password is required.'},
                    status=status.HTTP_403_FORBIDDEN,
                )

        # Create or re-activate participant row
        if existing:
            existing.status = RoomParticipant.STATUS_JOINED
            existing.joined_at = timezone.now()
            existing.left_at = None
            existing.connection_status = RoomParticipant.CONNECTION_CONNECTED
            existing.save(update_fields=['status', 'joined_at', 'left_at', 'connection_status'])
        else:
            RoomParticipant.objects.create(
                room=room,
                user=request.user,
                role=RoomParticipant.ROLE_PARTICIPANT,
                status=RoomParticipant.STATUS_JOINED,
                joined_at=timezone.now(),
                connection_status=RoomParticipant.CONNECTION_CONNECTED,
            )

        # Move room to LIVE if it was waiting
        if room.status == Room.STATUS_WAITING:
            room.status = Room.STATUS_LIVE
            room.actual_start_time = room.actual_start_time or timezone.now()
            room.save(update_fields=['status', 'actual_start_time'])

        # Notify room via WebSocket group of new participant
        try:
            from asgiref.sync import async_to_sync
            from channels.layers import get_channel_layer
            channel_layer = get_channel_layer()
            if channel_layer:
                async_to_sync(channel_layer.group_send)(
                    f"room_{room_id}",
                    {
                        "type": "room.participant_joined",
                        "user_id": str(request.user.id),
                        "username": request.user.username,
                        "full_name": getattr(request.user, 'full_name', '') or request.user.username,
                        "is_host": (room.host_id == request.user.id),
                    }
                )
        except Exception:
            pass

        return Response(RoomSerializer(room, context={'request': request}).data)


class RoomLeaveView(APIView):
    """Leave a room."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        try:
            participant = RoomParticipant.objects.get(
                room=room, user=request.user, status=RoomParticipant.STATUS_JOINED
            )
        except RoomParticipant.DoesNotExist:
            return Response({'error': 'You are not in this room.'}, status=status.HTTP_400_BAD_REQUEST)

        was_host = participant.role == RoomParticipant.ROLE_HOST
        participant.status = RoomParticipant.STATUS_LEFT
        participant.left_at = timezone.now()
        participant.save(update_fields=['status', 'left_at'])

        if was_host:
            # Transfer host to next participant or end room
            next_p = RoomParticipant.objects.filter(
                room=room, status=RoomParticipant.STATUS_JOINED
            ).exclude(user=request.user).first()
            if next_p:
                next_p.role = RoomParticipant.ROLE_HOST
                next_p.save(update_fields=['role'])
            else:
                room.status = Room.STATUS_ENDED
                room.end_time = timezone.now()
                room.save(update_fields=['status', 'end_time'])

        return Response({'detail': 'Left room.'})


class RoomEndView(APIView):
    """End a room (host only)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        if room.host != request.user:
            return Response(
                {
                    'detail': 'You do not have permission to perform this action.',
                    'error': 'Only the room host can end this room.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        room.status = Room.STATUS_ENDED
        room.end_time = timezone.now()
        room.save(update_fields=['status', 'end_time'])
        RoomParticipant.objects.filter(room=room, status=RoomParticipant.STATUS_JOINED).update(
            status=RoomParticipant.STATUS_LEFT, left_at=timezone.now()
        )

        # Broadcast realtime room.ended event
        try:
            from asgiref.sync import async_to_sync
            from channels.layers import get_channel_layer
            channel_layer = get_channel_layer()
            if channel_layer:
                async_to_sync(channel_layer.group_send)(
                    f"room_{room_id}",
                    {
                        "type": "room.ended",
                        "event": "room.ended",
                        "room_id": str(room_id),
                        "ended_by": request.user.username,
                    }
                )
        except Exception:
            pass

        return Response(
            {
                'detail': 'Room ended successfully.',
                'room': RoomSerializer(room, context={'request': request}).data
            },
            status=status.HTTP_200_OK
        )


class RoomDeleteView(APIView):
    """Delete a room (host only). Supported via DELETE or POST."""
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, room_id):
        return RoomDetailView().delete(request, room_id)

    def post(self, request, room_id):
        return RoomDetailView().delete(request, room_id)


class RoomKickView(APIView):
    """Kick a participant from a room (host only)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        if not IsHost().has_object_permission(request, self, room):
            return Response({'error': 'Only the host can kick participants.'}, status=status.HTTP_403_FORBIDDEN)

        target_id = request.data.get('user_id')
        if not target_id:
            return Response({'error': 'user_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            participant = RoomParticipant.objects.get(
                room=room, user_id=target_id, status=RoomParticipant.STATUS_JOINED
            )
        except RoomParticipant.DoesNotExist:
            return Response({'error': 'User is not in the room.'}, status=status.HTTP_404_NOT_FOUND)

        if participant.role == RoomParticipant.ROLE_HOST:
            return Response({'error': 'Cannot kick the host.'}, status=status.HTTP_400_BAD_REQUEST)

        participant.status = RoomParticipant.STATUS_REMOVED
        participant.left_at = timezone.now()
        participant.save(update_fields=['status', 'left_at'])
        return Response({'detail': 'Participant removed.'})


class RoomInviteCreateView(APIView):
    """Create an invitation for a room (host or participant)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Must be a participant to invite
        if not RoomParticipant.objects.filter(
            room=room, user=request.user, status=RoomParticipant.STATUS_JOINED
        ).exists():
            return Response({'error': 'You must be in the room to invite others.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = RoomInvitationCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        invitee = None
        email = data.get('email', '').strip()
        expires_at = timezone.now() + timedelta(hours=data['expires_in_hours'])

        if data.get('invitee_id'):
            try:
                invitee = User.objects.get(id=data['invitee_id'])
            except User.DoesNotExist:
                return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
            email = invitee.email

        # Reuse an existing pending invite for the same invitee/email
        if invitee:
            existing = RoomInvitation.objects.filter(
                room=room, invitee=invitee, status=RoomInvitation.STATUS_PENDING
            ).first()
        else:
            existing = RoomInvitation.objects.filter(
                room=room, email=email, status=RoomInvitation.STATUS_PENDING
            ).first()

        if existing:
            if existing.expires_at < timezone.now():
                existing.expires_at = expires_at
                existing.token = secrets.token_urlsafe(32)
                existing.save(update_fields=['expires_at', 'token'])
            if existing.email or (existing.invitee and existing.invitee.email):
                import threading
                from movieflow.emails import send_room_invitation_email
                threading.Thread(target=send_room_invitation_email, args=(existing,), daemon=True).start()
            if existing.invitee:
                try:
                    from notifications.models import Notification
                    Notification.objects.create(
                        recipient=existing.invitee,
                        actor=request.user,
                        verb='room_invitation_received',
                        title='Room Invitation',
                        message=f"{request.user.full_name or request.user.username} invited you to join '{room.name}'.",
                        data={
                            "room_id": str(room.id),
                            "room_name": room.name,
                            "token": existing.token,
                            "room_type": room.room_type,
                        }
                    )
                except Exception:
                    pass
                try:
                    from asgiref.sync import async_to_sync
                    from channels.layers import get_channel_layer
                    channel_layer = get_channel_layer()
                    if channel_layer:
                        async_to_sync(channel_layer.group_send)(
                            f"user_{existing.invitee.id}",
                            {
                                "type": "user.room_invitation",
                                "room_id": str(room.id),
                                "room_name": room.name,
                                "room_type": room.room_type,
                                "token": existing.token,
                                "inviter_username": request.user.username,
                                "inviter_name": getattr(request.user, 'full_name', '') or request.user.username,
                            }
                        )
                except Exception:
                    pass
            return Response(RoomInvitationSerializer(existing).data, status=status.HTTP_200_OK)

        try:
            invitation = RoomInvitation.objects.create(
                room=room,
                inviter=request.user,
                invitee=invitee,
                email=email,
                token=secrets.token_urlsafe(32),
                expires_at=expires_at,
                status=RoomInvitation.STATUS_PENDING,
            )
        except IntegrityError:
            # Race: return existing
            existing = RoomInvitation.objects.filter(
                room=room,
                invitee=invitee,
                status=RoomInvitation.STATUS_PENDING,
            ).first() or RoomInvitation.objects.filter(
                room=room, email=email, status=RoomInvitation.STATUS_PENDING
            ).first()
            if existing:
                return Response(RoomInvitationSerializer(existing).data, status=status.HTTP_200_OK)
            return Response({'error': 'Could not create invitation.'}, status=status.HTTP_409_CONFLICT)

        if invitation.email or (invitation.invitee and invitation.invitee.email):
            import threading
            from movieflow.emails import send_room_invitation_email
            threading.Thread(target=send_room_invitation_email, args=(invitation,), daemon=True).start()

        if invitation.invitee:
            try:
                from notifications.models import Notification
                Notification.objects.create(
                    recipient=invitation.invitee,
                    actor=request.user,
                    verb='room_invitation_received',
                    title='Room Invitation',
                    message=f"{request.user.full_name or request.user.username} invited you to join '{room.name}'.",
                    data={
                        "room_id": str(room.id),
                        "room_name": room.name,
                        "token": invitation.token,
                        "room_type": room.room_type,
                    }
                )
            except Exception:
                pass

            try:
                from asgiref.sync import async_to_sync
                from channels.layers import get_channel_layer
                channel_layer = get_channel_layer()
                if channel_layer:
                    async_to_sync(channel_layer.group_send)(
                        f"user_{invitation.invitee.id}",
                        {
                            "type": "user.room_invitation",
                            "room_id": str(room.id),
                            "room_name": room.name,
                            "room_type": room.room_type,
                            "token": invitation.token,
                            "inviter_username": request.user.username,
                            "inviter_name": getattr(request.user, 'full_name', '') or request.user.username,
                        }
                    )
            except Exception:
                pass

        return Response(RoomInvitationSerializer(invitation).data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Invitation views (fix field mismatch from original broken implementation)
# ---------------------------------------------------------------------------

class RoomInvitationByTokenView(APIView):
    """
    GET /api/v1/invitations/<token>/
    Returns invitation details. Returns room.name (not a nonexistent room_name field).
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        if not request.user or not request.user.is_authenticated:
            return Response(
                {"code": "AUTH_REQUIRED", "next": f"/invitations/{token}"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if hasattr(request.user, 'is_email_verified') and not request.user.is_email_verified:
            return Response(
                {"code": "EMAIL_VERIFICATION_REQUIRED"},
                status=status.HTTP_403_FORBIDDEN,
            )
        try:
            invitation = RoomInvitation.objects.select_related('inviter', 'room').get(token=token)
        except RoomInvitation.DoesNotExist:
            return Response({"error": "Invitation not found."}, status=status.HTTP_404_NOT_FOUND)

        return Response({
            "id": str(invitation.id),
            "token": invitation.token,
            "room_name": invitation.room.name,          # FIXED: was invitation.room_name
            "room_id": str(invitation.room.id),
            "room_type": invitation.room.room_type,
            "inviter": {
                "id": str(invitation.inviter.id),
                "username": invitation.inviter.username,
                "full_name": (invitation.inviter.full_name
                              if hasattr(invitation.inviter, 'full_name')
                              else invitation.inviter.get_full_name()),
                "movieflow_id": (invitation.inviter.movieflow_id
                                 if hasattr(invitation.inviter, 'movieflow_id') else ''),
            },
            "status": invitation.status,
            "expires_at": invitation.expires_at.isoformat(),
            "is_expired": invitation.expires_at < timezone.now(),
        }, status=status.HTTP_200_OK)


class RoomInvitationAcceptView(APIView):
    """POST /api/v1/invitations/<token>/accept/"""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, token):
        try:
            invitation = RoomInvitation.objects.select_related('room').get(
                token=token, status=RoomInvitation.STATUS_PENDING
            )
        except RoomInvitation.DoesNotExist:
            return Response({"error": "Invitation not found or already used."}, status=status.HTTP_404_NOT_FOUND)

        if invitation.expires_at < timezone.now():
            invitation.status = RoomInvitation.STATUS_EXPIRED
            invitation.save(update_fields=['status'])
            return Response({"error": "Invitation has expired."}, status=status.HTTP_410_GONE)

        # Verify this invite is for this user (by user FK or by email match)
        invitee_email = invitation.email or (invitation.invitee.email if invitation.invitee else '')  # FIXED
        if invitation.invitee and invitation.invitee != request.user:
            if request.user.email != invitee_email:
                return Response({"error": "This invitation is not for you."}, status=status.HTTP_403_FORBIDDEN)

        invitation.status = RoomInvitation.STATUS_ACCEPTED
        invitation.responded_at = timezone.now()
        invitation.save(update_fields=['status', 'responded_at'])

        # Directly register user as an active joined participant
        RoomParticipant.objects.update_or_create(
            room=invitation.room,
            user=request.user,
            defaults={
                'role': RoomParticipant.ROLE_PARTICIPANT,
                'status': RoomParticipant.STATUS_JOINED,
                'joined_at': timezone.now(),
                'connection_status': RoomParticipant.CONNECTION_CONNECTED,
            }
        )

        return Response({
            "detail": "Invitation accepted.",
            "room_id": str(invitation.room.id),
            "room_name": invitation.room.name,
        })


class RoomInvitationRejectView(APIView):
    """POST /api/v1/invitations/<token>/reject/"""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, token):
        try:
            invitation = RoomInvitation.objects.select_related('room').get(
                token=token, status=RoomInvitation.STATUS_PENDING
            )
        except RoomInvitation.DoesNotExist:
            return Response({"error": "Invitation not found or already used."}, status=status.HTTP_404_NOT_FOUND)

        invitee_email = invitation.email or (invitation.invitee.email if invitation.invitee else '')  # FIXED
        if invitation.invitee and invitation.invitee != request.user:
            if request.user.email != invitee_email:
                return Response({"error": "This invitation is not for you."}, status=status.HTTP_403_FORBIDDEN)

        invitation.status = RoomInvitation.STATUS_REJECTED
        invitation.responded_at = timezone.now()
        invitation.save(update_fields=['status', 'responded_at'])

        return Response({"detail": "Invitation rejected."})


class RoomMessagesView(APIView):
    """Retrieve and send chat messages for a room."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        from rooms.models import RoomMessage
        messages = (
            RoomMessage.objects.filter(room=room, is_deleted=False)
            .select_related('sender__profile')
            .order_by('created_at')[:100]
        )
        data = []
        for m in messages:
            profile = getattr(m.sender, 'profile', None) if m.sender else None
            avatar_url = getattr(profile, 'avatar_url', '') or ''
            full_name = (getattr(m.sender, 'full_name', '') or m.sender.username) if m.sender else 'System'
            data.append({
                'id': str(m.id),
                'user_id': str(m.sender.id) if m.sender else '',
                'username': m.sender.username if m.sender else 'System',
                'full_name': full_name,
                'avatar_url': avatar_url,
                'message': m.content,
                'timestamp': m.created_at.isoformat(),
            })
        return Response({'messages': data}, status=status.HTTP_200_OK)

    def post(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Room member authorization
        is_participant = (
            room.host == request.user or
            RoomParticipant.objects.filter(room=room, user=request.user, status=RoomParticipant.STATUS_JOINED).exists()
        )
        if not is_participant:
            return Response({'error': 'You must be a member of this room to send messages.'}, status=status.HTTP_403_FORBIDDEN)

        content = (request.data.get('message') or request.data.get('content') or '').strip()
        if not content:
            return Response({'error': 'Message cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)

        profile = getattr(request.user, 'profile', None)
        avatar_url = getattr(profile, 'avatar_url', '') or ''
        full_name = getattr(request.user, 'full_name', '') or request.user.username

        from rooms.models import RoomMessage
        msg = RoomMessage.objects.create(
            room=room,
            sender=request.user,
            content=content,
            message_type=RoomMessage.MESSAGE_TYPE_TEXT,
        )

        msg_payload = {
            'id': str(msg.id),
            'user_id': str(request.user.id),
            'username': request.user.username,
            'full_name': full_name,
            'avatar_url': avatar_url,
            'message': content,
            'timestamp': msg.created_at.isoformat(),
        }

        # Real-time WebSocket broadcast to room group
        try:
            from asgiref.sync import async_to_sync
            from channels.layers import get_channel_layer
            channel_layer = get_channel_layer()
            if channel_layer:
                async_to_sync(channel_layer.group_send)(
                    f"room_{room_id}",
                    {
                        "type": "room.chat_message",
                        **msg_payload,
                    }
                )
        except Exception:
            pass

        return Response({'message': msg_payload}, status=status.HTTP_201_CREATED)


# ==============================================================================
# YouTube Metadata & URL Resolution API
# ==============================================================================

import re
import json
import urllib.request
import urllib.error
from urllib.parse import urlparse, parse_qs
from django.core.cache import cache

YOUTUBE_ID_REGEX = re.compile(r'^[a-zA-Z0-9_-]{11}$')


def extract_youtube_id_from_url_or_id(raw_str):
    if not raw_str:
        return None
    raw_str = raw_str.strip()
    if YOUTUBE_ID_REGEX.match(raw_str):
        return raw_str

    # Extract YouTube URL if embedded in chat message or arbitrary text
    match = re.search(r'https?://(?:www\.|m\.|music\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)/[^\s<>"]+', raw_str)
    if match:
        raw_str = match.group(0)

    parsed = urlparse(raw_str)
    netloc = parsed.netloc.lower()
    if netloc.startswith('www.'):
        netloc = netloc[4:]
    valid_hosts = ('youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'youtube-nocookie.com')
    if netloc not in valid_hosts:
        if not parsed.scheme and any(h in raw_str for h in ('youtube.com', 'youtu.be', 'music.youtube.com')):
            parsed = urlparse('https://' + raw_str)
            netloc = parsed.netloc.lower()
            if netloc.startswith('www.'):
                netloc = netloc[4:]

    if netloc not in valid_hosts:
        return None

    # youtu.be/<id>
    if netloc == 'youtu.be':
        path_parts = parsed.path.strip('/').split('/')
        if path_parts and YOUTUBE_ID_REGEX.match(path_parts[0]):
            return path_parts[0]

    # youtube.com/shorts/<id>
    if '/shorts/' in parsed.path:
        parts = parsed.path.split('/shorts/')
        if len(parts) > 1:
            vid = parts[1].split('/')[0].split('?')[0]
            if YOUTUBE_ID_REGEX.match(vid):
                return vid

    # youtube.com/embed/<id>
    if '/embed/' in parsed.path:
        parts = parsed.path.split('/embed/')
        if len(parts) > 1:
            vid = parts[1].split('/')[0].split('?')[0]
            if YOUTUBE_ID_REGEX.match(vid):
                return vid

    # youtube.com/watch?v=<id> or music.youtube.com/watch?v=<id>
    qs = parse_qs(parsed.query)
    if 'v' in qs and qs['v']:
        vid = qs['v'][0]
        if YOUTUBE_ID_REGEX.match(vid):
            return vid

    return None


class YouTubeMetadataView(APIView):
    """
    Safely retrieves and validates YouTube video metadata via official oEmbed API.
    Supports caching to reduce latency and protect rate limits.
    Only authorized for authenticated users.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        raw_param = request.query_params.get('video_id') or request.query_params.get('v') or request.query_params.get('url') or ''
        video_id = extract_youtube_id_from_url_or_id(raw_param)

        if not video_id:
            return Response({
                'valid': False,
                'error': 'Invalid YouTube link or unsupported format. Supported formats: youtube.com/watch?v=, youtu.be/, youtube.com/shorts/'
            }, status=status.HTTP_400_BAD_REQUEST)

        cache_key = f"yt_meta_{video_id}"
        cached = cache.get(cache_key)
        if cached:
            return Response(cached)

        thumbnail_url = f"https://img.youtube.com/vi/{video_id}/mqdefault.jpg"
        hq_thumbnail = f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg"
        watch_url = f"https://www.youtube.com/watch?v={video_id}"
        embed_url = f"https://www.youtube-nocookie.com/embed/{video_id}?enablejsapi=1&modestbranding=1&rel=0"

        metadata = {
            'video_id': video_id,
            'title': 'YouTube Video',
            'author_name': 'YouTube',
            'thumbnail_url': thumbnail_url,
            'hq_thumbnail_url': hq_thumbnail,
            'watch_url': watch_url,
            'embed_url': embed_url,
            'valid': True,
            'is_embeddable': True,
        }

        try:
            oembed_url = f"https://www.youtube.com/oembed?url={watch_url}&format=json"
            req = urllib.request.Request(
                oembed_url,
                headers={'User-Agent': 'MovieFlow/2.0 (Social Entertainment Platform)'}
            )
            with urllib.request.urlopen(req, timeout=3.5) as resp:
                if resp.status == 200:
                    data = json.loads(resp.read().decode('utf-8'))
                    metadata['title'] = data.get('title') or metadata['title']
                    metadata['author_name'] = data.get('author_name') or metadata['author_name']
                    if data.get('thumbnail_url'):
                        metadata['thumbnail_url'] = data['thumbnail_url']
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                metadata['is_embeddable'] = False
                metadata['error'] = 'This video is private or embedding has been disabled by the owner.'
            elif e.code in (400, 404):
                metadata['valid'] = False
                metadata['error'] = 'This YouTube video was not found or has been deleted.'
        except Exception:
            # Network or timeout: still return valid video_id with standard thumbnail
            pass

        cache.set(cache_key, metadata, timeout=3600)
        return Response(metadata)
