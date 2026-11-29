"""
RoomPlaybackConsumer — WebSocket consumer for synchronized room playback.

Connection: ws/rooms/<room_id>/?token=<jwt>

Message protocol (JSON):
  Client → Server:
    {"type": "play"}
    {"type": "pause"}
    {"type": "seek", "position": <float>}
    {"type": "change_content", "content_id": "<id>", "content_type": "<type>"}
    {"type": "ping"}

  Server → Client:
    {"type": "state",    ...full playback state...}
    {"type": "play",     "position": <float>, "is_playing": true}
    {"type": "pause",    "position": <float>, "is_playing": false}
    {"type": "seek",     "position": <float>}
    {"type": "content_changed", "content_id": ..., "content_type": ...}
    {"type": "participant_joined", "user_id": ..., "username": ...}
    {"type": "participant_left",   "user_id": ..., "username": ...}
    {"type": "host_changed", "new_host_id": ..., "new_host_username": ...}
    {"type": "room_ended"}
    {"type": "error",   "message": "..."}
    {"type": "pong"}

Volume is LOCAL — never broadcast or sync.
"""
import json
import logging
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.utils import timezone

logger = logging.getLogger(__name__)
User = get_user_model()


class RoomPlaybackConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        self.room_id = self.scope['url_route']['kwargs']['room_id']
        self.group_name = f"room_{self.room_id}"
        self.user = self.scope.get('user')

        # Reject unauthenticated connections
        if not self.user or isinstance(self.user, AnonymousUser) or not self.user.is_authenticated:
            await self.close(code=4401)
            return

        # Load room + validate access
        room, participant = await self._get_room_and_participant()
        if room is None:
            await self.close(code=4404)
            return

        # Private room: must be host, known participant, invited, or friend
        if room.visibility == 'private' and participant is None:
            can_access = await self._can_access_private_room(room)
            if not can_access:
                await self.close(code=4403)
                return

        # Capacity check
        count = await self._active_participant_count(room)
        if count >= room.max_participants and participant is None:
            await self.close(code=4409)
            return

        is_reconnect = (participant is not None and getattr(participant, 'connection_status', '') == 'disconnected')

        # Create / re-activate participant (never demote an existing host)
        await self._join_room(room)

        # Join channels group
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        if self.user and self.user.is_authenticated:
            await self.channel_layer.group_add(f"user_{self.user.id}", self.channel_name)
        await self.accept()

        # Send full current authoritative state to this client
        state = await self._get_playback_state(room)
        participants = await self._get_participants(room)
        is_host = await self._is_host(room)
        host_info = await self._get_host_info(room)
        messages = await self._get_recent_messages(room)

        await self.send(json.dumps({
            "type": "state",
            "event": "playback:state",
            "room_id": str(room.id),
            "room_name": room.name,
            "room_type": room.room_type,
            "status": room.status,
            "visibility": room.visibility,
            "is_host": is_host,
            "host_id": host_info.get("id"),
            "host_username": host_info.get("username"),
            "host_full_name": host_info.get("full_name"),
            "content_id": room.content_id,
            "media_id": room.content_id,
            "content_type": room.content_type,
            "content_title": room.content_title,
            "content_artwork_url": room.content_artwork_url,
            "playback_provider": room.playback_provider,
            "queue": await self._get_room_queue(room),
            "messages": messages,
            "server_time": timezone.now().isoformat(),
            **state,
            "participants": participants,
        }))

        # Broadcast join or reconnect event to other participants
        if is_reconnect:
            await self.channel_layer.group_send(self.group_name, {
                "type": "room.participant_reconnected",
                "user_id": str(self.user.id),
                "username": self.user.username,
                "full_name": getattr(self.user, 'full_name', '') or self.user.username,
                "is_host": is_host,
            })
        else:
            await self.channel_layer.group_send(self.group_name, {
                "type": "room.participant_joined",
                "user_id": str(self.user.id),
                "username": self.user.username,
                "full_name": getattr(self.user, 'full_name', '') or self.user.username,
                "is_host": is_host,
            })

    async def disconnect(self, close_code):
        if not hasattr(self, 'group_name'):
            return

        room, participant = await self._get_room_and_participant()
        if room and participant:
            # On temporary disconnect (page refresh, network hiccup):
            # Mark connection_status as disconnected.
            # CRITICAL: DO NOT mark participant as left and DO NOT end the room or transfer host!
            # Room state and host ownership remain safe across reloads.
            await self._set_connection_status(room, 'disconnected')

            await self.channel_layer.group_send(self.group_name, {
                "type": "room.participant_status_changed",
                "user_id": str(self.user.id),
                "username": self.user.username,
                "connection_status": "disconnected",
            })

        await self.channel_layer.group_discard(self.group_name, self.channel_name)
        if hasattr(self, 'user') and self.user and self.user.is_authenticated:
            await self.channel_layer.group_discard(f"user_{self.user.id}", self.channel_name)

    async def receive(self, text_data=None, bytes_data=None):
        try:
            data = json.loads(text_data or '{}')
        except json.JSONDecodeError:
            await self._send_error("Invalid JSON.")
            return

        msg_type = data.get('type', '')

        if msg_type == 'ping':
            await self.send(json.dumps({"type": "pong"}))
            return

        room, _ = await self._get_room_and_participant()
        if room is None:
            await self._send_error("Room not found.")
            return

        from rooms.models import Room
        if room.status in (Room.STATUS_ENDED, 'deleted', Room.STATUS_CANCELLED):
            await self._send_error("This room has ended.")
            return

        # Queue manipulation: Authorized for host AND joined participants
        if msg_type == 'add_to_queue':
            tracks = data.get('tracks')
            if not tracks:
                track = data.get('track')
                tracks = [track] if track else []
            if isinstance(tracks, list) and tracks:
                updated_queue = await self._add_tracks_to_queue(room, tracks)
                await self.channel_layer.group_send(self.group_name, {
                    "type": "room.queue_updated",
                    "queue": updated_queue,
                })
            return

        elif msg_type == 'remove_from_queue':
            queue_id = data.get('queue_id') or data.get('track_id')
            index = data.get('index')
            if queue_id is not None or index is not None:
                is_host = await self._is_host(room)
                updated_queue = await self._remove_from_queue(room, queue_id=queue_id, index=index, is_host=is_host)
                await self.channel_layer.group_send(self.group_name, {
                    "type": "room.queue_updated",
                    "queue": updated_queue,
                })
            return

        elif msg_type == 'chat_message':
            text = (data.get('message') or data.get('content') or data.get('text') or '').strip()
            if text:
                msg_payload = await self._save_chat_message(room, text)
                await self.channel_layer.group_send(self.group_name, {
                    "type": "room.chat_message",
                    **msg_payload,
                })
            return

        elif msg_type == 'camera_state':
            is_camera_on = bool(data.get('is_camera_on', False))
            await self.channel_layer.group_send(self.group_name, {
                "type": "room.camera_state",
                "user_id": str(self.user.id),
                "username": self.user.username,
                "is_camera_on": is_camera_on,
            })
            return

        elif msg_type == 'mic_state':
            is_mic_on = bool(data.get('is_mic_on', False))
            await self.channel_layer.group_send(self.group_name, {
                "type": "room.mic_state",
                "user_id": str(self.user.id),
                "username": self.user.username,
                "is_mic_on": is_mic_on,
            })
            return

        elif msg_type == 'webrtc_signal':
            target_user_id = data.get('target_user_id')
            await self.channel_layer.group_send(self.group_name, {
                "type": "room.webrtc_signal",
                "sender_id": str(self.user.id),
                "target_user_id": target_user_id,
                "signal": data.get('signal'),
            })
            return

        # State query / sync: available to host AND participants
        if msg_type in ('get_state', 'playback:state', 'sync'):
            state = await self._get_playback_state(room)
            participants = await self._get_participants(room)
            is_host = await self._is_host(room)
            host_info = await self._get_host_info(room)
            await self.send(json.dumps({
                "type": "state",
                "event": "playback:state",
                "room_id": str(room.id),
                "room_name": room.name,
                "room_type": room.room_type,
                "status": room.status,
                "visibility": room.visibility,
                "is_host": is_host,
                "host_id": host_info.get("id"),
                "host_username": host_info.get("username"),
                "host_full_name": host_info.get("full_name"),
                "content_id": room.content_id,
                "media_id": room.content_id,
                "content_type": room.content_type,
                "content_title": room.content_title,
                "content_artwork_url": room.content_artwork_url,
                "playback_provider": room.playback_provider,
                "server_time": timezone.now().isoformat(),
                **state,
                "participants": participants,
            }))
            return

        # Playback controls (Available to host, co-host, or music party participants)
        if msg_type in ('play', 'pause', 'seek', 'change_content', 'skip_track', 'update_queue', 'reorder_queue',
                        'playback:play', 'playback:pause', 'playback:seek', 'playback:change'):
            is_host = await self._is_host(room)
            is_part = await self._is_participant(room)
            can_control = is_host or (room.room_type == 'music' and is_part)
            if not can_control:
                await self._send_error("Only the room host can control playback.")
                return

            host_info = await self._get_host_info(room)

            if msg_type in ('play', 'playback:play'):
                pos = data.get('position')
                if pos is not None:
                    try:
                        pos = float(pos)
                    except (TypeError, ValueError):
                        pos = None
                if pos is not None:
                    version, pb_status = await self._update_playback_state(room, is_playing=True, position=pos)
                    position = pos
                else:
                    version, pb_status = await self._update_playback_state(room, is_playing=True)
                    position = await self._compute_position(room)

                await self.channel_layer.group_send(self.group_name, {
                    "type": "room.play",
                    "position": position,
                    "is_playing": True,
                    "sender_id": str(self.user.id),
                    "server_time": timezone.now().isoformat(),
                    "playback_version": version,
                    "playback_status": pb_status,
                    "room_id": str(room.id),
                    "media_id": room.content_id,
                    "content_type": room.content_type,
                    "playback_provider": room.playback_provider,
                    "host_id": host_info.get("id"),
                    "host_username": host_info.get("username"),
                })

            elif msg_type in ('pause', 'playback:pause'):
                pos = data.get('position')
                if pos is not None:
                    try:
                        pos = float(pos)
                    except (TypeError, ValueError):
                        pos = None
                if pos is None:
                    pos = await self._compute_position(room)

                version, pb_status = await self._update_playback_state(room, is_playing=False, position=pos)
                await self.channel_layer.group_send(self.group_name, {
                    "type": "room.pause",
                    "position": pos,
                    "is_playing": False,
                    "sender_id": str(self.user.id),
                    "server_time": timezone.now().isoformat(),
                    "playback_version": version,
                    "playback_status": pb_status,
                    "room_id": str(room.id),
                    "media_id": room.content_id,
                    "content_type": room.content_type,
                    "playback_provider": room.playback_provider,
                    "host_id": host_info.get("id"),
                    "host_username": host_info.get("username"),
                })

            elif msg_type in ('seek', 'playback:seek'):
                try:
                    position = float(data['position'])
                except (KeyError, TypeError, ValueError):
                    await self._send_error("seek requires a numeric 'position'.")
                    return
                version, pb_status = await self._update_playback_state(room, position=position)
                await self.channel_layer.group_send(self.group_name, {
                    "type": "room.seek",
                    "position": position,
                    "sender_id": str(self.user.id),
                    "server_time": timezone.now().isoformat(),
                    "playback_version": version,
                    "playback_status": pb_status,
                    "room_id": str(room.id),
                    "media_id": room.content_id,
                    "content_type": room.content_type,
                    "playback_provider": room.playback_provider,
                    "host_id": host_info.get("id"),
                    "host_username": host_info.get("username"),
                })

            elif msg_type in ('change_content', 'content_changed', 'playback:change'):
                content_id = str(data.get('content_id', '') or '')
                content_type = str(data.get('content_type', '') or '')
                content_title = str(data.get('content_title', '') or '')
                content_artwork_url = str(data.get('content_artwork_url', '') or '')
                playback_provider = str(data.get('playback_provider', '') or '')
                media_url = str(data.get('media_url', '') or '')
                raw_is_playing = data.get('is_playing', True)
                if isinstance(raw_is_playing, str):
                    should_play = raw_is_playing.lower() in ('true', '1')
                else:
                    should_play = bool(raw_is_playing)

                if not content_id:
                    await self._send_error("change_content requires 'content_id'.")
                    return

                version = await self._update_room_content(
                    room, content_id, content_type,
                    content_title=content_title,
                    content_artwork_url=content_artwork_url,
                    playback_provider=playback_provider,
                    media_url=media_url,
                    is_playing=should_play,
                )
                if not media_url:
                    if content_type == 'youtube' or playback_provider in ('youtube', 'youtube-embed'):
                        media_url = f"https://www.youtube.com/watch?v={content_id}"
                        if not content_artwork_url:
                            content_artwork_url = f"https://img.youtube.com/vi/{content_id}/hqdefault.jpg"
                    elif content_type in ('movie', 'personal_movie', 'video') or (playback_provider == 'personal' and room.room_type == 'movie'):
                        media_url = f"/api/v1/library/uploads/movies/{content_id}/stream/"
                    elif content_type in ('track', 'personal_track', 'music', 'personal', 'library') or (playback_provider == 'personal' and room.room_type == 'music'):
                        media_url = f"/api/v1/library/uploads/tracks/{content_id}/stream/"

                await self.channel_layer.group_send(self.group_name, {
                    "type": "room.content_changed",
                    "content_id": content_id,
                    "content_type": content_type,
                    "content_title": content_title or room.content_title,
                    "content_artwork_url": content_artwork_url or room.content_artwork_url,
                    "playback_provider": playback_provider or room.playback_provider,
                    "media_url": media_url,
                    "is_playing": should_play,
                    "position": 0.0,
                    "playback_version": version,
                    "playback_status": "playing" if should_play else "idle",
                    "room_id": str(room.id),
                    "sender_id": str(self.user.id),
                    "server_time": timezone.now().isoformat(),
                })

            elif msg_type in ('update_queue', 'reorder_queue'):
                queue_data = data.get('queue', [])
                if isinstance(queue_data, list):
                    await self._update_room_queue(room, queue_data)
                    await self.channel_layer.group_send(self.group_name, {
                        "type": "room.queue_updated",
                        "queue": queue_data,
                    })

            elif msg_type == 'skip_track':
                next_track = data.get('track', {})
                new_queue = None
                if not next_track or not isinstance(next_track, dict) or not next_track.get('id'):
                    next_track, new_queue = await self._pop_next_from_queue(room)

                if next_track and isinstance(next_track, dict) and next_track.get('id'):
                    track_id = str(next_track.get('id', ''))
                    track_title = next_track.get('title') or next_track.get('track_name') or ''
                    track_artwork = next_track.get('artwork_url') or next_track.get('cover_url') or ''
                    track_provider = next_track.get('provider') or next_track.get('playback_provider') or 'library'
                    track_audio = next_track.get('audio_url') or next_track.get('stream_url') or ''
                    if track_provider == 'youtube' or 'youtube' in str(track_audio).lower():
                        track_provider = 'youtube'
                        content_type = 'youtube'
                        if not track_audio:
                            track_audio = f"https://www.youtube.com/watch?v={track_id}"
                        if not track_artwork:
                            track_artwork = f"https://img.youtube.com/vi/{track_id}/hqdefault.jpg"
                    else:
                        content_type = 'track'
                        if not track_audio:
                            track_audio = f"/api/v1/library/uploads/tracks/{track_id}/stream/"

                    version = await self._update_room_content(
                        room,
                        content_id=track_id,
                        content_type=content_type,
                        content_title=track_title,
                        content_artwork_url=track_artwork,
                        playback_provider=track_provider,
                        media_url=track_audio,
                        is_playing=True,
                    )
                    v, pb_status = await self._update_playback_state(room, is_playing=True, position=0.0)
                    await self.channel_layer.group_send(self.group_name, {
                        "type": "room.content_changed",
                        "content_id": track_id,
                        "content_type": content_type,
                        "content_title": track_title,
                        "content_artwork_url": track_artwork,
                        "playback_provider": track_provider,
                        "media_url": track_audio,
                        "is_playing": True,
                        "position": 0.0,
                        "playback_version": v,
                        "playback_status": pb_status,
                        "room_id": str(room.id),
                        "sender_id": str(self.user.id),
                        "server_time": timezone.now().isoformat(),
                    })
                    if new_queue is not None:
                        await self.channel_layer.group_send(self.group_name, {
                            "type": "room.queue_updated",
                            "queue": new_queue,
                        })
                else:
                    # Queue is empty - reset playback state
                    v, pb_status = await self._update_playback_state(room, is_playing=False, position=0.0)
                    await self.channel_layer.group_send(self.group_name, {
                        "type": "room.pause",
                        "position": 0.0,
                        "is_playing": False,
                        "sender_id": str(self.user.id),
                        "server_time": timezone.now().isoformat(),
                        "playback_version": v,
                        "playback_status": pb_status,
                        "room_id": str(room.id),
                        "media_id": room.content_id,
                        "content_type": room.content_type,
                        "playback_provider": room.playback_provider,
                    })
        else:
            await self._send_error(f"Unknown message type: {msg_type}")

    # ---- Group message handlers ----

    async def room_play(self, event):
        await self.send(json.dumps({
            "type": "play",
            "event": "playback:play",
            "position": event["position"],
            "is_playing": event["is_playing"],
            "sender_id": event.get("sender_id"),
            "server_time": event.get("server_time"),
            "playback_version": event.get("playback_version", 1),
            "playback_status": event.get("playback_status", "playing"),
            "room_id": event.get("room_id", str(self.room_id)),
            "media_id": event.get("media_id", ""),
            "content_id": event.get("media_id", ""),
            "content_type": event.get("content_type", ""),
            "playback_provider": event.get("playback_provider", ""),
            "host_id": event.get("host_id", ""),
            "host_username": event.get("host_username", ""),
        }))

    async def room_pause(self, event):
        await self.send(json.dumps({
            "type": "pause",
            "event": "playback:pause",
            "position": event["position"],
            "is_playing": event["is_playing"],
            "sender_id": event.get("sender_id"),
            "server_time": event.get("server_time"),
            "playback_version": event.get("playback_version", 1),
            "playback_status": event.get("playback_status", "paused"),
            "room_id": event.get("room_id", str(self.room_id)),
            "media_id": event.get("media_id", ""),
            "content_id": event.get("media_id", ""),
            "content_type": event.get("content_type", ""),
            "playback_provider": event.get("playback_provider", ""),
            "host_id": event.get("host_id", ""),
            "host_username": event.get("host_username", ""),
        }))

    async def room_seek(self, event):
        await self.send(json.dumps({
            "type": "seek",
            "event": "playback:seek",
            "position": event["position"],
            "sender_id": event.get("sender_id"),
            "server_time": event.get("server_time"),
            "playback_version": event.get("playback_version", 1),
            "playback_status": event.get("playback_status", "playing"),
            "room_id": event.get("room_id", str(self.room_id)),
            "media_id": event.get("media_id", ""),
            "content_id": event.get("media_id", ""),
            "content_type": event.get("content_type", ""),
            "playback_provider": event.get("playback_provider", ""),
            "host_id": event.get("host_id", ""),
            "host_username": event.get("host_username", ""),
        }))

    async def room_content_changed(self, event):
        await self.send(json.dumps({
            "type": "content_changed",
            "event": "playback:change",
            "content_id": event["content_id"],
            "media_id": event["content_id"],
            "content_type": event["content_type"],
            "content_title": event.get("content_title", ""),
            "content_artwork_url": event.get("content_artwork_url", ""),
            "playback_provider": event.get("playback_provider", ""),
            "media_url": event.get("media_url", ""),
            "is_playing": event.get("is_playing", False),
            "position": event.get("position", 0.0),
            "playback_version": event.get("playback_version", 1),
            "playback_status": event.get("playback_status", "idle"),
            "room_id": event.get("room_id", str(self.room_id)),
            "sender_id": event.get("sender_id", ""),
            "server_time": event.get("server_time", timezone.now().isoformat()),
        }))

    async def room_queue_updated(self, event):
        await self.send(json.dumps({
            "type": "queue_updated",
            "queue": event.get("queue", []),
        }))

    async def room_chat_message(self, event):
        await self.send(json.dumps({
            "type": "chat_message",
            "id": event.get("id"),
            "user_id": event["user_id"],
            "username": event["username"],
            "full_name": event.get("full_name", ""),
            "avatar_url": event.get("avatar_url", ""),
            "message": event["message"],
            "timestamp": event.get("timestamp"),
        }))

    async def room_camera_state(self, event):
        await self.send(json.dumps({
            "type": "camera_state",
            "user_id": event["user_id"],
            "username": event["username"],
            "is_camera_on": event.get("is_camera_on", False),
        }))

    async def room_mic_state(self, event):
        await self.send(json.dumps({
            "type": "mic_state",
            "user_id": event["user_id"],
            "username": event["username"],
            "is_mic_on": event.get("is_mic_on", False),
        }))

    async def room_webrtc_signal(self, event):
        target = event.get("target_user_id")
        if target and str(target) != str(self.user.id):
            return
        await self.send(json.dumps({
            "type": "webrtc_signal",
            "sender_id": event["sender_id"],
            "target_user_id": target,
            "signal": event.get("signal"),
        }))

    async def room_participant_joined(self, event):
        await self.send(json.dumps({
            "type": "participant_joined",
            "event": "participant:joined",
            "user_id": event["user_id"],
            "username": event["username"],
            "full_name": event.get("full_name", ""),
            "is_host": event.get("is_host", False),
        }))

    async def room_participant_reconnected(self, event):
        await self.send(json.dumps({
            "type": "participant_reconnected",
            "event": "participant:reconnected",
            "user_id": event["user_id"],
            "username": event["username"],
            "full_name": event.get("full_name", ""),
            "is_host": event.get("is_host", False),
        }))

    async def room_participant_left(self, event):
        await self.send(json.dumps({
            "type": "participant_left",
            "user_id": event["user_id"],
            "username": event["username"],
        }))

    async def room_participant_status_changed(self, event):
        await self.send(json.dumps({
            "type": "participant_status_changed",
            "user_id": event["user_id"],
            "username": event["username"],
            "connection_status": event.get("connection_status", "connected"),
        }))

    async def room_host_changed(self, event):
        await self.send(json.dumps({
            "type": "host_changed",
            "new_host_id": event["new_host_id"],
            "new_host_username": event["new_host_username"],
        }))

    async def user_room_invitation(self, event):
        await self.send(json.dumps({
            "type": "room_invitation",
            "room_id": event["room_id"],
            "room_name": event["room_name"],
            "room_type": event["room_type"],
            "token": event["token"],
            "inviter_username": event["inviter_username"],
            "inviter_name": event["inviter_name"],
        }))

    async def room_room_ended(self, event):
        await self.send(json.dumps({
            "type": "room_ended",
            "room_id": event.get("room_id", str(self.room_id)),
            "ended_by": event.get("ended_by", ""),
        }))

    async def room_ended(self, event):
        await self.send(json.dumps({
            "type": "room_ended",
            "room_id": event.get("room_id", str(self.room_id)),
            "ended_by": event.get("ended_by", ""),
        }))

    async def room_deleted(self, event):
        await self.send(json.dumps({
            "type": "room_deleted",
            "room_id": event.get("room_id", str(self.room_id)),
            "deleted_by": event.get("deleted_by", ""),
        }))

    # ---- DB helpers ----

    @database_sync_to_async
    def _get_room_and_participant(self):
        from rooms.models import Room, RoomParticipant
        try:
            room = Room.objects.get(id=self.room_id)
            participant = RoomParticipant.objects.filter(
                room=room, user=self.user
            ).first()
            return room, participant
        except Room.DoesNotExist:
            return None, None

    @database_sync_to_async
    def _can_access_private_room(self, room):
        from rooms.models import RoomInvitation
        from django.db.models import Q
        if room.host_id == self.user.id:
            return True
        if RoomInvitation.objects.filter(
            room=room,
            status__in=[RoomInvitation.STATUS_PENDING, RoomInvitation.STATUS_ACCEPTED],
        ).filter(
            Q(invitee=self.user) | Q(email=self.user.email)
        ).exists():
            return True
        from friendships.models import Friendship
        if Friendship.are_friends(room.host, self.user):
            return True
        return False

    @database_sync_to_async
    def _active_participant_count(self, room):
        from rooms.models import RoomParticipant
        return RoomParticipant.objects.filter(
            room=room, status=RoomParticipant.STATUS_JOINED
        ).count()

    @database_sync_to_async
    def _join_room(self, room):
        from rooms.models import RoomParticipant
        is_room_host = (room.host_id == self.user.id)
        role = RoomParticipant.ROLE_HOST if is_room_host else RoomParticipant.ROLE_PARTICIPANT

        participant = RoomParticipant.objects.filter(room=room, user=self.user).first()
        if participant:
            participant.status = RoomParticipant.STATUS_JOINED
            participant.joined_at = participant.joined_at or timezone.now()
            participant.connection_status = RoomParticipant.CONNECTION_CONNECTED
            if is_room_host:
                participant.role = RoomParticipant.ROLE_HOST
                participant.save(update_fields=['status', 'joined_at', 'connection_status', 'role'])
            else:
                participant.save(update_fields=['status', 'joined_at', 'connection_status'])
        else:
            RoomParticipant.objects.create(
                room=room,
                user=self.user,
                role=role,
                status=RoomParticipant.STATUS_JOINED,
                joined_at=timezone.now(),
                connection_status=RoomParticipant.CONNECTION_CONNECTED,
            )

    @database_sync_to_async
    def _set_connection_status(self, room, conn_status):
        from rooms.models import RoomParticipant
        RoomParticipant.objects.filter(
            room=room, user=self.user, status=RoomParticipant.STATUS_JOINED
        ).update(connection_status=conn_status)

    @database_sync_to_async
    def _leave_room(self, room):
        from rooms.models import RoomParticipant
        RoomParticipant.objects.filter(
            room=room, user=self.user, status=RoomParticipant.STATUS_JOINED
        ).update(
            status=RoomParticipant.STATUS_LEFT,
            left_at=timezone.now(),
            connection_status=RoomParticipant.CONNECTION_DISCONNECTED,
        )

    @database_sync_to_async
    def _is_host(self, room):
        from rooms.models import RoomParticipant
        if room.host_id == self.user.id:
            return True
        return RoomParticipant.objects.filter(
            room=room, user=self.user,
            role__in=[RoomParticipant.ROLE_HOST, RoomParticipant.ROLE_CO_HOST],
            status=RoomParticipant.STATUS_JOINED,
        ).exists()

    @database_sync_to_async
    def _is_participant(self, room):
        from rooms.models import RoomParticipant
        if room.host_id == self.user.id:
            return True
        return RoomParticipant.objects.filter(
            room=room, user=self.user,
            status=RoomParticipant.STATUS_JOINED,
        ).exists()

    @database_sync_to_async
    def _get_host_info(self, room):
        host = room.host
        if not host:
            return {"id": "", "username": "", "full_name": ""}
        return {
            "id": str(host.id),
            "username": host.username,
            "full_name": getattr(host, 'full_name', '') or host.username,
        }

    @database_sync_to_async
    def _save_chat_message(self, room, content):
        from rooms.models import RoomMessage
        profile = getattr(self.user, 'profile', None)
        avatar_url = getattr(profile, 'avatar_url', '') or ''
        full_name = getattr(self.user, 'full_name', '') or self.user.username
        msg = RoomMessage.objects.create(
            room=room,
            sender=self.user,
            content=content,
            message_type=RoomMessage.MESSAGE_TYPE_TEXT,
        )
        return {
            "id": str(msg.id),
            "user_id": str(self.user.id),
            "username": self.user.username,
            "full_name": full_name,
            "avatar_url": avatar_url,
            "message": content,
            "timestamp": msg.created_at.isoformat(),
        }

    @database_sync_to_async
    def _get_recent_messages(self, room, limit=50):
        from rooms.models import RoomMessage
        messages = RoomMessage.objects.filter(
            room=room, is_deleted=False
        ).select_related('sender__profile').order_by('-created_at')[:limit]
        result = []
        for msg in reversed(messages):
            profile = getattr(msg.sender, 'profile', None) if msg.sender else None
            avatar_url = getattr(profile, 'avatar_url', '') or ''
            full_name = (getattr(msg.sender, 'full_name', '') or msg.sender.username) if msg.sender else 'System'
            result.append({
                "id": str(msg.id),
                "user_id": str(msg.sender.id) if msg.sender else '',
                "username": msg.sender.username if msg.sender else 'System',
                "full_name": full_name,
                "avatar_url": avatar_url,
                "message": msg.content,
                "timestamp": msg.created_at.isoformat(),
            })
        return result

    @database_sync_to_async
    def _add_tracks_to_queue(self, room, tracks):
        import uuid
        meta = room.content_metadata or {}
        queue = list(meta.get('queue', []))
        user_display = getattr(self.user, 'full_name', '') or self.user.username
        for t in tracks:
            if not isinstance(t, dict):
                continue
            track_id = str(t.get('id', '')).strip()
            if not track_id:
                continue

            item_queue_id = t.get('queue_id') or str(uuid.uuid4())
            if any(str(existing.get('queue_id', '')) == item_queue_id for existing in queue):
                item_queue_id = str(uuid.uuid4())

            provider = t.get('provider') or t.get('playback_provider') or ''
            audio_url = t.get('audio_url') or t.get('stream_url') or ''
            if not provider:
                if 'youtube' in audio_url.lower() or t.get('content_type') == 'youtube':
                    provider = 'youtube'
                else:
                    provider = 'library'

            content_type = t.get('content_type') or ('youtube' if provider == 'youtube' else 'track')
            if provider == 'youtube' and not audio_url:
                audio_url = f"https://www.youtube.com/watch?v={track_id}"
            artwork_url = t.get('artwork_url') or t.get('cover_url') or ''
            if provider == 'youtube' and not artwork_url:
                artwork_url = f"https://img.youtube.com/vi/{track_id}/hqdefault.jpg"

            item = {
                'queue_id': item_queue_id,
                'id': track_id,
                'title': t.get('title') or t.get('track_name') or 'Untitled Track',
                'artist': t.get('artist') or t.get('artist_name') or ('YouTube' if provider == 'youtube' else 'Unknown Artist'),
                'artwork_url': artwork_url,
                'duration': t.get('duration') or '',
                'audio_url': audio_url,
                'provider': provider,
                'content_type': content_type,
                'added_by_id': str(self.user.id),
                'added_by_username': self.user.username,
                'added_by_name': user_display,
            }
            queue.append(item)
        meta['queue'] = queue
        room.content_metadata = meta
        room.save(update_fields=['content_metadata'])
        return queue

    @database_sync_to_async
    def _remove_from_queue(self, room, queue_id=None, index=None, is_host=False):
        meta = room.content_metadata or {}
        queue = list(meta.get('queue', []))
        new_queue = []
        for i, item in enumerate(queue):
            matches = False
            if index is not None and i == index:
                matches = True
            elif queue_id and (str(item.get('queue_id')) == str(queue_id) or str(item.get('id')) == str(queue_id)):
                matches = True

            if matches:
                if is_host or str(item.get('added_by_id')) == str(self.user.id):
                    continue
            new_queue.append(item)
        meta['queue'] = new_queue
        room.content_metadata = meta
        room.save(update_fields=['content_metadata'])
        return new_queue

    @database_sync_to_async
    def _pop_next_from_queue(self, room):
        meta = room.content_metadata or {}
        queue = list(meta.get('queue', []))
        if not queue:
            return None, []
        next_track = queue.pop(0)
        meta['queue'] = queue
        room.content_metadata = meta
        room.save(update_fields=['content_metadata'])
        return next_track, queue

    @database_sync_to_async
    def _get_room_queue(self, room):
        meta = room.content_metadata or {}
        return meta.get('queue', [])

    @database_sync_to_async
    def _update_room_queue(self, room, queue_data):
        meta = room.content_metadata or {}
        meta['queue'] = queue_data
        room.content_metadata = meta
        room.save(update_fields=['content_metadata'])

    @database_sync_to_async
    def _is_controller(self, room):
        return room.host_id == self.user.id

    @database_sync_to_async
    def _transfer_host(self, room):
        from rooms.models import RoomParticipant
        next_p = RoomParticipant.objects.filter(
            room=room, status=RoomParticipant.STATUS_JOINED
        ).exclude(user=self.user).select_related('user').first()
        if next_p:
            next_p.role = RoomParticipant.ROLE_HOST
            next_p.save(update_fields=['role'])
            room.host = next_p.user
            room.save(update_fields=['host'])
            return next_p
        return None

    @database_sync_to_async
    def _end_room(self, room):
        from rooms.models import Room
        room.status = Room.STATUS_ENDED
        room.end_time = timezone.now()
        room.save(update_fields=['status', 'end_time'])

    @database_sync_to_async
    def _get_playback_state(self, room):
        from rooms.models import Room
        from playback.models import RoomPlaybackState
        media_url = ""
        if room.content_id:
            if room.playback_provider in ('youtube', 'youtube-embed') or room.content_type == 'youtube':
                media_url = f"https://www.youtube.com/watch?v={room.content_id}"
            elif room.room_type == Room.ROOM_TYPE_MOVIE:
                media_url = f"/api/v1/library/uploads/movies/{room.content_id}/stream/"
            elif room.room_type == Room.ROOM_TYPE_MUSIC:
                media_url = f"/api/v1/library/uploads/tracks/{room.content_id}/stream/"
        try:
            state = RoomPlaybackState.objects.get(room=room)
        except RoomPlaybackState.DoesNotExist:
            state = RoomPlaybackState.objects.create(
                room=room,
                is_playing=False,
                position_seconds=0.0,
                status='idle',
                version=1,
                current_content={
                    'content_id': room.content_id,
                    'content_type': room.content_type,
                    'content_title': room.content_title,
                    'content_artwork_url': room.content_artwork_url,
                    'playback_provider': room.playback_provider,
                }
            )
        position = state.compute_current_position()
        return {
            "is_playing": state.is_playing,
            "position": position,
            "status": state.status,
            "playback_version": state.version,
            "current_content": state.current_content or {
                'content_id': room.content_id,
                'content_type': room.content_type,
                'content_title': room.content_title,
                'content_artwork_url': room.content_artwork_url,
                'playback_provider': room.playback_provider,
            },
            "media_url": media_url,
        }

    @database_sync_to_async
    def _get_participants(self, room):
        from rooms.models import RoomParticipant
        participants = RoomParticipant.objects.filter(
            room=room, status=RoomParticipant.STATUS_JOINED
        ).select_related('user')
        result = []
        for p in participants:
            profile = getattr(p.user, 'profile', None)
            avatar_url = getattr(profile, 'avatar_url', '') or ''
            result.append({
                "user_id": str(p.user.id),
                "username": p.user.username,
                "full_name": getattr(p.user, 'full_name', '') or p.user.username,
                "avatar_url": avatar_url,
                "role": p.role,
                "is_host": (p.role == RoomParticipant.ROLE_HOST or p.user_id == room.host_id),
                "connection_status": p.connection_status,
                "readiness_state": p.readiness_state,
            })
        return result

    @database_sync_to_async
    def _update_playback_state(self, room, is_playing=None, position=None):
        from playback.models import RoomPlaybackState
        state, _ = RoomPlaybackState.objects.get_or_create(
            room=room,
            defaults={
                'is_playing': False,
                'position_seconds': 0.0,
                'last_updated_at': timezone.now(),
                'updated_by': self.user,
            }
        )
        update_fields = ['last_updated_at', 'updated_by', 'version']
        if is_playing is not None:
            state.is_playing = is_playing
            if is_playing:
                state.status = RoomPlaybackState.STATUS_PLAYING
            else:
                state.status = RoomPlaybackState.STATUS_PAUSED
            update_fields += ['is_playing', 'status']
        if position is not None:
            state.position_seconds = position
            update_fields.append('position_seconds')
        state.last_updated_at = timezone.now()
        state.updated_by = self.user
        state.version = state.version + 1
        state.save(update_fields=update_fields)
        return state.version, state.status

    @database_sync_to_async
    def _compute_position(self, room):
        from playback.models import RoomPlaybackState
        try:
            state = RoomPlaybackState.objects.get(room=room)
            return state.compute_current_position()
        except RoomPlaybackState.DoesNotExist:
            return 0.0

    @database_sync_to_async
    def _update_room_content(self, room, content_id, content_type, content_title="", content_artwork_url="", playback_provider="", media_url="", is_playing=True):
        from playback.models import RoomPlaybackState, PlaybackEvent
        room.content_id = str(content_id or '')
        room.content_type = str(content_type or '')
        update_fields = ['content_id', 'content_type']
        if content_title:
            room.content_title = content_title
            update_fields.append('content_title')
        if content_artwork_url:
            room.content_artwork_url = content_artwork_url
            update_fields.append('content_artwork_url')
        if playback_provider:
            room.playback_provider = playback_provider
            update_fields.append('playback_provider')
        room.save(update_fields=update_fields)

        state, _ = RoomPlaybackState.objects.get_or_create(
            room=room,
            defaults={
                'is_playing': is_playing, 'position_seconds': 0.0,
                'last_updated_at': timezone.now(), 'updated_by': self.user,
            }
        )
        state.current_content = {
            'content_id': content_id,
            'content_type': content_type,
            'content_title': content_title or room.content_title,
            'content_artwork_url': content_artwork_url or room.content_artwork_url,
            'playback_provider': playback_provider or room.playback_provider,
            'media_url': media_url,
        }
        state.position_seconds = 0.0
        state.is_playing = is_playing
        state.status = RoomPlaybackState.STATUS_PLAYING if is_playing else RoomPlaybackState.STATUS_PAUSED
        state.last_updated_at = timezone.now()
        state.updated_by = self.user
        state.version += 1
        state.save(update_fields=[
            'current_content', 'position_seconds', 'is_playing', 'status',
            'last_updated_at', 'updated_by', 'version'
        ])
        try:
            PlaybackEvent.objects.create(
                room=room,
                actor=self.user,
                event_type=PlaybackEvent.EVENT_SEEK,
                sequence_number=state.version,
                previous_position=0.0,
                new_position=0.0,
                playback_state_version=state.version,
                payload={'content_changed': True, 'content_id': content_id, 'content_type': content_type},
            )
        except Exception:
            pass
        return state.version

    async def _send_error(self, message):
        await self.send(json.dumps({"type": "error", "message": message}))
