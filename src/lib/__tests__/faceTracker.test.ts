import { describe, expect, it } from 'vitest';
import { FACE_FILTERS, FACE_FILTER_ORDER } from '../faceFilters';
import {
  extractTrackedFacePose,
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

  it('registers all 10 live AR face filters plus Off', () => {
    expect(FACE_FILTER_ORDER.length).toBe(11);
    expect(FACE_FILTER_ORDER[0]).toBe('none');
    for (const id of FACE_FILTER_ORDER) {
      expect(FACE_FILTERS[id]).toBeDefined();
      expect(FACE_FILTERS[id].iconSvg.length).toBeGreaterThan(10);
    }
  });
});
