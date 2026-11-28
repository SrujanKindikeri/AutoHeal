"use client";

import { useState, useRef, useEffect, useCallback } from "react";

export interface WebRTCMeshProps {
  roomId: string;
  currentUserId?: string;
  socketRef: React.RefObject<WebSocket | null>;
  participants?: Array<{ user: string; username: string }>;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
  ],
};

export function useWebRTCMesh({
  roomId,
  currentUserId,
  socketRef,
  participants = [],
}: WebRTCMeshProps) {
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [micLoading, setMicLoading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [participantCameraStates, setParticipantCameraStates] = useState<Record<string, boolean>>({});
  const [participantMicStates, setParticipantMicStates] = useState<Record<string, boolean>>({});

  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Record<string, RTCPeerConnection>>({});
  const pendingCandidatesRef = useRef<Record<string, RTCIceCandidateInit[]>>({});
  const isRenegotiatingRef = useRef<Record<string, boolean>>({});

  // Cleanly broadcast camera or mic status changes to WebSocket
  const sendRoomMediaState = useCallback(
    (type: "camera_state" | "mic_state", value: boolean) => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify(
            type === "camera_state"
              ? { type: "camera_state", is_camera_on: value }
              : { type: "mic_state", is_mic_on: value }
          )
        );
      }
    },
    [socketRef]
  );

  // Send a WebRTC signaling payload to a specific participant
  const sendSignal = useCallback(
    (targetUserId: string, signal: any) => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: "webrtc_signal",
            target_user_id: targetUserId,
            signal,
          })
        );
      }
    },
    [socketRef]
  );

  // Close and cleanup a specific peer connection
  const closePeerConnection = useCallback((remoteUserId: string) => {
    const pc = peerConnectionsRef.current[remoteUserId];
    if (pc) {
      try {
        pc.ontrack = null;
        pc.onicecandidate = null;
        pc.onconnectionstatechange = null;
        pc.close();
      } catch {
        // ignore
      }
      delete peerConnectionsRef.current[remoteUserId];
    }
    delete pendingCandidatesRef.current[remoteUserId];
    delete isRenegotiatingRef.current[remoteUserId];

    setRemoteStreams((prev) => {
      if (!prev[remoteUserId]) return prev;
      const copy = { ...prev };
      delete copy[remoteUserId];
      return copy;
    });
  }, []);

  // Create or retrieve an existing RTCPeerConnection for a remote peer
  const getOrCreatePeerConnection = useCallback(
    (remoteUserId: string): RTCPeerConnection => {
      if (peerConnectionsRef.current[remoteUserId]) {
        return peerConnectionsRef.current[remoteUserId];
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);
      peerConnectionsRef.current[remoteUserId] = pc;
      pendingCandidatesRef.current[remoteUserId] = [];

      // Add existing local tracks to the newly created peer connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          try {
            pc.addTrack(track, localStreamRef.current!);
          } catch {
            // track might already be attached
          }
        });
      }

      // Handle ICE Candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal(remoteUserId, {
            type: "candidate",
            candidate: event.candidate.toJSON(),
          });
        }
      };

      // Handle Remote Tracks
      pc.ontrack = (event) => {
        const stream = event.streams && event.streams[0] ? event.streams[0] : new MediaStream([event.track]);
        setRemoteStreams((prev) => {
          const existing = prev[remoteUserId];
          if (existing) {
            const tracks = existing.getTracks();
            if (!tracks.some((t) => t.id === event.track.id)) {
              existing.addTrack(event.track);
            }
            return { ...prev, [remoteUserId]: new MediaStream(existing.getTracks()) };
          }
          return { ...prev, [remoteUserId]: stream };
        });

        event.track.onunmute = () => {
          setRemoteStreams((prev) => {
            const s = prev[remoteUserId];
            return s ? { ...prev, [remoteUserId]: new MediaStream(s.getTracks()) } : prev;
          });
        };
      };

      // Monitor connection state
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "closed") {
          closePeerConnection(remoteUserId);
        }
      };

      return pc;
    },
    [closePeerConnection, sendSignal]
  );

  // Initiate an SDP offer to a target participant
  const initiateOffer = useCallback(
    async (targetUserId: string) => {
      if (!currentUserId || !targetUserId || targetUserId === currentUserId) return;
      try {
        const pc = getOrCreatePeerConnection(targetUserId);
        if (pc.signalingState !== "stable") {
          return;
        }
        isRenegotiatingRef.current[targetUserId] = true;
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);
        sendSignal(targetUserId, {
          type: "offer",
          sdp: offer.sdp,
        });
      } catch (err) {
        console.warn(`[WebRTC] Failed to create offer to ${targetUserId}:`, err);
      } finally {
        isRenegotiatingRef.current[targetUserId] = false;
      }
    },
    [currentUserId, getOrCreatePeerConnection, sendSignal]
  );

  // Synchronize local tracks to all active peer connections
  const syncLocalTracksToAllPeers = useCallback(
    (newStream: MediaStream | null) => {
      // Ensure all participants have peer connections
      participants.forEach((p) => {
        if (p.user && p.user !== currentUserId) {
          getOrCreatePeerConnection(p.user);
        }
      });

      const activePeers = Object.entries(peerConnectionsRef.current);

      activePeers.forEach(([remoteUserId, pc]) => {
        if (!newStream) {
          // No local stream: disable/stop all senders
          pc.getSenders().forEach((sender) => {
            if (sender.track) {
              sender.track.enabled = false;
            }
          });
          return;
        }

        const newTracks = newStream.getTracks();
        const senders = pc.getSenders();

        newTracks.forEach((track) => {
          const matchingSender = senders.find((s) => s.track && s.track.kind === track.kind);
          if (matchingSender) {
            matchingSender.replaceTrack(track).catch(() => {});
          } else {
            try {
              pc.addTrack(track, newStream);
            } catch {
              // track might already be present
            }
          }
        });

        // Trigger renegotiation offer when tracks were updated so the remote peer receives video/audio immediately
        if (currentUserId && remoteUserId !== currentUserId) {
          initiateOffer(remoteUserId);
        }
      });
    },
    [currentUserId, getOrCreatePeerConnection, initiateOffer, participants]
  );

  // Toggle Camera
  const toggleCamera = useCallback(async () => {
    setCameraLoading(true);
    setMediaError(null);

    if (isCameraOn) {
      // Turn Camera OFF
      if (localStreamRef.current) {
        const videoTracks = localStreamRef.current.getVideoTracks();
        videoTracks.forEach((track) => {
          track.stop();
          localStreamRef.current?.removeTrack(track);
        });

        if (localStreamRef.current.getTracks().length === 0) {
          localStreamRef.current = null;
          setLocalStream(null);
        } else {
          setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
        }
      }
      setIsCameraOn(false);
      sendRoomMediaState("camera_state", false);
      syncLocalTracksToAllPeers(localStreamRef.current);
      setCameraLoading(false);
    } else {
      // Turn Camera ON
      try {
        if (!navigator?.mediaDevices?.getUserMedia) {
          throw new Error("Camera is not supported on this browser or connection.");
        }
        const videoStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: "user",
          },
          audio: false,
        });

        const newVideoTrack = videoStream.getVideoTracks()[0];
        if (!newVideoTrack) {
          throw new Error("No video camera track was detected.");
        }

        let combined: MediaStream;
        if (localStreamRef.current) {
          localStreamRef.current.addTrack(newVideoTrack);
          combined = new MediaStream(localStreamRef.current.getTracks());
        } else {
          combined = new MediaStream([newVideoTrack]);
        }
        localStreamRef.current = combined;
        setLocalStream(combined);
        setIsCameraOn(true);
        sendRoomMediaState("camera_state", true);
        syncLocalTracksToAllPeers(combined);
      } catch (err: any) {
        const msg =
          err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError"
            ? "Camera permission denied. Please allow camera access in your browser."
            : err?.message || "Could not access camera.";
        setMediaError(msg);
      } finally {
        setCameraLoading(false);
      }
    }
  }, [isCameraOn, sendRoomMediaState, syncLocalTracksToAllPeers]);

  // Toggle Microphone
  const toggleMic = useCallback(async () => {
    setMicLoading(true);
    setMediaError(null);

    if (isMicOn) {
      // Turn Mic OFF
      if (localStreamRef.current) {
        const audioTracks = localStreamRef.current.getAudioTracks();
        audioTracks.forEach((track) => {
          track.enabled = false;
        });
      }
      setIsMicOn(false);
      sendRoomMediaState("mic_state", false);
      setMicLoading(false);
    } else {
      // Turn Mic ON
      const existingAudioTrack = localStreamRef.current?.getAudioTracks()[0];
      if (existingAudioTrack && existingAudioTrack.readyState === "live") {
        existingAudioTrack.enabled = true;
        setIsMicOn(true);
        sendRoomMediaState("mic_state", true);
        setMicLoading(false);
        return;
      }

      try {
        if (!navigator?.mediaDevices?.getUserMedia) {
          throw new Error("Microphone is not supported on this browser.");
        }
        const audioStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });

        const newAudioTrack = audioStream.getAudioTracks()[0];
        if (!newAudioTrack) {
          throw new Error("No microphone track was detected.");
        }

        let combined: MediaStream;
        if (localStreamRef.current) {
          localStreamRef.current.addTrack(newAudioTrack);
          combined = new MediaStream(localStreamRef.current.getTracks());
        } else {
          combined = new MediaStream([newAudioTrack]);
        }
        localStreamRef.current = combined;
        setLocalStream(combined);
        setIsMicOn(true);
        sendRoomMediaState("mic_state", true);
        syncLocalTracksToAllPeers(combined);
      } catch (err: any) {
        const msg =
          err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError"
            ? "Microphone permission denied. Please allow microphone access in your browser."
            : err?.message || "Could not access microphone.";
        setMediaError(msg);
      } finally {
        setMicLoading(false);
      }
    }
  }, [isMicOn, sendRoomMediaState, syncLocalTracksToAllPeers]);

  // Process incoming WebSocket messages for WebRTC signaling and participant states
  const handleIncomingSignal = useCallback(
    async (data: any) => {
      const msgType = data.type || data.event;

      // 1. WebRTC Signaling Dispatcher
      if (msgType === "webrtc_signal") {
        const senderId = String(data.sender_id || "");
        const targetId = data.target_user_id ? String(data.target_user_id) : null;
        const signal = data.signal;

        if (!senderId || !signal) return;
        // If message is targeted to a specific user, verify it's for me
        if (targetId && currentUserId && targetId !== currentUserId) return;

        const pc = getOrCreatePeerConnection(senderId);

        try {
          // Handle Offer with Perfect Negotiation
          if (signal.type === "offer") {
            const isPolite = String(currentUserId) > String(senderId);
            const offerCollision = isRenegotiatingRef.current[senderId] || pc.signalingState !== "stable";
            if (offerCollision) {
              if (!isPolite) {
                // Impolite peer ignores colliding offer
                return;
              }
              try {
                await pc.setLocalDescription({ type: "rollback" });
              } catch {
                // rollback might not be supported or needed
              }
            }

            await pc.setRemoteDescription(new RTCSessionDescription({ type: "offer", sdp: signal.sdp }));

            // Process any queued ICE candidates that arrived before the offer
            const queued = pendingCandidatesRef.current[senderId] || [];
            while (queued.length > 0) {
              const cand = queued.shift();
              if (cand) await pc.addIceCandidate(new RTCIceCandidate(cand));
            }

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);

            sendSignal(senderId, {
              type: "answer",
              sdp: answer.sdp,
            });
          }
          // Handle Answer
          else if (signal.type === "answer") {
            if (pc.signalingState === "have-local-offer") {
              await pc.setRemoteDescription(new RTCSessionDescription({ type: "answer", sdp: signal.sdp }));

              // Process queued candidates
              const queued = pendingCandidatesRef.current[senderId] || [];
              while (queued.length > 0) {
                const cand = queued.shift();
                if (cand) await pc.addIceCandidate(new RTCIceCandidate(cand));
              }
            }
          }
          // Handle Candidate
          else if (signal.type === "candidate" && signal.candidate) {
            if (pc.remoteDescription && pc.remoteDescription.type) {
              await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
            } else {
              if (!pendingCandidatesRef.current[senderId]) {
                pendingCandidatesRef.current[senderId] = [];
              }
              pendingCandidatesRef.current[senderId].push(signal.candidate);
            }
          }
        } catch (err) {
          console.warn(`[WebRTC] Signal handling error from ${senderId}:`, err);
        }
      }

      // 2. Camera state change from a peer
      else if (msgType === "camera_state" || msgType === "room.camera_state") {
        const userId = String(data.user_id || "");
        if (userId) {
          setParticipantCameraStates((prev) => ({
            ...prev,
            [userId]: Boolean(data.is_camera_on),
          }));
          if (data.is_camera_on && currentUserId && userId !== currentUserId) {
            getOrCreatePeerConnection(userId);
          }
        }
      }

      // 3. Mic state change from a peer
      else if (msgType === "mic_state" || msgType === "room.mic_state") {
        const userId = String(data.user_id || "");
        if (userId) {
          setParticipantMicStates((prev) => ({
            ...prev,
            [userId]: Boolean(data.is_mic_on),
          }));
          if (data.is_mic_on && currentUserId && userId !== currentUserId) {
            getOrCreatePeerConnection(userId);
          }
        }
      }

      // 4. Participant Joined: Initiate call immediately so new participant gets video/audio
      else if (msgType === "participant_joined" || msgType === "participant:joined") {
        const newUserId = String(data.user_id || "");
        if (newUserId && currentUserId && newUserId !== currentUserId) {
          getOrCreatePeerConnection(newUserId);
          setTimeout(() => {
            initiateOffer(newUserId);
          }, 60);
        }
      }

      // 5. Participant Left: Clean up peer connection
      else if (msgType === "participant_left" || msgType === "participant:left") {
        const leftUserId = String(data.user_id || "");
        if (leftUserId) {
          closePeerConnection(leftUserId);
        }
      }
    },
    [closePeerConnection, currentUserId, getOrCreatePeerConnection, initiateOffer, sendSignal]
  );

  // Auto-connect to existing room participants when camera/mic is toggled on or participants list changes
  useEffect(() => {
    if (!currentUserId) return;

    participants.forEach((p) => {
      if (p.user && p.user !== currentUserId) {
        if (!peerConnectionsRef.current[p.user]) {
          getOrCreatePeerConnection(p.user);
        }
        if (isCameraOn || isMicOn) {
          initiateOffer(p.user);
        }
      }
    });
  }, [currentUserId, isCameraOn, isMicOn, initiateOffer, getOrCreatePeerConnection, participants]);

  // Clean up all local media tracks and peer connections on unmount
  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }
      Object.keys(peerConnectionsRef.current).forEach((uid) => {
        closePeerConnection(uid);
      });
    };
  }, [closePeerConnection]);

  return {
    isCameraOn,
    isMicOn,
    cameraLoading,
    micLoading,
    mediaError,
    setMediaError,
    localStream,
    remoteStreams,
    participantCameraStates,
    participantMicStates,
    toggleCamera,
    toggleMic,
    handleIncomingSignal,
  };
}
