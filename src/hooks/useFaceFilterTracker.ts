import { useCallback, useEffect, useRef, useState } from 'react';
import { is3DArFilter } from '../lib/arPhysics';
import type { FaceExpressions, NormalizedPoint } from '../lib/faceTracker';
import type { FaceFilterId } from '../types/booth';

export type FaceTrackerStatus = 'idle' | 'loading' | 'ready' | 'error';

type Ar3DModule = typeof import('../lib/arWebglEngine');
type FaceTrackerModule = typeof import('../lib/faceTracker');
type FaceFiltersModule = typeof import('../lib/faceFilters');

let cachedAr3DModule: Ar3DModule | null = null;
let ar3DModulePromise: Promise<Ar3DModule | null> | null = null;

let cachedTrackerModule: FaceTrackerModule | null = null;
let trackerModulePromise: Promise<FaceTrackerModule> | null = null;

let cachedFiltersModule: FaceFiltersModule | null = null;
let filtersModulePromise: Promise<FaceFiltersModule> | null = null;

/**
 * Dynamically imports the Three.js WebGL 3D AR engine ONLY when a user selects
 * one of the flagship 3D filters — keeping initial bundle overhead at 0 KB.
 */
function loadAr3DModule(): Promise<Ar3DModule | null> {
  if (cachedAr3DModule) return Promise.resolve(cachedAr3DModule);
  if (ar3DModulePromise) return ar3DModulePromise;
  ar3DModulePromise = import('../lib/arWebglEngine')
    .then((mod) => {
      cachedAr3DModule = mod;
      return mod;
    })
    .catch(() => {
      ar3DModulePromise = null;
      return null;
    });
  return ar3DModulePromise;
}

function loadTrackerModule(): Promise<FaceTrackerModule> {
  if (cachedTrackerModule) return Promise.resolve(cachedTrackerModule);
  if (trackerModulePromise) return trackerModulePromise;
  trackerModulePromise = import('../lib/faceTracker')
    .then((mod) => {
      cachedTrackerModule = mod;
      return mod;
    })
    .catch((err) => {
      trackerModulePromise = null;
      throw err;
    });
  return trackerModulePromise;
}

function loadFiltersModule(): Promise<FaceFiltersModule> {
  if (cachedFiltersModule) return Promise.resolve(cachedFiltersModule);
  if (filtersModulePromise) return filtersModulePromise;
  filtersModulePromise = import('../lib/faceFilters')
    .then((mod) => {
      cachedFiltersModule = mod;
      return mod;
    })
    .catch((err) => {
      filtersModulePromise = null;
      throw err;
    });
  return filtersModulePromise;
}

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

// Cap MediaPipe inference (~24Hz desktop, ~16Hz mobile) while Three.js spring physics
// and 3D particles animate smoothly every rAF frame (60fps) between inference ticks!
function getMinDetectIntervalMs(): number {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 62;
  }
  return 42;
}

