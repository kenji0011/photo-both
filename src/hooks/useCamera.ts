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

export function useCamera({ active, facingMode }: UseCameraOptions): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const stopCamera = useCallback(() => {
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
  }, []);

  const retry = useCallback(() => {
    setRetryToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!active) {
      stopCamera();
      setStatus('idle');
      return;
    }

    let cancelled = false;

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

      const isMobile =
        typeof window !== 'undefined' &&
        (window.innerWidth < 768 ||
          window.matchMedia?.('(pointer: coarse)').matches);

      const preferredConstraints: MediaStreamConstraints = {
        audio: false,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: isMobile ? 960 : 1280 },
          height: { ideal: isMobile ? 720 : 960 },
          frameRate: { ideal: 30, max: 30 },
        },
      };

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia(preferredConstraints);
        } catch {
          // Fallback to minimal video constraint for webcams that reject ideal dimensions
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode },
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        setStream(stream);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
          } catch {
            // Autoplay with muted + playsInline will resolve once metadata loads
          }
        }

        setStatus('ready');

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
      if (!activeStream) return;
      const shouldEnable = !document.hidden;
      activeStream.getVideoTracks().forEach((track) => {
        track.enabled = shouldEnable;
      });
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
