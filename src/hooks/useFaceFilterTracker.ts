import { useEffect, useRef, useState } from 'react';
import { drawFaceFiltersOnCanvas } from '../lib/faceFilters';
import {
  getFaceLandmarker,
  smoothLandmarkSets,
  type NormalizedPoint,
} from '../lib/faceTracker';
import type { FaceFilterId } from '../types/booth';

export type FaceTrackerStatus = 'idle' | 'loading' | 'ready' | 'error';

interface UseFaceFilterTrackerOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  active: boolean;
  faceFilterId: FaceFilterId;
  isMirrored: boolean;
  viewfinderWidth: number;
  viewfinderHeight: number;
}

// MediaPipe Video mode strictly requires strictly-monotonic integer timestamps across calls
let lastDetectorTimestampMs = 0;

// Cap MediaPipe inference (~20Hz desktop, ~15Hz mobile) so synchronous WebGL/WASM calls
// keep phones cool and never starve the Live Burst sampler on the main thread/GPU.
function getMinDetectIntervalMs(): number {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 66;
  }
  return 48;
}

/**
 * Runs real-time multi-face landmark tracking (up to 4 faces) whenever a live Face AR
 * filter is selected, smoothly rendering the Messenger-style filter onto the viewfinder
 * overlay canvas only when at least one face is detected.
 */
export function useFaceFilterTracker({
  videoRef,
  overlayCanvasRef,
  active,
  faceFilterId,
  isMirrored,
  viewfinderWidth,
  viewfinderHeight,
}: UseFaceFilterTrackerOptions) {
  const [status, setStatus] = useState<FaceTrackerStatus>('idle');
  const [detectedFaceCount, setDetectedFaceCount] = useState(0);

  const latestLandmarksRef = useRef<NormalizedPoint[][]>([]);
  const filterRef = useRef<FaceFilterId>(faceFilterId);
  filterRef.current = faceFilterId;
  const mirrorRef = useRef(isMirrored);
  mirrorRef.current = isMirrored;
  const sizeRef = useRef({ width: viewfinderWidth, height: viewfinderHeight });
  sizeRef.current = { width: viewfinderWidth, height: viewfinderHeight };

  const isTrackingEnabled = active && faceFilterId !== 'none';

  useEffect(() => {
    const clearCanvas = () => {
      const canvas = overlayCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    };

    if (!isTrackingEnabled) {
      latestLandmarksRef.current = [];
      setDetectedFaceCount(0);
      setStatus('idle');
      clearCanvas();
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastVideoTime = -1;
    let lastDetectAt = 0;
    let lastDrawnFilter: FaceFilterId = filterRef.current;
    let lastDrawnMirror = mirrorRef.current;
    let missedFrames = 0;
    let lastReportedCount = 0;

    setStatus('loading');

    void getFaceLandmarker()
      .then((landmarker) => {
        if (cancelled) return;
        setStatus('ready');

        const tick = () => {
          if (cancelled) return;
          rafId = window.requestAnimationFrame(tick);

          if (typeof document !== 'undefined' && document.hidden) {
            return;
          }

          const video = videoRef.current;
          const canvas = overlayCanvasRef.current;
          if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) {
            return;
          }

          // Run throttled inference whenever a fresh video frame arrives
          const frameNow = performance.now();
          let needsRedraw =
            filterRef.current !== lastDrawnFilter ||
            mirrorRef.current !== lastDrawnMirror;

          if (
            video.currentTime !== lastVideoTime &&
            frameNow - lastDetectAt >= getMinDetectIntervalMs()
          ) {
            lastVideoTime = video.currentTime;
            lastDetectAt = frameNow;
            needsRedraw = true;
            const nowTs = Math.max(
              Math.round(frameNow),
              lastDetectorTimestampMs + 1,
            );
            lastDetectorTimestampMs = nowTs;

            try {
              const result = landmarker.detectForVideo(video, nowTs);
              const rawFaces = result.faceLandmarks ?? [];

              if (rawFaces.length > 0) {
                missedFrames = 0;
                latestLandmarksRef.current = smoothLandmarkSets(
                  latestLandmarksRef.current,
                  rawFaces,
                  0.54,
                );
              } else {
                missedFrames += 1;
                if (missedFrames >= 3) {
                  latestLandmarksRef.current = [];
                }
              }

              const nextCount = latestLandmarksRef.current.length;
              if (nextCount !== lastReportedCount) {
                lastReportedCount = nextCount;
                setDetectedFaceCount(nextCount);
              }
            } catch {
              // Ignore single-frame inference hiccups during camera switches
            }
          }

          if (!needsRedraw) return;
          lastDrawnFilter = filterRef.current;
          lastDrawnMirror = mirrorRef.current;

          // Draw crisp HiDPI overlay aligned 1-to-1 with object-cover video (1.5x cap on mobile)
          const { width, height } = sizeRef.current;
          if (width <= 0 || height <= 0) return;

          const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
          const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
          const pixelW = Math.max(1, Math.round(width * dpr));
          const pixelH = Math.max(1, Math.round(height * dpr));
          if (canvas.width !== pixelW || canvas.height !== pixelH) {
            canvas.width = pixelW;
            canvas.height = pixelH;
          }

          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);

          if (
            filterRef.current !== 'none' &&
            latestLandmarksRef.current.length > 0
          ) {
            drawFaceFiltersOnCanvas(
              ctx,
              latestLandmarksRef.current,
              filterRef.current,
              video.videoWidth,
              video.videoHeight,
              width,
              height,
              mirrorRef.current,
              frameNow,
            );
          }
        };

        rafId = window.requestAnimationFrame(tick);
      })
      .catch(() => {
        if (cancelled) return;
        latestLandmarksRef.current = [];
        setDetectedFaceCount(0);
        setStatus('error');
        clearCanvas();
      });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      latestLandmarksRef.current = [];
      clearCanvas();
    };
  }, [isTrackingEnabled, overlayCanvasRef, videoRef]);

  return {
    status,
    detectedFaceCount,
    latestLandmarksRef,
  };
}
