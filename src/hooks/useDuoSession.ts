import type { DataConnection, MediaConnection, Peer } from 'peerjs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DUO_CHUNK_SIZE,
  DUO_MAX_SLOT_INDEX,
  ShotChunkReassembler,
  chunkBlob,
  generateRoomCode,
  isDuoMessage,
  isValidRoomCode,
  normalizeRoomCode,
  roomCodeToPeerId,
  sanitizeDuoSyncConfig,
  type DuoMessage,
  type ReassembledShotEvent,
  type TransferProgressInfo,
} from '../lib/duoProtocol';
import type {
  CapturedShot,
  DuoConnectionStatus,
  DuoRole,
  DuoSplitMode,
  DuoSyncConfig,
} from '../types/booth';

const CONNECT_TIMEOUT_MS = 22_000;
const MAX_JOIN_RETRIES = 3;
const MAX_SIGNALING_RECONNECTS = 6;
const MAX_MEDIA_RETRIES = 3;
const MEDIA_WATCHDOG_MS = 6_000;
const HEARTBEAT_INTERVAL_MS = 5_000;
const HEARTBEAT_STALE_RESTART_MS = 18_000;
const HEARTBEAT_DEAD_MS = 28_000;
const ICE_DISCONNECTED_GRACE_MS = 4_000;
const ICE_RESTART_COOLDOWN_MS = 6_000;

// Preview video stream caps: keeps live viewfinder smooth on 4G/5G & TURN while
// full-resolution stills + bursts transfer reliably over the DataChannel.
const PREVIEW_MAX_BITRATE_BPS = 200_000;
const PREVIEW_SCALE_DOWN_BY = 2;
const PREVIEW_MAX_FRAMERATE = 15;

// DataChannel backpressure thresholds for chunked shot + Live Photo burst uploads
const DC_HIGH_WATER_BYTES = 256 * 1024;
const DC_LOW_WATER_BYTES = 128 * 1024;
const DC_DRAIN_SAFETY_TIMEOUT_MS = 15_000;

function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    // Free public OpenRelay TURN fallback for mobile 4G/5G CGNAT & strict Wi-Fi routers
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
  ];

  // Optional custom TURN relay via Vite env vars (e.g. Metered free tier)
  const customUrl = import.meta.env.VITE_TURN_URL as string | undefined;
  const customUser = import.meta.env.VITE_TURN_USERNAME as string | undefined;
  const customCred = import.meta.env.VITE_TURN_CREDENTIAL as string | undefined;
  if (customUrl) {
    servers.unshift({
      urls: customUrl.split(',').map((u) => u.trim()).filter(Boolean),
      ...(customUser ? { username: customUser } : {}),
      ...(customCred ? { credential: customCred } : {}),
    });
  }

  return servers;
}

const PEER_RTC_CONFIG: RTCConfiguration = {
  iceServers: buildIceServers(),
  iceCandidatePoolSize: 0,
  bundlePolicy: 'max-bundle',
};

function applyPreviewVideoConstraints(sender: RTCRtpSender): void {
  if (
    typeof sender.getParameters !== 'function' ||
    typeof sender.setParameters !== 'function'
  ) {
    return;
  }
  try {
    const params = sender.getParameters();
    if (!params.encodings || params.encodings.length === 0) {
      params.encodings = [{}];
    }
    params.encodings[0] = {
      ...params.encodings[0],
      maxBitrate: PREVIEW_MAX_BITRATE_BPS,
      scaleResolutionDownBy: PREVIEW_SCALE_DOWN_BY,
      maxFramerate: PREVIEW_MAX_FRAMERATE,
    };
    void sender.setParameters(params).catch(() => {
      // Some mobile browsers reject scaleResolutionDownBy or maxFramerate —
      // retry with maxBitrate only.
      try {
        const retryParams = sender.getParameters();
        if (!retryParams.encodings || retryParams.encodings.length === 0) {
          retryParams.encodings = [{}];
        }
        retryParams.encodings[0] = {
          ...retryParams.encodings[0],
          maxBitrate: PREVIEW_MAX_BITRATE_BPS,
        };
        void sender.setParameters(retryParams).catch(() => {});
      } catch {
        // Non-fatal
      }
    });
  } catch {
    // Non-fatal
  }
}

function attachIceRecovery(
  pc: RTCPeerConnection,
  isStale: () => boolean,
): () => void {
  let disconnectedTimer: number | null = null;
  let lastRestartAt = 0;

  const clearDisconnectedTimer = () => {
    if (disconnectedTimer !== null) {
      window.clearTimeout(disconnectedTimer);
      disconnectedTimer = null;
    }
  };

  const triggerRestart = () => {
    if (isStale() || pc.connectionState === 'closed') return;
    const now = Date.now();
    if (now - lastRestartAt < ICE_RESTART_COOLDOWN_MS) return;
    lastRestartAt = now;
    if (typeof pc.restartIce === 'function') {
      try {
        pc.restartIce();
      } catch {
        // Ignore if PeerConnection is mid-transition
      }
    }
  };

  const onIceStateChange = () => {
    if (isStale()) return;
    const state = pc.iceConnectionState;
    if (state === 'connected' || state === 'completed') {
      clearDisconnectedTimer();
    } else if (state === 'failed') {
      clearDisconnectedTimer();
      triggerRestart();
    } else if (state === 'disconnected') {
      if (disconnectedTimer === null) {
        disconnectedTimer = window.setTimeout(() => {
          disconnectedTimer = null;
          if (!isStale() && pc.iceConnectionState === 'disconnected') {
            triggerRestart();
          }
        }, ICE_DISCONNECTED_GRACE_MS);
      }
    }
  };

  pc.addEventListener('iceconnectionstatechange', onIceStateChange);
  return () => {
    clearDisconnectedTimer();
    pc.removeEventListener('iceconnectionstatechange', onIceStateChange);
  };
}

