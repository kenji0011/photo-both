import { describe, expect, it } from 'vitest';
import {
  computeClosestStepIndex,
  computeNavbarState,
  computeNormalizedParallax,
  type SectionBand,
  type VerticalBand,
} from '../landingScroll';

const SAMPLE_SECTIONS: SectionBand[] = [
  { id: 'ritual', top: 820, bottom: 2020 },
  { id: 'light-table', top: 2020, bottom: 3020 },
  { id: 'story', top: 3020, bottom: 3920 },
  { id: 'duo-booth', top: 3920, bottom: 4720 },
];

describe('landingScroll', () => {
  it('stays borderless and light at the very top of the page', () => {
    const state = computeNavbarState({
      scrollY: 0,
      navHeight: 60,
      viewportHeight: 900,
      documentHeight: 5400,
      darkBands: [
        { top: 2020, bottom: 3020 },
        { top: 4720, bottom: 5400 },
      ],
      sectionBands: SAMPLE_SECTIONS,
    });

    expect(state.scrolled).toBe(false);
    expect(state.isDarkSurface).toBe(false);
    expect(state.activeSectionId).toBeNull();
    expect(state.pageProgress).toBe(0);
  });

  it('activates scrolled light surface and scrollspy when entering the ritual section', () => {
    const offset = 700;
    const state = computeNavbarState({
      scrollY: offset,
      navHeight: 60,
      viewportHeight: 900,
      documentHeight: 5400,
      darkBands: [{ top: 2020 - offset, bottom: 3020 - offset }],
      sectionBands: SAMPLE_SECTIONS.map((s) => ({
        ...s,
        top: s.top - offset,
        bottom: s.bottom - offset,
      })),
    });

    expect(state.scrolled).toBe(true);
    expect(state.isDarkSurface).toBe(false);
    expect(state.activeSectionId).toBe('ritual');
    expect(state.pageProgress).toBeCloseTo(700 / 4500, 4);
  });

  it('flips to darkroom polarity while crossing a dark band and reverts cleanly afterward', () => {
    const insideDarkBands: VerticalBand[] = [{ top: -120, bottom: 680 }];
    const darkState = computeNavbarState({
      scrollY: 2140,
      navHeight: 60,
      viewportHeight: 900,
      documentHeight: 5400,
      darkBands: insideDarkBands,
      sectionBands: SAMPLE_SECTIONS.map((s) => ({
        ...s,
        top: s.top - 2140,
        bottom: s.bottom - 2140,
      })),
    });

    expect(darkState.scrolled).toBe(true);
    expect(darkState.isDarkSurface).toBe(true);
    expect(darkState.activeSectionId).toBe('light-table');

    const backOnStone = computeNavbarState({
      scrollY: 3100,
      navHeight: 60,
      viewportHeight: 900,
      documentHeight: 5400,
      darkBands: [
        { top: -1080, bottom: -80 },
        { top: 1620, bottom: 2300 },
      ],
      sectionBands: SAMPLE_SECTIONS.map((s) => ({
        ...s,
        top: s.top - 3100,
        bottom: s.bottom - 3100,
      })),
    });

    expect(backOnStone.isDarkSurface).toBe(false);
    expect(backOnStone.activeSectionId).toBe('story');
  });

  it('handles non-scrollable documents safely without NaN', () => {
    const state = computeNavbarState({
      scrollY: 0,
      navHeight: 60,
      viewportHeight: 900,
      documentHeight: 800,
      darkBands: [],
      sectionBands: [],
    });
    expect(state.pageProgress).toBe(0);
  });

  it('clamps normalized parallax smoothly within [-1, 1]', () => {
    expect(computeNormalizedParallax(200, 500, 900)).toBeCloseTo(0, 5);
    expect(computeNormalizedParallax(-1500, 500, 900)).toBe(1);
    expect(computeNormalizedParallax(2500, 500, 900)).toBe(-1);
  });

  it('picks the chapter center closest to the sticky stage center', () => {
    const centers = [215, 645, 1075];
    expect(computeClosestStepIndex(220, centers)).toBe(0);
    expect(computeClosestStepIndex(610, centers)).toBe(1);
    expect(computeClosestStepIndex(990, centers)).toBe(2);
    expect(computeClosestStepIndex(400, [])).toBe(0);
  });
});
