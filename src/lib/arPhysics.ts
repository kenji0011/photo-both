import type { FaceFilterId } from '../types/booth';

/**
 * Curated first batch of flagship True 3D WebGL AR filters powered by
 * Three.js PBR studio shading, invisible 3D head occlusion, 478-vertex skin-conforming
 * beauty meshes, spring-pendulum physics, and live expression triggers.
 */
export const THREE_D_AR_FILTERS: ReadonlySet<FaceFilterId> = new Set<FaceFilterId>([
  'retro-shades',
  'bunny',
  'coquette-bow',
  'angel',
]);

export function is3DArFilter(id: FaceFilterId): boolean {
  return THREE_D_AR_FILTERS.has(id);
}

export interface Spring1DState {
  value: number;
  velocity: number;
}

export function createSpring1D(initial = 0): Spring1DState {
  return { value: initial, velocity: 0 };
}

/**
 * Critically/under-damped harmonic spring integrator clamped safely for variable
 * frame intervals (tab backgrounding or low-FPS mobile frames never explode).
 */
export function stepSpring1D(
  spring: Spring1DState,
  target: number,
  dtSec: number,
  stiffness = 140,
  damping = 14,
): number {
  const dt = Math.min(0.05, Math.max(0.001, dtSec));
  const accel = (target - spring.value) * stiffness - spring.velocity * damping;
  spring.velocity += accel * dt;
  spring.value += spring.velocity * dt;
  return spring.value;
}

export interface FaceDynamicRigState {
  prevOriginX: number;
  prevOriginY: number;
  prevRoll: number;
  prevYaw: number;
  initialized: boolean;
  /** Sway spring for bunny ears / coquette ribbon tails (rad) */
  swayZ: Spring1DState;
  /** Nod/bounce spring for ears & halo vertical lag */
  bounceY: Spring1DState;
  /** Expression reaction spring (e.g. shades peek-dip / halo lift) */
  exprSpring: Spring1DState;
  /** Cooldown timestamps (ms) for expression particle bursts */
  lastMouthBurstMs: number;
  lastWinkLeftMs: number;
  lastWinkRightMs: number;
  lastSmileBurstMs: number;
}

export function createFaceDynamicRigState(): FaceDynamicRigState {
  return {
    prevOriginX: 0,
    prevOriginY: 0,
    prevRoll: 0,
    prevYaw: 0,
    initialized: false,
    swayZ: createSpring1D(0),
    bounceY: createSpring1D(0),
    exprSpring: createSpring1D(0),
    lastMouthBurstMs: -9999,
    lastWinkLeftMs: -9999,
    lastWinkRightMs: -9999,
    lastSmileBurstMs: -9999,
  };
}

/**
 * Updates secondary spring-pendulum physics from head motion deltas so 3D ears,
 * satin ribbon tails, and halo bounce organically without jitter.
 */
export function updateFaceDynamicRig(
  rig: FaceDynamicRigState,
  originX: number,
  originY: number,
  scale: number,
  roll: number,
  yaw: number,
  exprTarget: number,
  dtSec: number,
): void {
  const safeScale = Math.max(24, scale);
  const dt = Math.min(0.05, Math.max(0.004, dtSec));

  if (!rig.initialized) {
    rig.prevOriginX = originX;
    rig.prevOriginY = originY;
    rig.prevRoll = roll;
    rig.prevYaw = yaw;
    rig.initialized = true;
  }

  const dx = (originX - rig.prevOriginX) / safeScale;
  const dy = (originY - rig.prevOriginY) / safeScale;
  const dRoll = roll - rig.prevRoll;
  const dYaw = yaw - rig.prevYaw;

  rig.prevOriginX = originX;
  rig.prevOriginY = originY;
  rig.prevRoll = roll;
  rig.prevYaw = yaw;

  // Inject gentle inertial impulses into sway & vertical bounce springs
  rig.swayZ.velocity += Math.max(-1.8, Math.min(1.8, (-dx * 16 - dRoll * 5.2 - dYaw * 2.2)));
  rig.bounceY.velocity += Math.max(-1.6, Math.min(1.6, -dy * 15));

  stepSpring1D(rig.swayZ, 0, dt, 115, 9.5);
  stepSpring1D(rig.bounceY, 0, dt, 130, 11.5);
  stepSpring1D(rig.exprSpring, exprTarget, dt, 165, 16);

  // Clamp extremes so rapid camera cuts never invert ears/ribbons
  rig.swayZ.value = Math.max(-0.48, Math.min(0.48, rig.swayZ.value));
  rig.bounceY.value = Math.max(-0.28, Math.min(0.28, rig.bounceY.value));
}