export interface DuoSessionCallbacks {
  getHostSyncConfig: () => DuoSyncConfig;
  onRemoteConfig?: (config: DuoSyncConfig) => void;
  onRemoteCountdown?: (
    slotIndex: number,
    secondsLeft: number | null,
    totalSlots: number,
  ) => void;
  onRemoteFlash?: (slotIndex: number) => void;
  onRemoteShot?: (event: ReassembledShotEvent) => void;
  onRemoteSwapSlots?: (fromIndex: number, toIndex: number) => void;
  onRemoteClearShots?: () => void;
  onRemoteEnterPrint?: () => void;
}

export interface DuoSessionController {
  role: DuoRole;
  status: DuoConnectionStatus;
  roomCode: string | null;
  errorMessage: string | null;
  remoteStream: MediaStream | null;
  splitMode: DuoSplitMode;
  swapSides: boolean;
  transferProgress: TransferProgressInfo | null;
  isConnected: boolean;
  isSendingShot: boolean;
  setSplitMode: (mode: DuoSplitMode) => void;
  toggleSwapSides: () => void;
  createRoom: () => Promise<string | null>;
  joinRoom: (rawCode: string) => Promise<boolean>;
  leaveRoom: () => void;
  publishLocalStream: (stream: MediaStream | null) => void;
  sendConfig: (config: DuoSyncConfig) => void;
  sendCountdownTick: (
    slotIndex: number,
    secondsLeft: number | null,
    totalSlots: number,
  ) => void;
  sendShutterFlash: (slotIndex: number) => void;
  sendCapturedShot: (slotIndex: number, shot: CapturedShot) => Promise<void>;
  sendSwapSlots: (fromIndex: number, toIndex: number) => void;
  sendClearShots: () => void;
  sendEnterPrint: () => void;
}

function createPlaceholderVideoStream(): {
  stream: MediaStream;
  cleanup: () => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  let tick = 0;
  const paintFrame = () => {
    if (!ctx) return;
    // Slight 1-LSB luminance toggle guarantees Safari & Chromium emit a real
    // keyframe after captureStream() so ICE/DTLS/SRTP completes immediately.
    ctx.fillStyle = tick % 2 === 0 ? '#161513' : '#171614';
    ctx.fillRect(0, 0, 16, 16);
    tick += 1;
  };
  paintFrame();
  const stream =
    typeof canvas.captureStream === 'function'
      ? canvas.captureStream(1)
      : new MediaStream();
  paintFrame();
  const keepaliveId =
    typeof window !== 'undefined'
      ? window.setInterval(paintFrame, 1000)
      : null;
  return {
    stream,
    cleanup: () => {
      if (keepaliveId !== null) {
        window.clearInterval(keepaliveId);
      }
      stream.getTracks().forEach((t) => t.stop());
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}

function extractVideoOnlyStream(source: MediaStream): MediaStream {
  const videoTracks = source.getVideoTracks();
  return new MediaStream(videoTracks);
}

async function waitForDataChannelDrain(conn: DataConnection): Promise<void> {
  const dc = (conn as unknown as { dataChannel?: RTCDataChannel }).dataChannel;
  if (!dc || dc.readyState !== 'open') return;
  if (dc.bufferedAmount <= DC_HIGH_WATER_BYTES) return;

  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      dc.removeEventListener('bufferedamountlow', finish);
      dc.removeEventListener('close', finish);
      dc.removeEventListener('error', finish);
      resolve();
    };

    try {
      dc.bufferedAmountLowThreshold = DC_LOW_WATER_BYTES;
    } catch {
      // Ignore if read-only in a non-standard environment
    }

    const safetyTimer = window.setTimeout(finish, DC_DRAIN_SAFETY_TIMEOUT_MS);
    dc.addEventListener('bufferedamountlow', finish, { once: true });
    dc.addEventListener('close', finish, { once: true });
    dc.addEventListener('error', finish, { once: true });

    // Re-check after attaching listeners in case buffer drained synchronously
    if (dc.bufferedAmount <= DC_LOW_WATER_BYTES || dc.readyState !== 'open') {
      finish();
    }
  });
}

/**
 * Manages a direct P2P WebRTC Duo Booth session (PeerJS signaling + encrypted
 * MediaConnection + reliable chunked DataChannel). Lives at App scope so the
 * connection persists seamlessly across Card -> Shoot -> Print.
 */
