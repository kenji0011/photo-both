import { describe, expect, it } from 'vitest';
import {
  BEAUTY_MESH_INDICES,
  BEAUTY_MESH_VERTICES,
  THREE_D_AR_FILTERS,
  createFaceDynamicRigState,
  createSpring1D,
  is3DArFilter,
  stepSpring1D,
  updateFaceDynamicRig,
} from '../arPhysics';
import { FACE_FILTERS, FACE_FILTER_ORDER } from '../faceFilters';
import {
  extractFaceExpressions,
  extractTrackedFacePose,
  extractTrackedFacePose3D,
  projectNormalizedLandmark,
  smoothLandmarkSets,
  type NormalizedPoint,
} from '../faceTracker';

function buildSyntheticFaceMesh(): NormalizedPoint[] {
  const pts: NormalizedPoint[] = Array.from({ length: 478 }, () => ({
    x: 0.5,
    y: 0.5,
  }));
  pts[10] = { x: 0.5, y: 0.22 }; // forehead
  pts[152] = { x: 0.5, y: 0.78 }; // chin
  pts[33] = { x: 0.36, y: 0.44 }; // eye A outer
  pts[133] = { x: 0.44, y: 0.44 }; // eye A inner
  pts[362] = { x: 0.56, y: 0.44 }; // eye B inner
  pts[263] = { x: 0.64, y: 0.44 }; // eye B outer
  pts[168] = { x: 0.5, y: 0.44 }; // nose bridge
  pts[1] = { x: 0.5, y: 0.54 }; // nose tip
  pts[234] = { x: 0.3, y: 0.48 }; // temple A
  pts[454] = { x: 0.7, y: 0.48 }; // temple B
  pts[50] = { x: 0.38, y: 0.56 }; // cheek A
  pts[280] = { x: 0.62, y: 0.56 }; // cheek B
  pts[13] = { x: 0.5, y: 0.64 }; // upper lip
  pts[14] = { x: 0.5, y: 0.7 }; // lower lip (open mouth!)
  pts[61] = { x: 0.43, y: 0.66 }; // mouth corner A
  pts[291] = { x: 0.57, y: 0.66 }; // mouth corner B
  return pts;
}

