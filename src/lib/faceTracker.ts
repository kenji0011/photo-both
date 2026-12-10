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

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface FaceExpressions {
  jawOpen: number;
  smile: number;
  browUp: number;
  /** Screen-left eye solo wink strength [0..1] */
  winkLeft: number;
  /** Screen-right eye solo wink strength [0..1] */
  winkRight: number;
  pucker: number;
}

export const NEUTRAL_EXPRESSIONS: FaceExpressions = {
  jawOpen: 0,
  smile: 0,
  browUp: 0,
  winkLeft: 0,
  winkRight: 0,
  pucker: 0,
};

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

/**
 * Full 3D rigid head pose in screen-aligned right-handed pixel coordinates
 * (+X right, +Y up = -screenY, +Z toward camera) with yaw-invariant 3D scale.
 */
export interface TrackedFacePose3D {
  /** Rock-steady skull anchor at the nose bridge (#168) */
  origin: Point3D;
  leftEye: Point3D;
  rightEye: Point3D;
  eyeMid: Point3D;
  forehead: Point3D;
  chin: Point3D;
  noseTip: Point3D;
  leftTemple: Point3D;
  rightTemple: Point3D;
  leftCheek: Point3D;
  rightCheek: Point3D;
  mouthCenter: Point3D;
  /** Orthonormal right-handed 3D basis vectors (det = +1) */
  right: Point3D;
  up: Point3D;
  forward: Point3D;
  /** Yaw-invariant 3D Euclidean temple-to-temple width in target pixels */
  scale: number;
  faceHeight3D: number;
  yaw: number;
  pitch: number;
  roll: number;
  expressions: FaceExpressions;
}

export interface BlendshapeCategoryLike {
  categoryName: string;
  score: number;
}

// Official MediaPipe Tasks Vision 1.3.0 WASM & float16 face landmarker model
const WASM_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let landmarkerPromise: Promise<FaceLandmarker> | null = null;
let cachedLandmarker: FaceLandmarker | null = null;

/**
 * Lazily initializes and caches the browser-native MediaPipe FaceLandmarker
 * with 478 3D landmarks and 52 real-time expression blendshapes enabled.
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
        outputFaceBlendshapes: true,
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
 * and optionally mirrored 2D target rectangle used by both the viewfinder `<video>` and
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

/**
 * Projects a normalized 3D MediaPipe landmark into Three.js right-handed screen-aligned
 * pixel space: +X right [0..targetW], +Y up [-targetH..0], +Z toward camera.
 */
export function projectNormalizedLandmark3D(
  pt: NormalizedPoint,
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number,
  mirror: boolean,
): Point3D {
  const { sx, sy, sw, sh } = computeCoverCrop(
    srcWidth,
    srcHeight,
    targetWidth,
    targetHeight,
  );
  const safeSw = Math.max(1, sw);
  const safeSh = Math.max(1, sh);

  const scaleX = targetWidth / safeSw;
  const vx = pt.x * srcWidth;
  const vy = pt.y * srcHeight;

  let tx = (vx - sx) * scaleX;
  const ty = ((vy - sy) / safeSh) * targetHeight;
  if (mirror) {
    tx = targetWidth - tx;
  }

  // MediaPipe z shares x (srcWidth) scale with negative z closer to camera
  const tz = -(pt.z ?? 0) * srcWidth * scaleX;
  return { x: tx, y: -ty, z: tz };
}

function mid(a: Point2D, b: Point2D): Point2D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function mid3(a: Point3D, b: Point3D): Point3D {
  return {
    x: (a.x + b.x) * 0.5,
    y: (a.y + b.y) * 0.5,
    z: (a.z + b.z) * 0.5,
  };
}