export function useDuoSession(callbacks: DuoSessionCallbacks): DuoSessionController {
  const [role, setRole] = useState<DuoRole>('solo');
  const [status, setStatus] = useState<DuoConnectionStatus>('idle');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [splitMode, setSplitModeState] = useState<DuoSplitMode>('side-by-side');
  const [swapSides, setSwapSidesState] = useState(false);
  const [transferProgress, setTransferProgress] =
    useState<TransferProgressInfo | null>(null);
  const [isSendingShot, setIsSendingShot] = useState(false);

  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const peerRef = useRef<Peer | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const mediaConnRef = useRef<MediaConnection | null>(null);
  const dataPcCleanupRef = useRef<(() => void) | null>(null);
  const mediaPcCleanupRef = useRef<(() => void) | null>(null);
  const trackRetryTimerRef = useRef<number | null>(null);
  const signalingReconnectTimerRef = useRef<number | null>(null);
  const joinRetryTimerRef = useRef<number | null>(null);
  const mediaWatchdogTimerRef = useRef<number | null>(null);
  const mediaRetryTimerRef = useRef<number | null>(null);
  const heartbeatIntervalRef = useRef<number | null>(null);
  const lastRemoteActivityRef = useRef<number>(Date.now());
  const hasRemoteStreamRef = useRef<boolean>(false);
  const mediaRetryCountRef = useRef<number>(0);
  const localVideoStreamRef = useRef<MediaStream | null>(null);
  const placeholderRef = useRef<{ stream: MediaStream; cleanup: () => void } | null>(
    null,
  );
  const reassemblerRef = useRef<ShotChunkReassembler>(new ShotChunkReassembler());
  const connectTimerRef = useRef<number | null>(null);
  const sessionTokenRef = useRef(0);
  const activeSendsRef = useRef(0);
  const roleRef = useRef<DuoRole>('solo');
  roleRef.current = role;
  const splitModeRef = useRef<DuoSplitMode>('side-by-side');
  splitModeRef.current = splitMode;
  const swapSidesRef = useRef(false);
  swapSidesRef.current = swapSides;

  const clearConnectTimer = useCallback(() => {
    if (connectTimerRef.current !== null) {
      window.clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
  }, []);

  const clearTrackRetryTimer = useCallback(() => {
    if (trackRetryTimerRef.current !== null) {
      window.clearTimeout(trackRetryTimerRef.current);
      trackRetryTimerRef.current = null;
    }
  }, []);

  const clearSignalingReconnectTimer = useCallback(() => {
    if (signalingReconnectTimerRef.current !== null) {
      window.clearTimeout(signalingReconnectTimerRef.current);
      signalingReconnectTimerRef.current = null;
    }
  }, []);

  const clearJoinRetryTimer = useCallback(() => {
    if (joinRetryTimerRef.current !== null) {
      window.clearTimeout(joinRetryTimerRef.current);
      joinRetryTimerRef.current = null;
    }
  }, []);

  const clearMediaTimers = useCallback(() => {
    if (mediaWatchdogTimerRef.current !== null) {
      window.clearTimeout(mediaWatchdogTimerRef.current);
      mediaWatchdogTimerRef.current = null;
    }
    if (mediaRetryTimerRef.current !== null) {
      window.clearTimeout(mediaRetryTimerRef.current);
      mediaRetryTimerRef.current = null;
    }
  }, []);

  const clearHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current !== null) {
      window.clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  }, []);

  const ensurePlaceholderStream = useCallback((): MediaStream => {
    const existing = placeholderRef.current;
    if (
      existing &&
      existing.stream.getVideoTracks().some((t) => t.readyState === 'live')
    ) {
      return existing.stream;
    }
    existing?.cleanup();
    placeholderRef.current = createPlaceholderVideoStream();
    return placeholderRef.current.stream;
  }, []);

  const getOutgoingStream = useCallback((): MediaStream => {
    const live = localVideoStreamRef.current;
    if (live && live.getVideoTracks().some((t) => t.readyState === 'live')) {
      return extractVideoOnlyStream(live);
    }
    return ensurePlaceholderStream();
  }, [ensurePlaceholderStream]);

  const replaceActiveMediaTrack = useCallback(
    (nextStream: MediaStream | null, attempt = 0) => {
      clearTrackRetryTimer();
      const call = mediaConnRef.current;
      if (!call) return;
      const pc = (call as unknown as { peerConnection?: RTCPeerConnection })
        .peerConnection;
      if (!pc || pc.connectionState === 'closed') return;

      const liveTrack =
        nextStream?.getVideoTracks().find((t) => t.readyState === 'live') ??
        ensurePlaceholderStream().getVideoTracks()[0] ??
        null;
      if (!liveTrack) return;

      const transceivers =
        typeof pc.getTransceivers === 'function' ? pc.getTransceivers() : [];
      const videoTransceiver = transceivers.find(
        (t) =>
          t.sender.track?.kind === 'video' ||
          t.receiver.track?.kind === 'video',
      );
      const senders = pc.getSenders();
      const videoSender =
        videoTransceiver?.sender ??
        senders.find((s) => s.track?.kind === 'video') ??
        senders[0];

      if (!videoSender || typeof videoSender.replaceTrack !== 'function') {
        // PeerJS may still be initializing the RTCPeerConnection senders asynchronously
        if (attempt < 6) {
          trackRetryTimerRef.current = window.setTimeout(() => {
            trackRetryTimerRef.current = null;
            replaceActiveMediaTrack(localVideoStreamRef.current, attempt + 1);
          }, 250);
        }
        return;
      }

      if (videoSender.track === liveTrack) {
        applyPreviewVideoConstraints(videoSender);
        return;
      }

      void videoSender
        .replaceTrack(liveTrack)
        .then(() => {
          applyPreviewVideoConstraints(videoSender);
        })
        .catch(() => {
          if (attempt < 4) {
            trackRetryTimerRef.current = window.setTimeout(() => {
              trackRetryTimerRef.current = null;
              replaceActiveMediaTrack(localVideoStreamRef.current, attempt + 1);
            }, 350);
          }
        });
    },
    [clearTrackRetryTimer, ensurePlaceholderStream],
  );

  const teardownConnections = useCallback(
    (notifyPeer = false) => {
      sessionTokenRef.current += 1;
      clearConnectTimer();
      clearTrackRetryTimer();
      clearSignalingReconnectTimer();
      clearJoinRetryTimer();
      clearMediaTimers();
      clearHeartbeat();

      if (dataPcCleanupRef.current) {
        dataPcCleanupRef.current();
        dataPcCleanupRef.current = null;
      }

      if (mediaPcCleanupRef.current) {
        mediaPcCleanupRef.current();
        mediaPcCleanupRef.current = null;
      }

      if (notifyPeer && dataConnRef.current?.open) {
        try {
          dataConnRef.current.send({ type: 'LEAVE' } satisfies DuoMessage);
        } catch {
          // Ignore send failure during teardown
        }
      }

      try {
        dataConnRef.current?.close();
      } catch {
        // Ignore
      }
      dataConnRef.current = null;

      try {
        mediaConnRef.current?.close();
      } catch {
        // Ignore
      }
      mediaConnRef.current = null;

      try {
        peerRef.current?.destroy();
      } catch {
        // Ignore
      }
      peerRef.current = null;

      placeholderRef.current?.cleanup();
      placeholderRef.current = null;

      reassemblerRef.current.clear();
      activeSendsRef.current = 0;
      hasRemoteStreamRef.current = false;
      mediaRetryCountRef.current = 0;
      setRemoteStream(null);
      setTransferProgress(null);
      setIsSendingShot(false);
    },
    [
      clearConnectTimer,
      clearHeartbeat,
      clearJoinRetryTimer,
      clearMediaTimers,
      clearSignalingReconnectTimer,
      clearTrackRetryTimer,
    ],
  );

  const sendMessage = useCallback((msg: DuoMessage) => {
    const conn = dataConnRef.current;
    if (!conn || !conn.open) return;
    try {
      conn.send(msg);
    } catch {
      // Ignore transient send error
    }
  }, []);

  const attachPeerSignalingReconnect = useCallback(
    (peer: Peer, token: number, onExhausted?: () => void) => {
      let attempts = 0;

      peer.on('open', () => {
        if (sessionTokenRef.current !== token) return;
        attempts = 0;
        clearSignalingReconnectTimer();
      });

      peer.on('disconnected', () => {
        if (sessionTokenRef.current !== token || peer.destroyed) return;
        if (attempts >= MAX_SIGNALING_RECONNECTS) {
          onExhausted?.();
          return;
        }

        const delayMs = Math.min(500 * 2 ** attempts, 5_000);
        attempts += 1;
        clearSignalingReconnectTimer();
        signalingReconnectTimerRef.current = window.setTimeout(() => {
          signalingReconnectTimerRef.current = null;
          if (sessionTokenRef.current !== token || peer.destroyed) return;
          if (peer.disconnected) {
            try {
              peer.reconnect();
            } catch {
              // Ignore transient reconnect error
            }
          }
        }, delayMs);
      });
    },
    [clearSignalingReconnectTimer],
  );

  // Re-attach signaling socket when returning from messaging apps (WhatsApp/iMessage)
  // or recovering from a brief Wi-Fi <-> 5G handoff on mobile.
  useEffect(() => {
    if (role === 'solo') return;

    const tryReconnectPeer = () => {
      const peer = peerRef.current;
      if (!peer || peer.destroyed) return;
      if (peer.disconnected) {
        try {
          peer.reconnect();
        } catch {
          // Ignore
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        tryReconnectPeer();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('online', tryReconnectPeer);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('online', tryReconnectPeer);
    };
  }, [role]);

  const handleIncomingMessage = useCallback(
    (raw: unknown) => {
      lastRemoteActivityRef.current = Date.now();
      if (!isDuoMessage(raw)) return;

      switch (raw.type) {
        case 'PING':
          sendMessage({ type: 'PONG', ts: raw.ts });
          break;
        case 'PONG':
          // Activity timestamp already updated above
          break;
        case 'SYNC_CONFIG': {
          const safeConfig = sanitizeDuoSyncConfig(raw.config);
          if (!safeConfig) break;
          setSplitModeState(safeConfig.splitMode);
          setSwapSidesState(safeConfig.swapSides);
          callbacksRef.current.onRemoteConfig?.(safeConfig);
          break;
        }
        case 'COUNTDOWN_TICK':
          if (
            !Number.isInteger(raw.slotIndex) ||
            raw.slotIndex < 0 ||
            raw.slotIndex >= DUO_MAX_SLOT_INDEX ||
            !Number.isInteger(raw.totalSlots) ||
            raw.totalSlots < 1 ||
            raw.totalSlots > DUO_MAX_SLOT_INDEX ||
            (raw.secondsLeft !== null &&
              (!Number.isInteger(raw.secondsLeft) ||
                raw.secondsLeft < 0 ||
                raw.secondsLeft > 30))
          ) {
            break;
          }
          callbacksRef.current.onRemoteCountdown?.(
            raw.slotIndex,
            raw.secondsLeft,
            raw.totalSlots,
          );
          break;
        case 'SHUTTER_FLASH':
          if (
            !Number.isInteger(raw.slotIndex) ||
            raw.slotIndex < 0 ||
            raw.slotIndex >= DUO_MAX_SLOT_INDEX
          ) {
            break;
          }
          callbacksRef.current.onRemoteFlash?.(raw.slotIndex);
          break;
        case 'SHOT_START': {
          const progress = reassemblerRef.current.start(raw);
          if (progress) {
            setTransferProgress(progress);
          }
          break;
        }
        case 'SHOT_PART_CHUNK': {
          const res = reassemblerRef.current.pushChunk(raw);
          if (!res) break;
          if (res.completed) {
            setTransferProgress(null);
            callbacksRef.current.onRemoteShot?.(res.completed);
          } else {
            setTransferProgress(res.progress);
          }
          break;
        }
        case 'SWAP_SLOTS':
          if (
            !Number.isInteger(raw.fromIndex) ||
            !Number.isInteger(raw.toIndex) ||
            raw.fromIndex < 0 ||
            raw.toIndex < 0 ||
            raw.fromIndex >= DUO_MAX_SLOT_INDEX ||
            raw.toIndex >= DUO_MAX_SLOT_INDEX
          ) {
            break;
          }
          callbacksRef.current.onRemoteSwapSlots?.(raw.fromIndex, raw.toIndex);
          break;
        case 'CLEAR_SHOTS':
          reassemblerRef.current.clear();
          setTransferProgress(null);
          callbacksRef.current.onRemoteClearShots?.();
          break;
        case 'ENTER_PRINT':
          callbacksRef.current.onRemoteEnterPrint?.();
          break;
        case 'LEAVE':
          clearHeartbeat();
          clearMediaTimers();
          hasRemoteStreamRef.current = false;
          setRemoteStream(null);
          setTransferProgress(null);
          setStatus((prev) => (prev === 'idle' ? 'idle' : 'disconnected'));
          setErrorMessage(
            roleRef.current === 'host'
              ? 'Your friend left the Duo Booth.'
              : 'The host ended this Duo Booth session.',
          );
          break;
      }
    },
    [clearHeartbeat, clearMediaTimers, sendMessage],
  );

  const wireMediaCall = useCallback(
    (call: MediaConnection, token: number, onUnexpectedDrop?: () => void) => {
      if (mediaPcCleanupRef.current) {
        mediaPcCleanupRef.current();
        mediaPcCleanupRef.current = null;
      }
      if (mediaConnRef.current && mediaConnRef.current !== call) {
        try {
          mediaConnRef.current.close();
        } catch {
          // Ignore
        }
      }
      mediaConnRef.current = call;

      // Sync our latest live camera track once PeerJS finishes SDP/ICE setup
      const syncLatestTrack = () => {
        if (sessionTokenRef.current !== token) return;
        if (mediaConnRef.current !== call) return;
        replaceActiveMediaTrack(localVideoStreamRef.current);
      };

      const pc = (call as unknown as { peerConnection?: RTCPeerConnection })
        .peerConnection;
      if (pc) {
        const onStateChange = () => {
          if (
            pc.connectionState === 'connected' ||
            pc.iceConnectionState === 'connected' ||
            pc.iceConnectionState === 'completed' ||
            pc.signalingState === 'stable'
          ) {
            syncLatestTrack();
          }
        };
        pc.addEventListener('connectionstatechange', onStateChange);
        pc.addEventListener('iceconnectionstatechange', onStateChange);
        pc.addEventListener('signalingstatechange', onStateChange);
        const cleanupIce = attachIceRecovery(
          pc,
          () => sessionTokenRef.current !== token || mediaConnRef.current !== call,
        );
        mediaPcCleanupRef.current = () => {
          cleanupIce();
          pc.removeEventListener('connectionstatechange', onStateChange);
          pc.removeEventListener('iceconnectionstatechange', onStateChange);
          pc.removeEventListener('signalingstatechange', onStateChange);
        };
      }

      call.on('stream', (incoming) => {
        if (sessionTokenRef.current !== token) return;
        if (mediaConnRef.current !== call) return;
        clearMediaTimers();
        hasRemoteStreamRef.current = true;
        mediaRetryCountRef.current = 0;
        setRemoteStream(incoming);
        syncLatestTrack();
      });

      call.on('close', () => {
        if (sessionTokenRef.current !== token) return;
        if (mediaConnRef.current !== call) return;
        if (mediaPcCleanupRef.current) {
          mediaPcCleanupRef.current();
          mediaPcCleanupRef.current = null;
        }
        hasRemoteStreamRef.current = false;
        setRemoteStream(null);
        onUnexpectedDrop?.();
      });

      call.on('error', () => {
        if (sessionTokenRef.current !== token) return;
        if (mediaConnRef.current !== call) return;
        hasRemoteStreamRef.current = false;
        setRemoteStream(null);
        onUnexpectedDrop?.();
      });
    },
    [clearMediaTimers, replaceActiveMediaTrack],
  );

  const wireDataConnection = useCallback(
    (
      conn: DataConnection,
      token: number,
      isHostSide: boolean,
      onGuestOpen?: () => void,
    ) => {
      if (dataPcCleanupRef.current) {
        dataPcCleanupRef.current();
        dataPcCleanupRef.current = null;
      }
      dataConnRef.current = conn;

      const pc = (conn as unknown as { peerConnection?: RTCPeerConnection })
        .peerConnection;
      if (pc) {
        dataPcCleanupRef.current = attachIceRecovery(
          pc,
          () => sessionTokenRef.current !== token || dataConnRef.current !== conn,
        );
      }

      conn.on('open', () => {
        if (sessionTokenRef.current !== token) return;
        clearConnectTimer();
        clearJoinRetryTimer();
        setErrorMessage(null);
        setStatus('connected');

        // Start lightweight heartbeat to keep NAT bindings warm & detect silent drops
        lastRemoteActivityRef.current = Date.now();
        clearHeartbeat();
        heartbeatIntervalRef.current = window.setInterval(() => {
          if (sessionTokenRef.current !== token || !conn.open) {
            clearHeartbeat();
            return;
          }
          const silentMs = Date.now() - lastRemoteActivityRef.current;
          if (silentMs >= HEARTBEAT_DEAD_MS) {
            clearHeartbeat();
            try {
              conn.close();
            } catch {
              // Ignore
            }
            return;
          }
          if (silentMs >= HEARTBEAT_STALE_RESTART_MS) {
            const dataPc = (
              conn as unknown as { peerConnection?: RTCPeerConnection }
            ).peerConnection;
            if (dataPc && typeof dataPc.restartIce === 'function') {
              try {
                dataPc.restartIce();
              } catch {
                // Ignore
              }
            }
          }
          sendMessage({ type: 'PING', ts: Date.now() });
        }, HEARTBEAT_INTERVAL_MS);

        if (isHostSide) {
          const base = callbacksRef.current.getHostSyncConfig();
          sendMessage({
            type: 'SYNC_CONFIG',
            config: {
              ...base,
              splitMode: splitModeRef.current,
              swapSides: swapSidesRef.current,
            },
          });
        } else {
          onGuestOpen?.();
        }
      });

      conn.on('data', (payload) => {
        if (sessionTokenRef.current !== token) return;
        handleIncomingMessage(payload);
      });

      conn.on('close', () => {
        if (sessionTokenRef.current !== token) return;
        if (dataConnRef.current !== conn) return;
        clearHeartbeat();
        clearMediaTimers();
        if (dataPcCleanupRef.current) {
          dataPcCleanupRef.current();
          dataPcCleanupRef.current = null;
        }
        hasRemoteStreamRef.current = false;
        setRemoteStream(null);
        setTransferProgress(null);
        setStatus((prev) =>
          prev === 'connected' || prev === 'connecting' ? 'disconnected' : prev,
        );
        setErrorMessage((prev) =>
          prev ??
          (isHostSide
            ? 'Friend disconnected. You can continue solo or create a new room.'
            : 'Disconnected from host booth.'),
        );
      });

      conn.on('error', () => {
        if (sessionTokenRef.current !== token) return;
        if (dataConnRef.current !== conn) return;
        clearHeartbeat();
        clearMediaTimers();
        setStatus('error');
        setErrorMessage('Connection interrupted. Try rejoining the room.');
      });
    },
    [
      clearConnectTimer,
      clearHeartbeat,
      clearJoinRetryTimer,
      clearMediaTimers,
      handleIncomingMessage,
      sendMessage,
    ],
  );

  const createRoom = useCallback(async (): Promise<string | null> => {
    teardownConnections(false);
    const token = sessionTokenRef.current;

    const code = generateRoomCode();
    setRole('host');
    setRoomCode(code);
    setStatus('creating');
    setErrorMessage(null);

    try {
      const { Peer: PeerCtor } = await import('peerjs');
      if (sessionTokenRef.current !== token) return null;

      const peer = new PeerCtor(roomCodeToPeerId(code), {
        config: PEER_RTC_CONFIG,
      });
      peerRef.current = peer;
      let hasOpened = false;

      attachPeerSignalingReconnect(peer, token, () => {
        if (sessionTokenRef.current !== token) return;
        if (dataConnRef.current?.open) return;
        setErrorMessage('Could not reach pairing server. Check your connection.');
        setStatus('error');
      });

      peer.on('open', () => {
        if (sessionTokenRef.current !== token) return;
        hasOpened = true;
        setErrorMessage(null);
        setStatus((prev) => (prev === 'connected' ? prev : 'waiting'));
      });

      peer.on('connection', (conn) => {
        if (sessionTokenRef.current !== token) {
          conn.close();
          return;
        }
        // Only allow one guest at a time
        if (dataConnRef.current && dataConnRef.current.open) {
          conn.close();
          return;
        }
        wireDataConnection(conn, token, true);
      });

      peer.on('call', (call) => {
        if (sessionTokenRef.current !== token) {
          call.close();
          return;
        }
        // Only answer the single paired guest — reject unsolicited second callers
        if (
          (dataConnRef.current &&
            dataConnRef.current.open &&
            dataConnRef.current.peer !== call.peer) ||
          (mediaConnRef.current &&
            mediaConnRef.current.open &&
            mediaConnRef.current.peer !== call.peer)
        ) {
          call.close();
          return;
        }
        call.answer(getOutgoingStream());
        wireMediaCall(call, token);
        // Ensure latest real camera track is immediately bound if available
        if (localVideoStreamRef.current) {
          replaceActiveMediaTrack(localVideoStreamRef.current);
        }
      });

      peer.on('error', (err) => {
        if (sessionTokenRef.current !== token) return;
        const type = (err as { type?: string }).type;
        // Ignore transient signaling blips while connected or while auto-reconnect is recovering an open room
        if (
          (type === 'network' || type === 'server-error' || type === 'disconnected') &&
          (dataConnRef.current?.open || (hasOpened && !peer.destroyed))
        ) {
          return;
        }
        if (type === 'unavailable-id') {
          setErrorMessage('Room code collision — tap Create Room again.');
        } else if (type === 'network' || type === 'server-error') {
          setErrorMessage('Could not reach pairing server. Check your connection.');
        } else {
          setErrorMessage('Unable to start Duo Booth room right now.');
        }
        setStatus('error');
      });

      return code;
    } catch {
      if (sessionTokenRef.current !== token) return null;
      setStatus('error');
      setErrorMessage('Could not initialize peer connection.');
      return null;
    }
  }, [
    attachPeerSignalingReconnect,
    getOutgoingStream,
    replaceActiveMediaTrack,
    teardownConnections,
    wireDataConnection,
    wireMediaCall,
  ]);

  const joinRoom = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const clean = normalizeRoomCode(rawCode);
      if (!isValidRoomCode(clean)) {
        setErrorMessage('Enter a valid 6-character room code (e.g. 7X4-K9M).');
        return false;
      }

      teardownConnections(false);
      const token = sessionTokenRef.current;

      setRole('guest');
      setRoomCode(clean);
      setStatus('connecting');
      setErrorMessage(null);

      try {
        const { Peer: PeerCtor } = await import('peerjs');
        if (sessionTokenRef.current !== token) return false;

        const peer = new PeerCtor({
          config: PEER_RTC_CONFIG,
        });
        peerRef.current = peer;
        attachPeerSignalingReconnect(peer, token);

        const hostPeerId = roomCodeToPeerId(clean);
        let joinAttempt = 0;

        const startMediaCallWithRecovery = () => {
          if (sessionTokenRef.current !== token) return;
          if (!dataConnRef.current?.open) return;
          if (peer.destroyed || peer.disconnected) return;

          clearMediaTimers();
          hasRemoteStreamRef.current = false;

          const scheduleMediaRetry = () => {
            if (sessionTokenRef.current !== token) return;
            if (!dataConnRef.current?.open) return;
            if (hasRemoteStreamRef.current) return;
            if (mediaRetryCountRef.current >= MAX_MEDIA_RETRIES) return;

            mediaRetryCountRef.current += 1;
            const retryDelayMs = 1_200 * mediaRetryCountRef.current;
            mediaRetryTimerRef.current = window.setTimeout(() => {
              mediaRetryTimerRef.current = null;
              startMediaCallWithRecovery();
            }, retryDelayMs);
          };

          const call = peer.call(hostPeerId, getOutgoingStream());
          if (!call) {
            scheduleMediaRetry();
            return;
          }

          wireMediaCall(call, token, scheduleMediaRetry);
          if (localVideoStreamRef.current) {
            replaceActiveMediaTrack(localVideoStreamRef.current);
          }

          // If DataChannel connected but media stream never arrived, retry media call
          mediaWatchdogTimerRef.current = window.setTimeout(() => {
            mediaWatchdogTimerRef.current = null;
            if (
              sessionTokenRef.current === token &&
              dataConnRef.current?.open &&
              !hasRemoteStreamRef.current
            ) {
              scheduleMediaRetry();
            }
          }, MEDIA_WATCHDOG_MS);
        };

        const attemptDataConnect = () => {
          if (sessionTokenRef.current !== token || peer.destroyed) return;
          if (dataConnRef.current?.open) return;

          if (dataConnRef.current) {
            try {
              dataConnRef.current.close();
            } catch {
              // Ignore
            }
            dataConnRef.current = null;
          }

          const conn = peer.connect(hostPeerId, {
            reliable: true,
            serialization: 'binary',
          });
          // Establish DataConnection first, then start MediaConnection once ICE path is open
          wireDataConnection(conn, token, false, () => {
            mediaRetryCountRef.current = 0;
            startMediaCallWithRecovery();
          });
        };

        connectTimerRef.current = window.setTimeout(() => {
          if (sessionTokenRef.current !== token) return;
          if (!dataConnRef.current?.open) {
            clearJoinRetryTimer();
            setStatus('error');
            setErrorMessage(
              'Could not reach that room. Make sure the Host still has the room open and both devices have internet access, then try again.',
            );
          }
        }, CONNECT_TIMEOUT_MS);

        peer.on('open', () => {
          if (sessionTokenRef.current !== token) return;
          if (!dataConnRef.current?.open) {
            attemptDataConnect();
          }
        });

        peer.on('error', (err) => {
          if (sessionTokenRef.current !== token) return;
          const type = (err as { type?: string }).type;

          // Ignore signaling errors once the direct P2P DataChannel is established
          if (dataConnRef.current?.open) return;

          // Host may be momentarily returning from WhatsApp/iMessage after sharing the link —
          // retry a few times with short backoff before failing.
          if (
            (type === 'peer-unavailable' || type === 'network') &&
            joinAttempt < MAX_JOIN_RETRIES
          ) {
            joinAttempt += 1;
            const retryDelayMs = 1_500 * joinAttempt;
            clearJoinRetryTimer();
            joinRetryTimerRef.current = window.setTimeout(() => {
              joinRetryTimerRef.current = null;
              if (sessionTokenRef.current !== token || peer.destroyed) return;
              if (peer.disconnected) {
                try {
                  peer.reconnect();
                } catch {
                  // Ignore
                }
              } else {
                attemptDataConnect();
              }
            }, retryDelayMs);
            return;
          }

          clearConnectTimer();
          clearJoinRetryTimer();
          if (type === 'peer-unavailable') {
            setErrorMessage('No active Duo Booth found for that code.');
          } else {
            setErrorMessage('Could not connect to the host booth. Try again.');
          }
          setStatus('error');
        });

        return true;
      } catch {
        if (sessionTokenRef.current !== token) return false;
        clearConnectTimer();
        clearJoinRetryTimer();
        setStatus('error');
        setErrorMessage('Could not initialize peer connection.');
        return false;
      }
    },
    [
      attachPeerSignalingReconnect,
      clearConnectTimer,
      clearJoinRetryTimer,
      clearMediaTimers,
      getOutgoingStream,
      replaceActiveMediaTrack,
      teardownConnections,
      wireDataConnection,
      wireMediaCall,
    ],
  );

  const leaveRoom = useCallback(() => {
    teardownConnections(true);
    setRole('solo');
    setRoomCode(null);
    setStatus('idle');
    setErrorMessage(null);
  }, [teardownConnections]);

  const publishLocalStream = useCallback(
    (stream: MediaStream | null) => {
      localVideoStreamRef.current = stream;
      replaceActiveMediaTrack(stream);
    },
    [replaceActiveMediaTrack],
  );

  const sendConfig = useCallback(
    (config: DuoSyncConfig) => {
      if (roleRef.current !== 'host') return;
      sendMessage({ type: 'SYNC_CONFIG', config });
    },
    [sendMessage],
  );

  const setSplitMode = useCallback(
    (mode: DuoSplitMode) => {
      setSplitModeState(mode);
      splitModeRef.current = mode;
      if (roleRef.current === 'host') {
        const base = callbacksRef.current.getHostSyncConfig();
        sendMessage({
          type: 'SYNC_CONFIG',
          config: { ...base, splitMode: mode, swapSides: swapSidesRef.current },
        });
      }
    },
    [sendMessage],
  );

  const toggleSwapSides = useCallback(() => {
    setSwapSidesState((prev) => {
      const next = !prev;
      swapSidesRef.current = next;
      if (roleRef.current === 'host') {
        const base = callbacksRef.current.getHostSyncConfig();
        sendMessage({
          type: 'SYNC_CONFIG',
          config: { ...base, splitMode: splitModeRef.current, swapSides: next },
        });
      }
      return next;
    });
  }, [sendMessage]);

  const sendCountdownTick = useCallback(
    (slotIndex: number, secondsLeft: number | null, totalSlots: number) => {
      if (roleRef.current === 'solo') return;
      sendMessage({
        type: 'COUNTDOWN_TICK',
        slotIndex,
        secondsLeft,
        totalSlots,
      });
    },
    [sendMessage],
  );

  const sendShutterFlash = useCallback(
    (slotIndex: number) => {
      if (roleRef.current === 'solo') return;
      sendMessage({ type: 'SHUTTER_FLASH', slotIndex });
    },
    [sendMessage],
  );

  const sendCapturedShot = useCallback(
    async (slotIndex: number, shot: CapturedShot): Promise<void> => {
      const conn = dataConnRef.current;
      if (roleRef.current === 'solo' || !conn || !conn.open) return;

      const transferId = `${shot.id}-${Date.now()}`;
      activeSendsRef.current += 1;
      setIsSendingShot(true);
      try {
        conn.send({
          type: 'SHOT_START',
          transferId,
          slotIndex,
          shotId: shot.id,
          capturedAt: shot.capturedAt,
          burstCount: shot.burstBlobs.length,
          ...(shot.filterId ? { filterId: shot.filterId } : {}),
        } satisfies DuoMessage);

        // 1. Transfer high-res still in safe 48KB chunks
        const stillChunks = await chunkBlob(shot.stillBlob, DUO_CHUNK_SIZE);
        for (let c = 0; c < stillChunks.length; c++) {
          if (!conn.open) return;
          await waitForDataChannelDrain(conn);
          conn.send({
            type: 'SHOT_PART_CHUNK',
            transferId,
            partKind: 'still',
            partIndex: 0,
            mimeType: shot.stillBlob.type || 'image/jpeg',
            chunkIndex: c,
            totalChunks: stillChunks.length,
            data: stillChunks[c],
          } satisfies DuoMessage);
        }

        // 2. Transfer each rolling 1.5s Live Photo burst frame
        for (let b = 0; b < shot.burstBlobs.length; b++) {
          if (!conn.open) return;
          const burstBlob = shot.burstBlobs[b];
          const burstChunks = await chunkBlob(burstBlob, DUO_CHUNK_SIZE);
          for (let c = 0; c < burstChunks.length; c++) {
            if (!conn.open) return;
            await waitForDataChannelDrain(conn);
            conn.send({
              type: 'SHOT_PART_CHUNK',
              transferId,
              partKind: 'burst',
              partIndex: b,
              mimeType: burstBlob.type || 'image/jpeg',
              chunkIndex: c,
              totalChunks: burstChunks.length,
              data: burstChunks[c],
            } satisfies DuoMessage);
          }
        }
      } catch {
        // Non-fatal: Host always retains their local captured shot
      } finally {
        activeSendsRef.current = Math.max(0, activeSendsRef.current - 1);
        if (activeSendsRef.current === 0) {
          setIsSendingShot(false);
        }
      }
    },
    [],
  );

  const sendSwapSlots = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (roleRef.current === 'solo' || fromIndex === toIndex) return;
      sendMessage({ type: 'SWAP_SLOTS', fromIndex, toIndex });
    },
    [sendMessage],
  );

  const sendClearShots = useCallback(() => {
    if (roleRef.current !== 'host') return;
    sendMessage({ type: 'CLEAR_SHOTS' });
  }, [sendMessage]);

  const sendEnterPrint = useCallback(() => {
    if (roleRef.current !== 'host') return;
    sendMessage({ type: 'ENTER_PRINT' });
  }, [sendMessage]);

  useEffect(() => {
    return () => {
      teardownConnections(true);
    };
  }, [teardownConnections]);

  const isConnected = status === 'connected';

  return useMemo(
    () => ({
      role,
      status,
      roomCode,
      errorMessage,
      remoteStream,
      splitMode,
      swapSides,
      transferProgress,
      isConnected,
      isSendingShot,
      setSplitMode,
      toggleSwapSides,
      createRoom,
      joinRoom,
      leaveRoom,
      publishLocalStream,
      sendConfig,
      sendCountdownTick,
      sendShutterFlash,
      sendCapturedShot,
      sendSwapSlots,
      sendClearShots,
      sendEnterPrint,
    }),
    [
      createRoom,
      errorMessage,
      isConnected,
      isSendingShot,
      joinRoom,
      leaveRoom,
      publishLocalStream,
      remoteStream,
      role,
      roomCode,
      sendCapturedShot,
      sendClearShots,
      sendConfig,
      sendCountdownTick,
      sendEnterPrint,
      sendShutterFlash,
      sendSwapSlots,
      setSplitMode,
      splitMode,
      status,
      swapSides,
      toggleSwapSides,
      transferProgress,
    ],
  );
}
