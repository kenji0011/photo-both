import { describe, expect, it, vi } from 'vitest';
import {
  FINISH_ORDER,
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
} from '../finishes';
import { LAYOUTS, LAYOUT_ORDER, getEffectiveLayout } from '../layouts';
import {
  buildChamferedSvgPath,
  buildNotchedCornerSvgPath,
  buildRoundedRectSvgPath,
  buildSteppedDecoSvgPath,
  drawCinemaTicketOutlineOnCanvas,
  drawThemeOutlineOnCanvas,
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

  it('registers balanced grids of 9 Studio Classics and 10 Collector/Seasonal Editions', () => {
    expect(STUDIO_FINISH_ORDER).toHaveLength(9);
    expect(SEASONAL_FINISH_ORDER).toHaveLength(10);
    expect(FINISH_ORDER).toHaveLength(19);
    expect(Object.keys(PAPER_FINISHES)).toHaveLength(19);

    for (const id of STUDIO_FINISH_ORDER) {
      expect(PAPER_FINISHES[id].category).toBe('studio');
      expect(PAPER_FINISHES[id].seasonalMotif).toBeUndefined();
    }

    for (const id of SEASONAL_FINISH_ORDER) {
      expect(PAPER_FINISHES[id].category).toBe('seasonal');
      expect(PAPER_FINISHES[id].seasonalMotif).toBeTruthy();
      expect(PAPER_FINISHES[id].editionStamp).toBeTruthy();
    }
  });

  it('renders every seasonal/collector outline onto Canvas2D without errors across layouts', () => {
    const mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      quadraticCurveTo: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      setLineDash: vi.fn(),
      fillText: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
    } as unknown as CanvasRenderingContext2D;

    for (const finishId of SEASONAL_FINISH_ORDER) {
      const motif = PAPER_FINISHES[finishId].seasonalMotif!;
      for (const layoutId of LAYOUT_ORDER) {
        const base = LAYOUTS[layoutId];
        const baseMargin = Math.min(base.slots[0].x, base.slots[0].y);
        expect(() => {
          if (motif === 'cinema') {
            drawCinemaTicketOutlineOnCanvas(
              mockCtx,
              base.canvasWidth,
              base.canvasHeight,
              baseMargin,
            );
          } else {
            drawThemeOutlineOnCanvas(
              mockCtx,
              motif,
              base.canvasWidth,
              base.canvasHeight,
              baseMargin,
            );
          }
        }).not.toThrow();
      }
    }
  });
});
