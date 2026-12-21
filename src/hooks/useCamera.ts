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

const MAX_AUTO_RECOVERIES = 2;
const STABLE_STREAM_RESET_MS = 15_000;
const RECOVERY_BACKOFF_MS = 350;
const MUTE_STALL_TIMEOUT_MS = 2_500;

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
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors on already-ended tracks
        }
      });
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

  // Keep <video>.srcObject synced if the element mounts or remounts while a stream is active
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }
    if (video.paused && !document.hidden) {
      void video.play().catch(() => {
        // Autoplay with muted + playsInline will resolve once metadata loads
      });
    }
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
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
          lastErr = err;
          const name = (err as DOMException | undefined)?.name ?? '';
          // Never retry permission denial or missing hardware with looser constraints
          if (
            name === 'NotAllowedError' ||
            name === 'PermissionDeniedError' ||
            name === 'NotFoundError' ||
            name === 'DevicesNotFoundError'
          ) {
            throw err;
          }
        }
      }
      throw lastErr;
    }

    function handleUnexpectedTrackDrop() {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.hidden) {
        // Defer recovery until the tab returns to foreground
        return;
      }

      stopCamera();

      if (autoRecoveryCountRef.current < MAX_AUTO_RECOVERIES) {
        autoRecoveryCountRef.current += 1;
        preferSimpleConstraintsRef.current = true;
        setStatus('requesting');
        setErrorMessage(null);
        recoveryTimerRef.current = window.setTimeout(() => {
          recoveryTimerRef.current = null;
          if (!cancelled) {
            void startStream();
          }
        }, RECOVERY_BACKOFF_MS);
        return;
      }

      setStatus('error');
      setErrorMessage(
        'Your camera disconnected unexpectedly. Check if another app or privacy switch turned it off, then tap Retry.',
      );
    }

    async function startStream() {
      stopCamera();

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setStatus('no-camera');
        setErrorMessage(
          'Camera access requires a modern browser over HTTPS (or localhost). You can still upload photos below.',
        );
        return;
      }

      setStatus('requesting');
      setErrorMessage(null);

      try {
        const nextStream = await acquireStream(preferSimpleConstraintsRef.current);

        if (cancelled) {
          nextStream.getTracks().forEach((t) => t.stop());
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
          try {
            await videoRef.current.play();
          } catch {
            // Autoplay with muted + playsInline will resolve once metadata loads
          }
        }

        setStatus('ready');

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
        if (cancelled) return;
        const domErr = err as DOMException | undefined;
        const name = domErr?.name ?? '';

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
      const activeStream = streamRef.current;
      if (!activeStream) {
        if (!document.hidden && !cancelled) {
          void startStream();
        }
        return;
      }
      const tracks = activeStream.getVideoTracks();
      const allEnded =
        tracks.length === 0 || tracks.every((t) => t.readyState === 'ended');
      if (!document.hidden && allEnded) {
        void startStream();
        return;
      }
      const shouldEnable = !document.hidden;
      tracks.forEach((track) => {
        track.enabled = shouldEnable;
      });
      if (shouldEnable && videoRef.current?.paused) {
        void videoRef.current.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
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