function sub3(a: Point3D, b: Point3D): Point3D {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function len3(v: Point3D): number {
  return Math.hypot(v.x, v.y, v.z);
}

function norm3(v: Point3D, fallback: Point3D): Point3D {
  const l = len3(v);
  if (l < 1e-6) return fallback;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

function cross3(a: Point3D, b: Point3D): Point3D {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot3(a: Point3D, b: Point3D): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Converts MediaPipe's 52 ARKit blendshape categories into clean, mirror-aware
 * expression triggers (preventing dual-eye blinks from false-triggering solo winks).
 */
export function extractFaceExpressions(
  categories: readonly BlendshapeCategoryLike[] | undefined,
  mirror: boolean,
): FaceExpressions {
  if (!categories || categories.length === 0) {
    return NEUTRAL_EXPRESSIONS;
  }

  let jawOpen = 0;
  let smileL = 0;
  let smileR = 0;
  let browInnerUp = 0;
  let browOuterL = 0;
  let browOuterR = 0;
  let blinkL = 0;
  let blinkR = 0;
  let pucker = 0;

  for (let i = 0; i < categories.length; i++) {
    const { categoryName, score } = categories[i];
    switch (categoryName) {
      case 'jawOpen':
        jawOpen = score;
        break;
      case 'mouthSmileLeft':
        smileL = score;
        break;
      case 'mouthSmileRight':
        smileR = score;
        break;
      case 'browInnerUp':
        browInnerUp = score;
        break;
      case 'browOuterUpLeft':
        browOuterL = score;
        break;
      case 'browOuterUpRight':
        browOuterR = score;
        break;
      case 'eyeBlinkLeft':
        blinkL = score;
        break;
      case 'eyeBlinkRight':
        blinkR = score;
        break;
      case 'mouthPucker':
        pucker = score;
        break;
    }
  }

  // Solo wink gating: require one eye noticeably closed while the other stays open
  const rawWinkA = blinkL > 0.42 && blinkR < 0.26 ? clamp01((blinkL - 0.35) / 0.45) : 0;
  const rawWinkB = blinkR > 0.42 && blinkL < 0.26 ? clamp01((blinkR - 0.35) / 0.45) : 0;

  // In MediaPipe, Left/Right are anatomical subject sides; in un-mirrored video,
  // subject's right eye is on screen-left; when mirrored, subject's left eye is on screen-left.
  const winkLeft = mirror ? rawWinkA : rawWinkB;
  const winkRight = mirror ? rawWinkB : rawWinkA;

  return {
    jawOpen: clamp01(jawOpen),
    smile: clamp01((smileL + smileR) * 0.5),
    browUp: clamp01(Math.max(browInnerUp, (browOuterL + browOuterR) * 0.5)),
    winkLeft,
    winkRight,
    pucker: clamp01(pucker),
  };
}

export function smoothExpressions(
  prev: FaceExpressions | undefined,
  next: FaceExpressions,
  alpha = 0.45,
): FaceExpressions {
  if (!prev) return next;
  const inv = 1 - alpha;
  return {
    jawOpen: prev.jawOpen * inv + next.jawOpen * alpha,
    smile: prev.smile * inv + next.smile * alpha,
    browUp: prev.browUp * inv + next.browUp * alpha,
    winkLeft: prev.winkLeft * inv + next.winkLeft * alpha,
    winkRight: prev.winkRight * inv + next.winkRight * alpha,
    pucker: prev.pucker * inv + next.pucker * alpha,
  };
}

/**
 * Extracts mirror-invariant facial anchor points and pose metrics from MediaPipe's
 * 468/478-landmark mesh so 2D fallback filters align accurately at any resolution or crop.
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
 * Computes a rock-steady 3D orthonormal head pose basis (+X right, +Y up, +Z out of face)
 * and yaw-invariant 3D head scale in Three.js screen-aligned pixel coordinates.
 */
export function extractTrackedFacePose3D(
  landmarks: NormalizedPoint[],
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number,
  mirror: boolean,
  expressions: FaceExpressions = NEUTRAL_EXPRESSIONS,
): TrackedFacePose3D | null {
  if (!landmarks || landmarks.length < 455) return null;

  const p3 = (idx: number) =>
    projectNormalizedLandmark3D(
      landmarks[idx],
      srcWidth,
      srcHeight,
      targetWidth,
      targetHeight,
      mirror,
    );

  // Anatomical left/right indices; swap consistently based on mirror so +X always points screen-right
  const eyeLeftAnat = mid3(p3(33), p3(133));
  const eyeRightAnat = mid3(p3(362), p3(263));
  const [leftEye, rightEye] = mirror
    ? [eyeRightAnat, eyeLeftAnat]
    : [eyeLeftAnat, eyeRightAnat];

  const templeLeftAnat = p3(234);
  const templeRightAnat = p3(454);
  const [leftTemple, rightTemple] = mirror
    ? [templeRightAnat, templeLeftAnat]
    : [templeLeftAnat, templeRightAnat];

  const cheekLeftAnat = p3(50);
  const cheekRightAnat = p3(280);
  const [leftCheek, rightCheek] = mirror
    ? [cheekRightAnat, cheekLeftAnat]
    : [cheekLeftAnat, cheekRightAnat];

  const forehead = p3(10);
  const chin = p3(152);
  const noseTip = p3(1);
  const origin = p3(168); // Skull-locked nose bridge between eyes
  const mouthCenter = mid3(p3(13), p3(14));
  const eyeMid = mid3(leftEye, rightEye);

  // Blend temple axis + eye axis for clean yaw tracking without single-point wobble
  const templeAxis = norm3(sub3(rightTemple, leftTemple), { x: 1, y: 0, z: 0 });
  const eyeAxis = norm3(sub3(rightEye, leftEye), { x: 1, y: 0, z: 0 });
  const rawRight = norm3(
    {
      x: templeAxis.x * 0.65 + eyeAxis.x * 0.35,
      y: templeAxis.y * 0.65 + eyeAxis.y * 0.35,
      z: templeAxis.z * 0.65 + eyeAxis.z * 0.35,
    },
    { x: 1, y: 0, z: 0 },
  );

  // Skull vertical axis: forehead minus chin (in +Y-up space, forehead.y > chin.y)
  const rawUp = norm3(sub3(forehead, chin), { x: 0, y: 1, z: 0 });

  // Right-handed Gram-Schmidt orthonormal basis: forward = right × up (always points out of face!)
  let forward = norm3(cross3(rawRight, rawUp), { x: 0, y: 0, z: 1 });
  // Ensure forward points roughly toward noseTip from temple midpoint
  const noseOut = sub3(noseTip, mid3(leftTemple, rightTemple));
  if (len3(noseOut) > 1 && dot3(forward, noseOut) < 0) {
    forward = { x: -forward.x, y: -forward.y, z: -forward.z };
  }
  const up = norm3(cross3(forward, rawRight), { x: 0, y: 1, z: 0 });
  const right = norm3(cross3(up, forward), { x: 1, y: 0, z: 0 });

  // Yaw-invariant 3D head width in pixels
  const templeDist3D = len3(sub3(rightTemple, leftTemple));
  const eyeDist3D = len3(sub3(rightEye, leftEye));
  const scale = Math.max(24, Math.max(templeDist3D, eyeDist3D * 2.15));
  const faceHeight3D = Math.max(scale * 0.95, len3(sub3(forehead, chin)));

  const yaw = Math.atan2(forward.x, Math.max(0.001, forward.z));
  const pitch = Math.asin(Math.max(-1, Math.min(1, forward.y)));
  const roll = Math.atan2(right.y, right.x);

  return {
    origin,
    leftEye,
    rightEye,
    eyeMid,
    forehead,
    chin,
    noseTip,
    leftTemple,
    rightTemple,
    leftCheek,
    rightCheek,
    mouthCenter,
    right,
    up,
    forward,
    scale,
    faceHeight3D,
    yaw,
    pitch,
    roll,
    expressions,
  };
}

/**
 * Exponentially smooths detected normalized 3D landmark arrays between consecutive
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
      const nextZ = pt.z;
      const smoothedZ =
        typeof nextZ === 'number'
          ? (typeof prev.z === 'number' ? prev.z : nextZ) * inv + nextZ * alpha
          : undefined;
      return {
        x: prev.x * inv + pt.x * alpha,
        y: prev.y * inv + pt.y * alpha,
        z: smoothedZ,
      };
    });
  });
}
