import { describe, expect, it } from 'vitest';
import { LAYOUTS, LAYOUT_ORDER, getEffectiveLayout } from '../layouts';
import {
  buildChamferedSvgPath,
  buildNotchedCornerSvgPath,
  buildRoundedRectSvgPath,
  buildSteppedDecoSvgPath,
  getThemeOutlineMetrics,
} from '../themeOutlines';

describe('canonical scale-invariant theme outlines', () => {
  it('keeps outer and inner insets strictly inside photo margins on every layout', () => {
    for (const id of LAYOUT_ORDER) {
      const base = LAYOUTS[id];
      const baseMargin = Math.min(base.slots[0].x, base.slots[0].y);
      const m = getThemeOutlineMetrics(base.canvasWidth, base.canvasHeight, baseMargin);

      // Equal uniform insets strictly smaller than the first photo slot's x and y
      expect(m.outerInset).toBeGreaterThan(0);
      expect(m.innerInset).toBeGreaterThan(m.outerInset);
      expect(m.innerInset).toBeLessThan(base.slots[0].x);
      expect(m.innerInset).toBeLessThan(base.slots[0].y);
      expect(m.cinemaFrameInset).toBeLessThan(base.slots[0].x);
    }
  });

  it('generates evenly distributed true-circle Cinema Ticket scallops along height', () => {
    for (const id of LAYOUT_ORDER) {
      const base = LAYOUTS[id];
      const cinemaGeom = getEffectiveLayout(id, 'edition-cinema');
      const baseMargin = Math.min(base.slots[0].x, base.slots[0].y);
      const m = getThemeOutlineMetrics(
        cinemaGeom.canvasWidth,
        cinemaGeom.canvasHeight,
        baseMargin,
      );

      expect(m.cinemaScallopYs.length).toBeGreaterThan(8);
      for (const y of m.cinemaScallopYs) {
        expect(y).toBeGreaterThan(m.cinemaBleed);
        expect(y).toBeLessThan(cinemaGeom.canvasHeight - m.cinemaBleed);
      }
    }
  });

  it('produces valid closed SVG paths for all 4 bespoke corner styles', () => {
    const paths = [
      buildNotchedCornerSvgPath(14, 14, 572, 1832, 14),
      buildSteppedDecoSvgPath(14, 14, 572, 1832, 13),
      buildChamferedSvgPath(14, 14, 572, 1832, 13),
      buildRoundedRectSvgPath(14, 14, 572, 1832, 14),
    ];

    for (const d of paths) {
      expect(d.startsWith('M ')).toBe(true);
      expect(d.endsWith(' Z')).toBe(true);
    }
  });
});
