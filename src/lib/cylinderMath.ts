/**
 * Pure 3D cylindrical drum projection & hit-testing math inspired by
 * Outpace Studios' Orbit carousel, adapted for KOMA Booth's 35mm heritage filmstrip.
 *
 * Coordinate convention:
 * - Normalized 3D space where cylinder radius R = 1.0 (configurable).
 * - Front center of the cylinder sits at angle = 0 (closest to viewer, z = 0).
 * - As |angle| increases toward the horizon, cards curve smoothly backward
 *   along the cylinder wall and bow upward due to the camera pitch (`tilt`).
 * - Screen projection uses +X right, +Y down (standard Canvas 2D coords);
 *   WebGL converts +Y down to clip-space +Y up via negation.
 */

export interface CylinderConfig {
  /** Number of evenly spaced panel slots around the full 360-degree cylinder */
  slotCount: number;
  /** Cylinder radius in world units */
  radius: number;
  /** Angular width of each card panel along the cylinder (radians) */
  panelArc: number;
  /** Vertical height of each card panel in world units */
  panelHeight: number;
  /** Camera pitch tilt in radians (positive bows the center downward & curves sides upward) */
  tilt: number;
  /** Perspective camera distance from the cylinder front wall (world units) */
  perspective: number;
  /** Screen-space vertical offset applied after projection to center the curved arc */
  verticalShift: number;
}

export interface ProjectedCylinderPoint {
  /** Projected horizontal coordinate in normalized viewport space */
  x: number;
  /** Projected vertical coordinate in normalized viewport space (+Y down) */
  y: number;
  /** World depth relative to the front wall (0 at front center, negative toward sides) */
  z: number;
  /** Perspective divisor (> 0; 1.0 at front center, > 1.0 as panels recede) */
  w: number;
  /** Angular position on the cylinder (radians, 0 = straight ahead) */
  angle: number;
}

export interface ViewportScale {
  /** Pixels per normalized world unit along X and Y */
  pxPerUnit: number;
  /** Horizontal pixel center of canvas */
  centerX: number;
  /** Vertical pixel center of canvas */
  centerY: number;
}

export const DEFAULT_CYLINDER_CONFIG: CylinderConfig = {
  slotCount: 12, // 3 seamless repetitions of KOMA's 4 heritage eras
  radius: 1.0,
  panelArc: 0.445, // ~25.5 deg per card, ~4.5 deg clean breathing gap
  panelHeight: 0.34, // Sleek 35mm film card proportion (~1.33:1)
  tilt: 0.255, // Subtle downward center bow + sweeping upward side arc
  perspective: 2.55,
  verticalShift: 0.215,
};

/**
 * Wraps any angle in radians into the principal range (-PI, PI].
 */
