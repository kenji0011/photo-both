import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraStatus, FacingMode } from '../types/booth';

interface UseCameraOptions {
  active: boolean;
  facingMode: FacingMode;
}

interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  stream: MediaStream | null;
  status: CameraStatus;
  errorMessage: string | null;
  hasMultipleCameras: boolean;
  retry: () => void;
  stopCamera: () => void;
}

const MAX_AUTO_RECOVERIES = 4;
const STABLE_STREAM_RESET_MS = 15_000;
const RECOVERY_BACKOFF_BASE_MS = 350;
const HARDWARE_RELEASE_COOLDOWN_MS = 160;
const MUTE_STALL_TIMEOUT_MS = 2_500;
const FRAME_WATCHDOG_INTERVAL_MS = 2_000;
const FRAME_STALL_THRESHOLD_MS = 6_000;
const GET_USER_MEDIA_TIMEOUT_MS = 10_000;

// Shared across CardStudio -> CaptureBooth handoffs so Windows FrameServer &
// mobile Camera2 drivers finish releasing the previous MediaStreamTrack before
// the next stage calls getUserMedia().
let lastHardwareStopAtMs = 0;

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function useCamera({ active, facingMode }: UseCameraOptions): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackCleanupRef = useRef<(() => void) | null>(null);
  const recoveryTimerRef = useRef<number | null>(null);
  const stableTimerRef = useRef<number | null>(null);
  const autoRecoveryCountRef = useRef(0);
  const preferSimpleConstraintsRef = useRef(false);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const clearTimers = useCallback(() => {
    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
    if (stableTimerRef.current !== null) {
      window.clearTimeout(stableTimerRef.current);
      stableTimerRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    clearTimers();
    if (trackCleanupRef.current) {
      trackCleanupRef.current();
      trackCleanupRef.current = null;
    }
    if (streamRef.current) {
      let stoppedAny = false;
      streamRef.current.getTracks().forEach((track) => {
        try {
          if (track.readyState !== 'ended') {
            stoppedAny = true;
          }
          track.stop();
        } catch {
          // Ignore track stop errors on already-ended tracks
        }
      });
      if (stoppedAny) {
        lastHardwareStopAtMs = Date.now();
      }
      streamRef.current = null;
    }
    setStream(null);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [clearTimers]);

  const retry = useCallback(() => {
    autoRecoveryCountRef.current = 0;
    preferSimpleConstraintsRef.current = false;
    setRetryToken((prev) => prev + 1);
  }, []);

  // Keep <video>.srcObject synced & auto-resume if metadata loads late or browser pauses playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

    const ensurePlaying = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!streamRef.current || video.srcObject !== streamRef.current) return;
      const tracks = streamRef.current.getVideoTracks();
      if (tracks.length === 0 || tracks.every((t) => t.readyState === 'ended')) {
        return;
      }
      if (video.paused) {
        void video.play().catch(() => {
          // Autoplay with muted + playsInline will resolve once metadata loads
        });
      }
    };

    ensurePlaying();
    video.addEventListener('loadedmetadata', ensurePlaying);
    video.addEventListener('canplay', ensurePlaying);
    video.addEventListener('pause', ensurePlaying);

    return () => {
      video.removeEventListener('loadedmetadata', ensurePlaying);
      video.removeEventListener('canplay', ensurePlaying);
      video.removeEventListener('pause', ensurePlaying);
    };
  }, [stream, status]);

  useEffect(() => {
    if (!active) {
      autoRecoveryCountRef.current = 0;
      preferSimpleConstraintsRef.current = false;
      stopCamera();
      setStatus('idle');
      return;
    }

    let cancelled = false;
    let isStarting = false;
    let lastFrameAtMs = Date.now();
    let lastVideoTime = -1;
    let vfcHandle: number | null = null;
    let watchdogId: number | null = null;

    const stopFrameWatchdog = () => {
      if (watchdogId !== null) {
        window.clearInterval(watchdogId);
        watchdogId = null;
      }
      const video = videoRef.current as
        | (HTMLVideoElement & {
            cancelVideoFrameCallback?: (handle: number) => void;
          })
        | null;
      if (vfcHandle !== null && video?.cancelVideoFrameCallback) {
        try {
          video.cancelVideoFrameCallback(vfcHandle);
        } catch {
          // Ignore if video detached
        }
        vfcHandle = null;
      }
    };

    const startFrameWatchdog = () => {
      stopFrameWatchdog();
      lastFrameAtMs = Date.now();
      lastVideoTime = -1;

      const video = videoRef.current as
        | (HTMLVideoElement & {
            requestVideoFrameCallback?: (cb: () => void) => number;
          })
        | null;

      if (video && typeof video.requestVideoFrameCallback === 'function') {
        const onFrame = () => {
          if (cancelled) return;
          lastFrameAtMs = Date.now();
          vfcHandle = video.requestVideoFrameCallback!(onFrame);
        };
        vfcHandle = video.requestVideoFrameCallback(onFrame);
      }

      watchdogId = window.setInterval(() => {
        if (cancelled || isStarting) return;
        if (typeof document !== 'undefined' && document.hidden) {
          lastFrameAtMs = Date.now();
          return;
        }
        const activeStream = streamRef.current;
        const vid = videoRef.current;
        if (!activeStream || !vid) return;

        const tracks = activeStream.getVideoTracks();
        const allEnded =
          tracks.length === 0 || tracks.every((t) => t.readyState === 'ended');
        if (allEnded) {
          handleUnexpectedTrackDrop();
          return;
        }

        // Track progress via currentTime when requestVideoFrameCallback isn't supported
        if (vfcHandle === null && vid.readyState >= 2 && vid.videoWidth > 0) {
          if (vid.currentTime !== lastVideoTime) {
            lastVideoTime = vid.currentTime;
            lastFrameAtMs = Date.now();
          }
        }

        const stalledMs = Date.now() - lastFrameAtMs;
        if (stalledMs >= FRAME_STALL_THRESHOLD_MS) {
          if (vid.paused) {
            lastFrameAtMs = Date.now();
            void vid.play().catch(() => {});
            return;
          }
          handleUnexpectedTrackDrop();
        }
      }, FRAME_WATCHDOG_INTERVAL_MS);
    };

    async function acquireStream(simpleOnly: boolean): Promise<MediaStream> {
      const isMobile =
        typeof window !== 'undefined' &&
        (window.innerWidth < 768 ||
          window.matchMedia?.('(pointer: coarse)').matches);

      // Use native 16:9 1280x720 on desktop (and soft ideal framerate without hard max)
      // to avoid Windows UVC/FrameServer driver drops on non-native 4:3 modes.
      const tiers: MediaStreamConstraints[] = simpleOnly
        ? [
            { audio: false, video: { facingMode: { ideal: facingMode } } },
            { audio: false, video: true },
          ]
        : [
            {
              audio: false,
              video: {
                facingMode: { ideal: facingMode },
                width: { ideal: isMobile ? 960 : 1280 },
                height: { ideal: 720 },
                frameRate: { ideal: 30 },
              },
            },
            { audio: false, video: { facingMode: { ideal: facingMode } } },
            { audio: false, video: true },
          ];

      let lastErr: unknown;
      for (const constraints of tiers) {
        try {
          return await new Promise<MediaStream>((resolve, reject) => {
            let settled = false;
            const timeoutId = window.setTimeout(() => {
              if (settled) return;
              settled = true;
              const err = new Error('Camera request timed out');
              err.name = 'CameraTimeoutError';
              reject(err);
            }, GET_USER_MEDIA_TIMEOUT_MS);

            navigator.mediaDevices
              .getUserMedia(constraints)
              .then((mediaStream) => {
                window.clearTimeout(timeoutId);
                if (settled || cancelled) {
                  mediaStream.getTracks().forEach((t) => t.stop());
                  return;
                }
                settled = true;
                resolve(mediaStream);
              })
              .catch((err) => {
                window.clearTimeout(timeoutId);
                if (settled) return;
                settled = true;
                reject(err);
              });
          });
        } catch (err) {
          lastErr = err;
          const name = (err as DOMException | Error | undefined)?.name ?? '';
          // Never retry permission denial, missing hardware, or a hung permission prompt
          if (
            name === 'NotAllowedError' ||
            name === 'PermissionDeniedError' ||
            name === 'NotFoundError' ||
            name === 'DevicesNotFoundError' ||
            name === 'CameraTimeoutError'
          ) {
            throw err;
          }
        }
      }
      throw lastErr;
    }

    function scheduleAutoRecovery(useSimpleConstraints: boolean): boolean {
      if (autoRecoveryCountRef.current >= MAX_AUTO_RECOVERIES) {
        return false;
      }
      autoRecoveryCountRef.current += 1;
      if (useSimpleConstraints) {
        preferSimpleConstraintsRef.current = true;
      }
      const backoffMs =
        RECOVERY_BACKOFF_BASE_MS * autoRecoveryCountRef.current;
      setStatus('requesting');
      setErrorMessage(null);
      recoveryTimerRef.current = window.setTimeout(() => {
        recoveryTimerRef.current = null;
        if (!cancelled && !document.hidden) {
          void startStream();
        }
      }, backoffMs);
      return true;
    }

    function handleUnexpectedTrackDrop() {
      if (cancelled || isStarting) return;
      stopFrameWatchdog();
      if (typeof document !== 'undefined' && document.hidden) {
        // Cleanly release dead stream; visibilitychange will re-acquire on foreground
        stopCamera();
        return;
      }

      stopCamera();

      if (scheduleAutoRecovery(true)) {
        return;
      }

      setStatus('error');
      setErrorMessage(
        'Your camera disconnected unexpectedly. Check if another app or privacy switch turned it off, then tap Retry.',
      );
    }

    async function startStream() {
      if (cancelled || isStarting) return;
      isStarting = true;
      stopFrameWatchdog();
      stopCamera();

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        isStarting = false;
        setStatus('no-camera');
        setErrorMessage(
          'Camera access requires a modern browser over HTTPS (or localhost). You can still upload photos below.',
        );
        return;
      }

      setStatus('requesting');
      setErrorMessage(null);

      // Brief driver release cooldown when handing off camera between Card -> Shoot
      // or flipping front/rear cameras so Windows FrameServer / Android Camera2
      // don't reject with a transient NotReadableError.
      const sinceStop = Date.now() - lastHardwareStopAtMs;
      if (sinceStop >= 0 && sinceStop < HARDWARE_RELEASE_COOLDOWN_MS) {
        await sleepMs(HARDWARE_RELEASE_COOLDOWN_MS - sinceStop);
        if (cancelled) {
          isStarting = false;
          return;
        }
      }

      try {
        const nextStream = await acquireStream(preferSimpleConstraintsRef.current);

        if (cancelled) {
          nextStream.getTracks().forEach((t) => t.stop());
          lastHardwareStopAtMs = Date.now();
          isStarting = false;
          return;
        }

        // Monitor video tracks for unexpected OS/driver drops (ended or prolonged mute)
        const cleanups: (() => void)[] = [];
        nextStream.getVideoTracks().forEach((track) => {
          let muteTimer: number | null = null;
          const clearMuteTimer = () => {
            if (muteTimer !== null) {
              window.clearTimeout(muteTimer);
              muteTimer = null;
            }
          };
          const onEnded = () => {
            clearMuteTimer();
            handleUnexpectedTrackDrop();
          };
          const onMute = () => {
            clearMuteTimer();
            if (typeof document !== 'undefined' && document.hidden) return;
            muteTimer = window.setTimeout(() => {
              muteTimer = null;
              if (!cancelled && track.muted && track.readyState !== 'ended') {
                handleUnexpectedTrackDrop();
              }
            }, MUTE_STALL_TIMEOUT_MS);
          };
          const onUnmute = () => {
            clearMuteTimer();
            lastFrameAtMs = Date.now();
          };

          track.addEventListener('ended', onEnded);
          track.addEventListener('mute', onMute);
          track.addEventListener('unmute', onUnmute);
          cleanups.push(() => {
            clearMuteTimer();
            track.removeEventListener('ended', onEnded);
            track.removeEventListener('mute', onMute);
            track.removeEventListener('unmute', onUnmute);
          });
        });
        trackCleanupRef.current = () => {
          cleanups.forEach((fn) => fn());
        };

        streamRef.current = nextStream;
        setStream(nextStream);

        if (videoRef.current) {
          videoRef.current.srcObject = nextStream;
          if (!(typeof document !== 'undefined' && document.hidden)) {
            try {
              await videoRef.current.play();
            } catch {
              // loadedmetadata / canplay listener will resume playback once ready
            }
          }
        }

        if (cancelled) {
          isStarting = false;
          return;
        }

        isStarting = false;
        setStatus('ready');
        startFrameWatchdog();

        // Reset auto-recovery budget once the stream stays healthy
        stableTimerRef.current = window.setTimeout(() => {
          stableTimerRef.current = null;
          autoRecoveryCountRef.current = 0;
        }, STABLE_STREAM_RESET_MS);

        // Probe multi-camera support (useful for mobile front/rear toggle)
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          if (!cancelled) {
            setHasMultipleCameras(videoInputs.length > 1);
          }
        } catch {
          // Non-fatal
        }
      } catch (err) {
        isStarting = false;
        if (cancelled) return;
        const domErr = err as DOMException | undefined;
        const name = domErr?.name ?? '';

        // Auto-retry transient hardware busy/abort errors during Card -> Shoot handoffs
        if (
          (name === 'NotReadableError' ||
            name === 'TrackStartError' ||
            name === 'AbortError') &&
          !(typeof document !== 'undefined' && document.hidden) &&
          scheduleAutoRecovery(true)
        ) {
          return;
        }

        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setStatus('denied');
          setErrorMessage(
            'Camera permission was blocked. Allow camera access in your browser address bar, or upload photos from your device.',
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setStatus('no-camera');
          setErrorMessage(
            'No webcam or selfie camera was detected on this device. You can upload photos instead.',
          );
        } else if (name === 'CameraTimeoutError') {
          setStatus('error');
          setErrorMessage(
            'Camera permission prompt timed out. Click the lock or camera icon in your browser address bar to allow Camera access, then tap Retry.',
          );
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setStatus('error');
          setErrorMessage(
            'Your camera appears to be in use by another app. Close other video apps and retry, or upload photos.',
          );
        } else {
          setStatus('error');
          setErrorMessage(
            'Could not initialize camera stream. Retry below or upload existing photos from your gallery.',
          );
        }
      }
    }

    void startStream();

    const onVisibilityChange = () => {
      if (cancelled || document.hidden) return;
      lastFrameAtMs = Date.now();
      const activeStream = streamRef.current;
      if (!activeStream) {
        autoRecoveryCountRef.current = 0;
        void startStream();
        return;
      }
      const tracks = activeStream.getVideoTracks();
      const allEnded =
        tracks.length === 0 || tracks.every((t) => t.readyState === 'ended');
      const allMuted = tracks.length > 0 && tracks.every((t) => t.muted);
      if (allEnded || allMuted) {
        autoRecoveryCountRef.current = 0;
        void startStream();
        return;
      }
      tracks.forEach((track) => {
        if (!track.enabled) track.enabled = true;
      });
      const vid = videoRef.current;
      if (vid) {
        if (vid.srcObject !== activeStream) {
          vid.srcObject = activeStream;
        }
        if (vid.paused) {
          void vid.play().catch(() => {});
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      stopFrameWatchdog();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopCamera();
    };
  }, [active, facingMode, retryToken, stopCamera]);

  return {
    videoRef,
    stream,
    status,
    errorMessage,
    hasMultipleCameras,
    retry,
    stopCamera,
  };
}
