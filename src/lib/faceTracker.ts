import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { computeCoverCrop } from './cropMath';

export interface NormalizedPoint {
  x: number;
  y: number;
  z?: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface TrackedFacePose {
  leftEye: Point2D;
  rightEye: Point2D;
  eyeMid: Point2D;
  eyeDist: number;
  faceWidth: number;
  faceHeight: number;
  roll: number;
  forehead: Point2D;
  chin: Point2D;
  noseTip: Point2D;
  noseBridge: Point2D;
  leftTemple: Point2D;
  rightTemple: Point2D;
  leftCheek: Point2D;
  rightCheek: Point2D;
  mouthCenter: Point2D;
  mouthWidth: number;
  mouthOpenRatio: number;
}

// Official MediaPipe Tasks Vision 1.3.0 WASM & float16 face landmarker model
const WASM_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let landmarkerPromise: Promise<FaceLandmarker> | null = null;
let cachedLandmarker: FaceLandmarker | null = null;

/**
 * Lazily initializes and caches the browser-native MediaPipe FaceLandmarker.
 * Code-split via dynamic import so zero ML runtime is downloaded until the user
 * actually selects a live face filter.
 */
export async function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (cachedLandmarker) return cachedLandmarker;
  if (landmarkerPromise) return landmarkerPromise;

  landmarkerPromise = (async () => {
    const vision = await import('@mediapipe/tasks-vision');
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_BASE_URL);

    const createWithDelegate = async (delegate: 'GPU' | 'CPU') =>
      vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: FACE_MODEL_URL,
          delegate,
        },
        runningMode: 'VIDEO',
        numFaces: 4,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

    try {
      const instance = await createWithDelegate('GPU');
      cachedLandmarker = instance;
      return instance;
    } catch {
      // Fallback gracefully to CPU WASM on browsers without WebGL2 float textures
      const instance = await createWithDelegate('CPU');
      cachedLandmarker = instance;
      return instance;
    }
  })().catch((err) => {
    landmarkerPromise = null;
    throw err;
  });

  return landmarkerPromise;
}

/**
 * Projects a single normalized MediaPipe landmark [0..1] into the exact cover-cropped
 * and optionally mirrored target rectangle used by both the viewfinder `<video>` and
 * Canvas `drawImageCover(...)` captures.
 */
export function projectNormalizedLandmark(
  pt: NormalizedPoint,
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number,
  mirror: boolean,
): Point2D {
  const { sx, sy, sw, sh } = computeCoverCrop(
    srcWidth,
    srcHeight,
    targetWidth,
    targetHeight,
  );
  const safeSw = Math.max(1, sw);
  const safeSh = Math.max(1, sh);

  const vx = pt.x * srcWidth;
  const vy = pt.y * srcHeight;

  let tx = ((vx - sx) / safeSw) * targetWidth;
  const ty = ((vy - sy) / safeSh) * targetHeight;
  if (mirror) {
    tx = targetWidth - tx;
  }
  return { x: tx, y: ty };
}

function mid(a: Point2D, b: Point2D): Point2D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Extracts mirror-invariant facial anchor points and pose metrics from MediaPipe's
 * 468/478-landmark mesh so AR filters align accurately at any resolution or crop.
 */
export function extractTrackedFacePose(
  landmarks: NormalizedPoint[],
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number,
  mirror: boolean,
): TrackedFacePose | null {
  if (!landmarks || landmarks.length < 455) return null;

  const p = (idx: number) =>
    projectNormalizedLandmark(
      landmarks[idx],
      srcWidth,
      srcHeight,
      targetWidth,
      targetHeight,
      mirror,
    );

  const eyeA = mid(p(33), p(133));
  const eyeB = mid(p(362), p(263));
  const [leftEye, rightEye] = eyeA.x <= eyeB.x ? [eyeA, eyeB] : [eyeB, eyeA];

  const templeA = p(234);
  const templeB = p(454);
  const [leftTemple, rightTemple] =
    templeA.x <= templeB.x ? [templeA, templeB] : [templeB, templeA];

  const cheekA = p(50);
  const cheekB = p(280);
  const [leftCheek, rightCheek] =
    cheekA.x <= cheekB.x ? [cheekA, cheekB] : [cheekB, cheekA];

  const forehead = p(10);
  const chin = p(152);
  const noseTip = p(1);
  const noseBridge = p(168);
  const upperLip = p(13);
  const lowerLip = p(14);
  const mouthA = p(61);
  const mouthB = p(291);

  const eyeMid = mid(leftEye, rightEye);
  const eyeDist = Math.max(8, dist(leftEye, rightEye));
  const faceWidth = Math.max(eyeDist * 1.45, dist(leftTemple, rightTemple));
  const faceHeight = Math.max(eyeDist * 1.6, dist(forehead, chin));
  const roll = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
  const mouthCenter = mid(upperLip, lowerLip);
  const mouthWidth = Math.max(6, dist(mouthA, mouthB));
  const mouthOpenRatio = dist(upperLip, lowerLip) / Math.max(1, faceHeight);

  return {
    leftEye,
    rightEye,
    eyeMid,
    eyeDist,
    faceWidth,
    faceHeight,
    roll,
    forehead,
    chin,
    noseTip,
    noseBridge,
    leftTemple,
    rightTemple,
    leftCheek,
    rightCheek,
    mouthCenter,
    mouthWidth,
    mouthOpenRatio,
  };
}

/**
 * Exponentially smooths detected normalized landmark arrays between consecutive
 * video frames to eliminate high-frequency tremor while staying snappy on turns.
 */
export function smoothLandmarkSets(
  prevSets: NormalizedPoint[][],
  nextSets: NormalizedPoint[][],
  alpha = 0.54,
): NormalizedPoint[][] {
  if (nextSets.length === 0) return [];
  if (prevSets.length === 0) {
    return nextSets.map((face) => face.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z })));
  }

  const usedPrev = new Set<number>();

  return nextSets.map((face) => {
    const nose = face[1] ?? face[0];
    let bestIdx = -1;
    let bestDist = 0.18; // max normalized screen jump to consider same face

    for (let i = 0; i < prevSets.length; i++) {
      if (usedPrev.has(i)) continue;
      const prevFace = prevSets[i];
      const prevNose = prevFace[1] ?? prevFace[0];
      if (!nose || !prevNose || prevFace.length !== face.length) continue;
      const d = Math.hypot(nose.x - prevNose.x, nose.y - prevNose.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) {
      return face.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z }));
    }

    usedPrev.add(bestIdx);
    const prevFace = prevSets[bestIdx];
    const inv = 1 - alpha;
    return face.map((pt, j) => {
      const prev = prevFace[j];
      return {
        x: prev.x * inv + pt.x * alpha,
        y: prev.y * inv + pt.y * alpha,
        z: pt.z,
      };
    });
  });
}