export function wrapAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  let a = ((angle + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  if (a <= -Math.PI) a += twoPi;
  return a;
}

/**
 * Positive integer modulo that works cleanly for negative inputs.
 */
export function modIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

/**
 * Exact geometric silhouette (tangent horizon) angle where the curved cylinder
 * turns perpendicular to the viewer's line of sight and starts facing away.
 * Clipping slightly inside this angle prevents any backface fold-over.
 */
export function computeCylinderHorizon(config: CylinderConfig): number {
  const cosH = Math.min(
    0.98,
    Math.max(0.05, (config.radius * Math.cos(config.tilt)) / (config.perspective + config.radius)),
  );
  return Math.acos(cosH) - 0.025;
}

/**
 * Projects a local point (u, v) on a cylindrical panel centered at `theta`
 * into normalized screen coordinates (+X right, +Y down).
 *
 * - `u` in [0, 1] runs left -> right across the card
 * - `v` in [0, 1] runs top -> bottom down the card
 */
export function projectCylinderPoint(
  u: number,
  v: number,
  theta: number,
  config: CylinderConfig,
  tiltOffset = 0,
): ProjectedCylinderPoint {
  const effectiveTilt = config.tilt + tiltOffset;
  const angle = theta + (u - 0.5) * config.panelArc;
  const sinA = Math.sin(angle);
  const cosA = Math.cos(angle);
  const sinT = Math.sin(effectiveTilt);
  const cosT = Math.cos(effectiveTilt);

  const worldX = config.radius * sinA;
  const worldY = (v - 0.5) * config.panelHeight + config.radius * cosA * sinT;
  const worldZ = config.radius * cosA * cosT - config.radius;
  const w = (config.perspective - worldZ) / config.perspective;

  return {
    x: worldX / w,
    y: worldY / w - config.verticalShift,
    z: worldZ,
    w,
    angle,
  };
}

/**
 * Computes responsive pixel scaling so desktop shows the full sweeping panoramic
 * drum (3 full cards + 2 partial curving side cards) while narrow mobile screens
 * zoom in slightly so the centered 35mm frame stays crisp and legible alongside
 * curved peeking neighbors.
 */
export function computeViewportScale(
  width: number,
  height: number,
  config: CylinderConfig,
): ViewportScale {
  const horizon = computeCylinderHorizon(config);
  const rim = projectCylinderPoint(0.5, 0.5, horizon, config);
  const halfDrumWorldW = Math.max(0.5, Math.abs(rim.x));

  // On desktop fit the entire drum horizon-to-horizon; on narrow screens zoom in
  // smoothly so the center card fills ~60-66% of the viewport width.
  const isCompact = width < 640;
  const isTablet = width >= 640 && width < 1024;
  const targetHalfWorldSpan = isCompact
    ? 0.36
    : isTablet
      ? 0.56
      : halfDrumWorldW * 0.96;

  const scaleByWidth = (width * 0.5) / targetHalfWorldSpan;
  const scaleByHeight = height / (config.panelHeight * 1.48);
  const pxPerUnit = Math.min(scaleByWidth, scaleByHeight);

  return {
    pxPerUnit,
    centerX: width * 0.5,
    centerY: height * 0.515,
  };
}

/**
 * Computes the angular step (radians) between adjacent slots around the cylinder.
 */
export function getSlotStep(slotCount: number): number {
  return (Math.PI * 2) / slotCount;
}

/**
 * Returns the nearest continuous integer virtual slot index for a given cylinder rotation.
 */
export function nearestVirtualSlot(rotation: number, slotCount: number): number {
  return Math.round(rotation / getSlotStep(slotCount));
}

/**
 * Shortest signed integer slot delta to reach `targetEraIdx` from `currentVirtualSlot`
 * when `eraCount` eras repeat around the cylinder.
 */
export function shortestEraStep(
  currentVirtualSlot: number,
  targetEraIdx: number,
  eraCount: number,
): number {
  const currentEra = modIndex(currentVirtualSlot, eraCount);
  let diff = modIndex(targetEraIdx - currentEra, eraCount);
  if (diff > eraCount / 2) {
    diff -= eraCount;
  }
  return diff;
}

export interface CylinderHitResult {
  /** Signed slot offset relative to the currently centered virtual slot (0 = center, -1 = left, +1 = right) */
  slotOffset: number;
  /** Physical cylinder slot index in [0, slotCount - 1] */
  slotIndex: number;
  /** Normalized horizontal coordinate on the hit card [0, 1] */
  u: number;
  /** Normalized vertical coordinate on the hit card [0, 1] */
  v: number;
}

/**
 * Hit-tests a canvas pixel coordinate (px, py) against all visible curved cylinder
 * panels. Returns the clicked/hovered panel offset relative to the centered slot,
 * or `null` if the pointer is in empty space or outside the cylinder horizon.
 */
export function hitTestCylinderPanel(
  px: number,
  py: number,
  canvasWidth: number,
  canvasHeight: number,
  rotation: number,
  config: CylinderConfig,
  tiltOffset = 0,
): CylinderHitResult | null {
  const vp = computeViewportScale(canvasWidth, canvasHeight, config);
  const normX = (px - vp.centerX) / vp.pxPerUnit;
  const normY = (py - vp.centerY) / vp.pxPerUnit;

  const horizon = computeCylinderHorizon(config);
  const slotStep = getSlotStep(config.slotCount);
  const centerVirtual = nearestVirtualSlot(rotation, config.slotCount);

  // Check visible slot offsets near the front of the cylinder
  const maxCheckOffset = Math.ceil((horizon + config.panelArc * 0.5) / slotStep);
  let bestHit: (CylinderHitResult & { distZ: number }) | null = null;

  for (let offset = -maxCheckOffset; offset <= maxCheckOffset; offset++) {
    const virtualSlot = centerVirtual + offset;
    const theta = virtualSlot * slotStep - rotation;

    // Clamp u to the visible front arc [-horizon, +horizon] where x(u) is strictly monotonic
    const uMin = Math.max(0, 0.5 + (-horizon - theta) / config.panelArc);
    const uMax = Math.min(1, 0.5 + (horizon - theta) / config.panelArc);
    if (uMin >= uMax) continue;

    const leftEdge = projectCylinderPoint(uMin, 0.5, theta, config, tiltOffset);
    const rightEdge = projectCylinderPoint(uMax, 0.5, theta, config, tiltOffset);
    if (normX < leftEdge.x || normX > rightEdge.x) continue;

    let lo = uMin;
    let hi = uMax;
    for (let iter = 0; iter < 10; iter++) {
      const mid = (lo + hi) * 0.5;
      const p = projectCylinderPoint(mid, 0.5, theta, config, tiltOffset);
      if (p.x < normX) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const u = (lo + hi) * 0.5;
    const topP = projectCylinderPoint(u, 0, theta, config, tiltOffset);
    const botP = projectCylinderPoint(u, 1, theta, config, tiltOffset);

    if (Math.abs(topP.angle) > horizon) continue;
    if (normY < topP.y || normY > botP.y) continue;

    const spanY = Math.max(1e-5, botP.y - topP.y);
    const v = (normY - topP.y) / spanY;
    const distZ = Math.abs(topP.z);

    if (!bestHit || distZ < bestHit.distZ) {
      bestHit = {
        slotOffset: offset,
        slotIndex: modIndex(virtualSlot, config.slotCount),
        u,
        v,
        distZ,
      };
    }
  }

  if (!bestHit) return null;
  return {
    slotOffset: bestHit.slotOffset,
    slotIndex: bestHit.slotIndex,
    u: bestHit.u,
    v: bestHit.v,
  };
}
