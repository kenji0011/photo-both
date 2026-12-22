import type { DataConnection, MediaConnection, Peer } from 'peerjs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DUO_CHUNK_SIZE,
  ShotChunkReassembler,
  chunkBlob,
  generateRoomCode,
  isDuoMessage,
  isValidRoomCode,
  normalizeRoomCode,
  roomCodeToPeerId,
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

  // Optional custom TURN relay via Vite env vars (e.g. Metered / Cloudflare Calls on Vercel)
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
  iceCandidatePoolSize: 4,
};

const CONNECT_TIMEOUT_MS = 22_000;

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
  let guard = 0;
  while (dc.bufferedAmount > 256 * 1024 && dc.readyState === 'open' && guard < 80) {
    guard += 1;
    await new Promise<void>((resolve) => window.setTimeout(resolve, 18));
  }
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
  const mediaPcCleanupRef = useRef<(() => void) | null>(null);
  const trackRetryTimerRef = useRef<number | null>(null);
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
        return;
      }

      void videoSender.replaceTrack(liveTrack).catch(() => {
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
      setRemoteStream(null);
      setTransferProgress(null);
      setIsSendingShot(false);
    },
    [clearConnectTimer, clearTrackRetryTimer],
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

  const handleIncomingMessage = useCallback((raw: unknown) => {
    if (!isDuoMessage(raw)) return;

    switch (raw.type) {
      case 'SYNC_CONFIG':
        setSplitModeState(raw.config.splitMode);
        setSwapSidesState(raw.config.swapSides);
        callbacksRef.current.onRemoteConfig?.(raw.config);
        break;
      case 'COUNTDOWN_TICK':
        callbacksRef.current.onRemoteCountdown?.(
          raw.slotIndex,
          raw.secondsLeft,
          raw.totalSlots,
        );
        break;
      case 'SHUTTER_FLASH':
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
  }, []);

  const wireMediaCall = useCallback(
    (call: MediaConnection, token: number) => {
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
        mediaPcCleanupRef.current = () => {
          pc.removeEventListener('connectionstatechange', onStateChange);
          pc.removeEventListener('iceconnectionstatechange', onStateChange);
          pc.removeEventListener('signalingstatechange', onStateChange);
        };
      }

      call.on('stream', (incoming) => {
        if (sessionTokenRef.current !== token) return;
        setRemoteStream(incoming);
        syncLatestTrack();
      });

      call.on('close', () => {
        if (sessionTokenRef.current !== token) return;
        if (mediaPcCleanupRef.current) {
          mediaPcCleanupRef.current();
          mediaPcCleanupRef.current = null;
        }
        setRemoteStream(null);
      });

      call.on('error', () => {
        if (sessionTokenRef.current !== token) return;
        setRemoteStream(null);
      });
    },
    [replaceActiveMediaTrack],
  );

  const wireDataConnection = useCallback(
    (
      conn: DataConnection,
      token: number,
      isHostSide: boolean,
      onGuestOpen?: () => void,
    ) => {
      dataConnRef.current = conn;

      conn.on('open', () => {
        if (sessionTokenRef.current !== token) return;
        clearConnectTimer();
        setErrorMessage(null);
        setStatus('connected');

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
        setStatus('error');
        setErrorMessage('Connection interrupted. Try rejoining the room.');
      });
    },
    [clearConnectTimer, handleIncomingMessage, sendMessage],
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

      peer.on('open', () => {
        if (sessionTokenRef.current !== token) return;
        setStatus('waiting');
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

        connectTimerRef.current = window.setTimeout(() => {
          if (sessionTokenRef.current !== token) return;
          if (!dataConnRef.current?.open) {
            setStatus('error');
            setErrorMessage(
              'Could not reach that room. Make sure the Host still has the room open and both devices have internet access, then try again.',
            );
          }
        }, CONNECT_TIMEOUT_MS);

        peer.on('open', () => {
          if (sessionTokenRef.current !== token) return;
          const hostPeerId = roomCodeToPeerId(clean);

          const conn = peer.connect(hostPeerId, {
            reliable: true,
            serialization: 'binary',
          });
          // Establish DataConnection first, then start MediaConnection once ICE path is open
          wireDataConnection(conn, token, false, () => {
            if (sessionTokenRef.current !== token) return;
            const call = peer.call(hostPeerId, getOutgoingStream());
            if (call) {
              wireMediaCall(call, token);
              if (localVideoStreamRef.current) {
                replaceActiveMediaTrack(localVideoStreamRef.current);
              }
            }
          });
        });

        peer.on('error', (err) => {
          if (sessionTokenRef.current !== token) return;
          clearConnectTimer();
          const type = (err as { type?: string }).type;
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
        setStatus('error');
        setErrorMessage('Could not initialize peer connection.');
        return false;
      }
    },
    [
      clearConnectTimer,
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