describe('face tracker & Messenger AR filters', () => {
  it('projects normalized landmarks identically for cover crop and mirror flip', () => {
    // 16:9 video (1600x900) cropped into 1:1 square (400x400) -> central 900x900 window
    const center = projectNormalizedLandmark(
      { x: 0.5, y: 0.5 },
      1600,
      900,
      400,
      400,
      false,
    );
    expect(center.x).toBeCloseTo(200, 3);
    expect(center.y).toBeCloseTo(200, 3);

    const rawPt = projectNormalizedLandmark(
      { x: 0.6, y: 0.25 },
      1600,
      900,
      400,
      400,
      false,
    );
    const mirroredPt = projectNormalizedLandmark(
      { x: 0.6, y: 0.25 },
      1600,
      900,
      400,
      400,
      true,
    );
    expect(rawPt.x + mirroredPt.x).toBeCloseTo(400, 3);
    expect(rawPt.y).toBeCloseTo(mirroredPt.y, 3);
  });

  it('keeps head roll right-side-up in both mirrored and un-mirrored modes', () => {
    const mesh = buildSyntheticFaceMesh();
    const unmirrored = extractTrackedFacePose(mesh, 800, 600, 800, 600, false);
    const mirrored = extractTrackedFacePose(mesh, 800, 600, 800, 600, true);

    expect(unmirrored).not.toBeNull();
    expect(mirrored).not.toBeNull();
    expect(Math.abs(unmirrored!.roll)).toBeLessThan(0.01);
    expect(Math.abs(mirrored!.roll)).toBeLessThan(0.01);
    expect(unmirrored!.leftEye.x).toBeLessThan(unmirrored!.rightEye.x);
    expect(mirrored!.leftEye.x).toBeLessThan(mirrored!.rightEye.x);
    expect(unmirrored!.mouthOpenRatio).toBeGreaterThan(0.08);
  });

  it('clears smoothed faces immediately when no face is detected', () => {
    const face = buildSyntheticFaceMesh();
    const moved = face.map((pt) => ({ x: pt.x + 0.04, y: pt.y }));
    const blended = smoothLandmarkSets([face], [moved], 0.5);
    expect(blended.length).toBe(1);
    expect(blended[0][1].x).toBeCloseTo(0.52, 4);

    expect(smoothLandmarkSets(blended, [], 0.5)).toEqual([]);
  });

  it('registers all 10 live AR face filters plus Off, leading with 4 curated 3D AR filters', () => {
    expect(FACE_FILTER_ORDER.length).toBe(11);
    expect(FACE_FILTER_ORDER[0]).toBe('none');
    expect(THREE_D_AR_FILTERS.size).toBe(4);
    expect(FACE_FILTER_ORDER.slice(1, 5)).toEqual([
      'retro-shades',
      'bunny',
      'coquette-bow',
      'angel',
    ]);
    for (const id of FACE_FILTER_ORDER) {
      expect(FACE_FILTERS[id]).toBeDefined();
      expect(FACE_FILTERS[id].iconSvg.length).toBeGreaterThan(10);
      expect(Boolean(FACE_FILTERS[id].is3D)).toBe(is3DArFilter(id));
    }
  });

  it('extracts a right-handed orthonormal 3D head pose basis in both normal and mirrored modes', () => {
    const mesh = buildSyntheticFaceMesh();
    mesh[1].z = -0.09; // nose tip protrudes toward camera
    mesh[234].z = 0.04; // temples recessed behind nose
    mesh[454].z = 0.04;

    for (const mirror of [false, true]) {
      const pose3D = extractTrackedFacePose3D(mesh, 800, 600, 800, 600, mirror);
      expect(pose3D).not.toBeNull();
      const { right, up, forward, scale } = pose3D!;

      // Right points +X, up points +Y, forward points +Z (toward camera)
      expect(right.x).toBeGreaterThan(0.95);
      expect(up.y).toBeGreaterThan(0.95);
      expect(forward.z).toBeGreaterThan(0.95);

      // Verify right-handed determinant = +1 (zero inside-out flipped meshes!)
      const det =
        right.x * (up.y * forward.z - up.z * forward.y) -
        right.y * (up.x * forward.z - up.z * forward.x) +
        right.z * (up.x * forward.y - up.y * forward.x);
      expect(det).toBeCloseTo(1, 3);
      expect(scale).toBeGreaterThan(250);
    }
  });

  it('gates solo winks cleanly without false-triggering on dual-eye blinks', () => {
    const dualBlink = extractFaceExpressions(
      [
        { categoryName: 'eyeBlinkLeft', score: 0.85 },
        { categoryName: 'eyeBlinkRight', score: 0.82 },
        { categoryName: 'jawOpen', score: 0.45 },
      ],
      true,
    );
    expect(dualBlink.winkLeft).toBe(0);
    expect(dualBlink.winkRight).toBe(0);
    expect(dualBlink.jawOpen).toBeCloseTo(0.45, 3);

    const soloWink = extractFaceExpressions(
      [
        { categoryName: 'eyeBlinkLeft', score: 0.8 },
        { categoryName: 'eyeBlinkRight', score: 0.05 },
        { categoryName: 'mouthSmileLeft', score: 0.7 },
        { categoryName: 'mouthSmileRight', score: 0.7 },
      ],
      true,
    );
    expect(soloWink.winkLeft).toBeGreaterThan(0.8);
    expect(soloWink.winkRight).toBe(0);
    expect(soloWink.smile).toBeCloseTo(0.7, 3);
  });

  it('validates 3D beauty mesh topology and bounded spring-damper physics', () => {
    for (const v of BEAUTY_MESH_VERTICES) {
      expect(v.landmark).toBeGreaterThanOrEqual(0);
      expect(v.landmark).toBeLessThan(478);
      expect(v.u).toBeGreaterThanOrEqual(0);
      expect(v.u).toBeLessThanOrEqual(1);
      expect(v.v).toBeGreaterThanOrEqual(0);
      expect(v.v).toBeLessThanOrEqual(1);
    }
    expect(BEAUTY_MESH_INDICES.length % 3).toBe(0);
    for (const idx of BEAUTY_MESH_INDICES) {
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(BEAUTY_MESH_VERTICES.length);
    }

    const s = createSpring1D(0);
    for (let i = 0; i < 40; i++) {
      stepSpring1D(s, 1, 1 / 60, 160, 18);
    }
    expect(s.value).toBeGreaterThan(0.9);
    expect(s.value).toBeLessThan(1.1);

    const rig = createFaceDynamicRigState();
    updateFaceDynamicRig(rig, 300, -200, 220, 0, 0, 0.8, 1 / 60);
    updateFaceDynamicRig(rig, 340, -210, 220, 0.15, 0.1, 0.8, 1 / 60);
    expect(Math.abs(rig.swayZ.value)).toBeLessThanOrEqual(0.48);
    expect(Math.abs(rig.bounceY.value)).toBeLessThanOrEqual(0.28);
  });
});