/**
 * Compact curated MediaPipe 478-landmark vertex list + canonical UV coordinates
 * covering both cheeks, nose bridge, and nose tip for real-time 3D skin-conforming
 * beauty overlays (blush, organic freckles, champagne highlighter shimmer).
 *
 * Every vertex tracks its exact live MediaPipe 3D landmark so makeup wraps & warps
 * cleanly around cheekbones and nose as the subject smiles, talks, or turns in 3D.
 */
export interface BeautyMeshVertexSpec {
  landmark: number;
  u: number;
  v: number;
}

export const BEAUTY_MESH_VERTICES: readonly BeautyMeshVertexSpec[] = [
  // Left cheek ring + center (anatomical left: ~x=0.22..0.44 in UV)
  { landmark: 50, u: 0.25, v: 0.54 }, // 0: left cheek center
  { landmark: 118, u: 0.29, v: 0.39 }, // 1: left under-eye mid
  { landmark: 117, u: 0.21, v: 0.42 }, // 2: left under-eye outer
  { landmark: 123, u: 0.14, v: 0.54 }, // 3: left outer cheek
  { landmark: 205, u: 0.22, v: 0.67 }, // 4: left lower cheek
  { landmark: 206, u: 0.33, v: 0.68 }, // 5: left nasolabial lower
  { landmark: 36, u: 0.36, v: 0.57 }, // 6: left inner cheek
  { landmark: 101, u: 0.35, v: 0.46 }, // 7: left upper-inner cheek

  // Nose bridge & tip (central spine: u=0.45..0.55)
  { landmark: 168, u: 0.5, v: 0.25 }, // 8: nose bridge top
  { landmark: 6, u: 0.5, v: 0.36 }, // 9: nose bridge mid
  { landmark: 197, u: 0.5, v: 0.44 }, // 10: nose bridge lower
  { landmark: 195, u: 0.5, v: 0.51 }, // 11: nose dorsum
  { landmark: 4, u: 0.5, v: 0.6 }, // 12: nose tip
  { landmark: 114, u: 0.43, v: 0.41 }, // 13: left nose side upper
  { landmark: 198, u: 0.43, v: 0.52 }, // 14: left nose side lower
  { landmark: 343, u: 0.57, v: 0.41 }, // 15: right nose side upper
  { landmark: 420, u: 0.57, v: 0.52 }, // 16: right nose side lower

  // Right cheek ring + center (anatomical right: ~u=0.56..0.86)
  { landmark: 280, u: 0.75, v: 0.54 }, // 17: right cheek center
  { landmark: 347, u: 0.71, v: 0.39 }, // 18: right under-eye mid
  { landmark: 346, u: 0.79, v: 0.42 }, // 19: right under-eye outer
  { landmark: 352, u: 0.86, v: 0.54 }, // 20: right outer cheek
  { landmark: 425, u: 0.78, v: 0.67 }, // 21: right lower cheek
  { landmark: 426, u: 0.67, v: 0.68 }, // 22: right nasolabial lower
  { landmark: 266, u: 0.64, v: 0.57 }, // 23: right inner cheek
  { landmark: 330, u: 0.65, v: 0.46 }, // 24: right upper-inner cheek
];

/** Clean non-overlapping triangle indices over BEAUTY_MESH_VERTICES */
export const BEAUTY_MESH_INDICES: readonly number[] = [
  // Left cheek fan around center vertex 0
  0, 1, 2,
  0, 2, 3,
  0, 3, 4,
  0, 4, 5,
  0, 5, 6,
  0, 6, 7,
  0, 7, 1,
  // Left cheek-to-nose bridge transition
  7, 13, 1,
  7, 14, 13,
  7, 6, 14,
  13, 9, 8,
  13, 10, 9,
  13, 14, 10,
  14, 11, 10,
  14, 12, 11,
  // Right cheek-to-nose bridge transition
  15, 8, 9,
  15, 9, 10,
  15, 10, 16,
  16, 10, 11,
  16, 11, 12,
  24, 18, 15,
  24, 15, 16,
  24, 16, 23,
  // Right cheek fan around center vertex 17
  17, 19, 18,
  17, 20, 19,
  17, 21, 20,
  17, 22, 21,
  17, 23, 22,
  17, 24, 23,
  17, 18, 24,
];