/**
 * Runs real-time multi-face 3D landmark + 52-blendshape tracking (up to 4 faces)
 * and renders either the lazy-loaded Three.js 3D WebGL AR engine (for flagship 3D filters,
 * with automatic 2D Canvas fallback) or classic 2D Canvas AR filters.
 *
 * Face tracker, 2D filter renderers, and Three.js 3D AR engine are ALL lazy-loaded
 * strictly on demand when `faceFilterId !== 'none'`.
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
  const latestExpressionsRef = useRef<FaceExpressions[]>([]);
  const filterRef = useRef<FaceFilterId>(faceFilterId);
  filterRef.current = faceFilterId;
  const mirrorRef = useRef(isMirrored);
  mirrorRef.current = isMirrored;
  const sizeRef = useRef({ width: viewfinderWidth, height: viewfinderHeight });
  sizeRef.current = { width: viewfinderWidth, height: viewfinderHeight };

  const isTrackingEnabled = active && faceFilterId !== 'none';
  const wants3D = is3DArFilter(faceFilterId);

  // Release the Three.js WebGL context & VRAM immediately when leaving CaptureBooth
  useEffect(() => {
    return () => {
      cachedAr3DModule?.dispose3DArEngine();
    };
  }, []);

  // Lazy-load the Three.js 3D AR module on demand whenever a flagship 3D filter is active
  useEffect(() => {
    if (!wants3D || !active) return;
    void loadAr3DModule().then((mod) => {
      mod?.reset3DArSession();
    });
  }, [wants3D, active, faceFilterId]);

  /**
   * Unified capture drawer used by high-res still PNGs, 1.5s Live Burst GIF/Story frames,
   * and Duo captures so every saved photo includes the EXACT 3D WebGL AR look.
   */
  const drawCapturedArOverlay = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      faces: NormalizedPoint[][],
      expressions: FaceExpressions[],
      filter: FaceFilterId,
      srcW: number,
      srcH: number,
      targetW: number,
      targetH: number,
      mirror: boolean,
      nowMs: number,
    ) => {
      if (filter === 'none' || faces.length === 0) return;

      if (is3DArFilter(filter) && cachedAr3DModule) {
        const rendered = cachedAr3DModule.render3DArFilterToCanvas(
          ctx,
          faces,
          expressions,
          filter,
          srcW,
          srcH,
          targetW,
          targetH,
          mirror,
          nowMs,
          false, // Don't double-step physics during capture snapshots
          1,
        );
        if (rendered) return;
      }

      // Automatic seamless fallback to crisp 2D Canvas rendering
      cachedFiltersModule?.drawFaceFiltersOnCanvas(
        ctx,
        faces,
        filter,
        srcW,
        srcH,
        targetW,
        targetH,
        mirror,
        nowMs,
      );
    },
    [],
  );

  useEffect(() => {
    const clearCanvas = () => {
      const canvas = overlayCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    };

    if (!isTrackingEnabled) {
      latestLandmarksRef.current = [];
      latestExpressionsRef.current = [];
      setDetectedFaceCount(0);
      setStatus('idle');
      cachedAr3DModule?.reset3DArSession();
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

    const initPromises = Promise.all([
      loadTrackerModule().then((mod) => mod.getFaceLandmarker().then((landmarker) => ({ mod, landmarker }))),
      loadFiltersModule(),
      is3DArFilter(filterRef.current)
        ? loadAr3DModule()
        : Promise.resolve(cachedAr3DModule),
    ]);

    void initPromises
      .then(([{ mod: trackerMod, landmarker }, filtersMod]) => {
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

          const frameNow = performance.now();
          const activeFilter = filterRef.current;
          const using3D = is3DArFilter(activeFilter) && Boolean(cachedAr3DModule);

          // 3D AR filters redraw smoothly every rAF so spring physics, orbiting halo stars,
          // and expression particle bursts run at a silky 60fps between inference ticks!
          let needsRedraw =
            using3D ||
            activeFilter !== lastDrawnFilter ||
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
              const rawBlendshapes = result.faceBlendshapes ?? [];

              if (rawFaces.length > 0) {
                missedFrames = 0;
                latestLandmarksRef.current = trackerMod.smoothLandmarkSets(
                  latestLandmarksRef.current,
                  rawFaces,
                  0.54,
                );
                latestExpressionsRef.current = rawFaces.map((_, idx) => {
                  const rawExpr = trackerMod.extractFaceExpressions(
                    rawBlendshapes[idx]?.categories,
                    mirrorRef.current,
                  );
                  return trackerMod.smoothExpressions(
                    latestExpressionsRef.current[idx],
                    rawExpr,
                    0.48,
                  );
                });
              } else {
                missedFrames += 1;
                if (missedFrames >= 3) {
                  latestLandmarksRef.current = [];
                  latestExpressionsRef.current = [];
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
          lastDrawnFilter = activeFilter;
          lastDrawnMirror = mirrorRef.current;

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
            activeFilter !== 'none' &&
            latestLandmarksRef.current.length > 0
          ) {
            let rendered3D = false;
            if (using3D && cachedAr3DModule) {
              rendered3D = cachedAr3DModule.render3DArFilterToCanvas(
                ctx,
                latestLandmarksRef.current,
                latestExpressionsRef.current,
                activeFilter,
                video.videoWidth,
                video.videoHeight,
                width,
                height,
                mirrorRef.current,
                frameNow,
                true,
                dpr,
              );
            }

            if (!rendered3D) {
              filtersMod.drawFaceFiltersOnCanvas(
                ctx,
                latestLandmarksRef.current,
                activeFilter,
                video.videoWidth,
                video.videoHeight,
                width,
                height,
                mirrorRef.current,
                frameNow,
              );
            }
          }
        };

        rafId = window.requestAnimationFrame(tick);
      })
      .catch(() => {
        if (cancelled) return;
        latestLandmarksRef.current = [];
        latestExpressionsRef.current = [];
        setDetectedFaceCount(0);
        setStatus('error');
        clearCanvas();
      });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      latestLandmarksRef.current = [];
      latestExpressionsRef.current = [];
      clearCanvas();
    };
  }, [isTrackingEnabled, overlayCanvasRef, videoRef]);

  return {
    status,
    detectedFaceCount,
    latestLandmarksRef,
    latestExpressionsRef,
    drawCapturedArOverlay,
  };
}
