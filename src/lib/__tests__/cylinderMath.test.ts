import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CYLINDER_CONFIG,
  computeCylinderHorizon,
  computeViewportScale,
  getSlotStep,
  hitTestCylinderPanel,
  modIndex,
  nearestVirtualSlot,
  projectCylinderPoint,
  shortestEraStep,
  wrapAngle,
} from '../cylinderMath';
import { CYLINDER_SHADER_SOURCES } from '../cylinderRenderer';

describe('cylinderMath', () => {
  it('curves side panels backward in z and sweeps both top and bottom edges upward relative to center', () => {
    const centerTop = projectCylinderPoint(0.5, 0, 0, DEFAULT_CYLINDER_CONFIG);
    const centerBot = projectCylinderPoint(0.5, 1, 0, DEFAULT_CYLINDER_CONFIG);
    const sideAngle = 0.85; // ~49 degrees
    const sideTop = projectCylinderPoint(0.5, 0, sideAngle, DEFAULT_CYLINDER_CONFIG);
    const sideBot = projectCylinderPoint(0.5, 1, sideAngle, DEFAULT_CYLINDER_CONFIG);

    // Side panels recede behind the front center wall
    expect(sideTop.z).toBeLessThan(centerTop.z);
    // Perspective foreshortening shrinks vertical height gracefully toward the curved rim
    expect(sideBot.y - sideTop.y).toBeLessThan(centerBot.y - centerTop.y);
    // Positive tilt makes the bottom edge bow downward in center and sweep upward at sides (+Y down)
    expect(sideBot.y).toBeLessThan(centerBot.y);
    expect(sideTop.y).toBeLessThan(centerTop.y);
  });

  it('keeps projected x strictly increasing across the entire visible horizon', () => {
    const horizon = computeCylinderHorizon(DEFAULT_CYLINDER_CONFIG);
    expect(horizon).toBeGreaterThan(1.0);
    expect(horizon).toBeLessThan(Math.PI / 2);

    let prevX = -Infinity;
    for (let i = -20; i <= 20; i++) {
      const theta = (i / 20) * horizon;
      const p = projectCylinderPoint(0.5, 0.5, theta, DEFAULT_CYLINDER_CONFIG);
      expect(p.x).toBeGreaterThan(prevX);
      prevX = p.x;
    }
  });

  it('accurately hit-tests center, left, and right curved panels and ignores empty space', () => {
    const width = 1280;
    const height = 400;
    const slotStep = getSlotStep(DEFAULT_CYLINDER_CONFIG.slotCount);
    const rotation = 3 * slotStep;
    const vp = computeViewportScale(width, height, DEFAULT_CYLINDER_CONFIG);

    // Project exact screen centers of slots 0 (center), -1 (left), and +1 (right)
    for (const offset of [-1, 0, 1]) {
      const p = projectCylinderPoint(0.5, 0.5, offset * slotStep, DEFAULT_CYLINDER_CONFIG);
      const px = vp.centerX + p.x * vp.pxPerUnit;
      const py = vp.centerY + p.y * vp.pxPerUnit;

      const hit = hitTestCylinderPanel(
        px,
        py,
        width,
        height,
        rotation,
        DEFAULT_CYLINDER_CONFIG,
      );
      expect(hit).not.toBeNull();
      expect(hit?.slotOffset).toBe(offset);
      expect(hit?.u).toBeGreaterThan(0.45);
      expect(hit?.u).toBeLessThan(0.55);
      expect(hit?.v).toBeGreaterThan(0.45);
      expect(hit?.v).toBeLessThan(0.55);
    }

    // Far top corner outside any panel returns null
    const miss = hitTestCylinderPanel(
      10,
      4,
      width,
      height,
      rotation,
      DEFAULT_CYLINDER_CONFIG,
    );
    expect(miss).toBeNull();
  });

  it('computes shortest wrap-around era steps and angle wrapping cleanly', () => {
    expect(shortestEraStep(3, 0, 4)).toBe(1);
    expect(shortestEraStep(0, 3, 4)).toBe(-1);
    expect(shortestEraStep(1, 2, 4)).toBe(1);
    expect(shortestEraStep(2, 2, 4)).toBe(0);

    expect(modIndex(-1, 4)).toBe(3);
    expect(nearestVirtualSlot(3 * getSlotStep(12) + 0.02, 12)).toBe(3);
    expect(Math.abs(wrapAngle(Math.PI * 3) - Math.PI)).toBeLessThan(1e-6);
  });

  it('declares explicit GLSL precision and avoids cross-stage uniform name collisions', () => {
    const extractUniformNames = (src: string) =>
      [...src.matchAll(/uniform\s+(?:highp|mediump|lowp\s+)?\w+\s+(\w+)\s*;/g)].map(
        (m) => m[1],
      );

    expect(CYLINDER_SHADER_SOURCES.vertex).toMatch(/precision\s+\w+\s+float;/);
    expect(CYLINDER_SHADER_SOURCES.fragment).toMatch(/precision\s+\w+\s+float;/);

    const vertUniforms = new Set(extractUniformNames(CYLINDER_SHADER_SOURCES.vertex));
    const fragUniforms = extractUniformNames(CYLINDER_SHADER_SOURCES.fragment);
    const overlapping = fragUniforms.filter((name) => vertUniforms.has(name));

    expect(overlapping).toEqual([]);
  });
});
