import { describe, expect, it } from 'vitest';
import {
  computeFrameDevelopOpacity,
  computePrinterActiveStep,
  computePrinterExtrudePct,
  computePrinterRunwayProgress,
  computePrinterStageProgress,
  computeStepFadeState,
} from '../printerScroll';

describe('printerScroll', () => {
  it('maps sticky runway coordinates smoothly into [0, 1]', () => {
    expect(computePrinterRunwayProgress(200, 2600, 900)).toBe(0);
    expect(computePrinterRunwayProgress(0, 2600, 900)).toBe(0);
    expect(computePrinterRunwayProgress(-850, 2600, 900)).toBeCloseTo(0.5, 4);
    expect(computePrinterRunwayProgress(-1700, 2600, 900)).toBe(1);
    expect(computePrinterRunwayProgress(-2400, 2600, 900)).toBe(1);
  });

  it('completes print stage early and holds at 1.0 during the end dwell buffer', () => {
    expect(computePrinterStageProgress(0)).toBe(0);
    expect(computePrinterStageProgress(0.39)).toBeCloseTo(0.5, 4);
    expect(computePrinterStageProgress(0.78)).toBe(1);
    expect(computePrinterStageProgress(0.9)).toBe(1);
    expect(computePrinterStageProgress(1)).toBe(1);
  });

  it('extrudes the strip from peeking (-74%) to fully dispensed (0%)', () => {
    expect(computePrinterExtrudePct(0)).toBe(-74);
    expect(computePrinterExtrudePct(0.5)).toBeCloseTo(-37, 1);
    expect(computePrinterExtrudePct(1)).toBe(0);
  });

  it('keeps Step 01 crisp at start, Step 02 crisp mid-scroll, and Step 03 crisp at completion', () => {
    expect(computePrinterActiveStep(0.1)).toBe(0);
    expect(computePrinterActiveStep(0.5)).toBe(1);
    expect(computePrinterActiveStep(0.85)).toBe(2);

    expect(computeStepFadeState(0, 0).opacity).toBe(1);
    expect(computeStepFadeState(0, 1).opacity).toBe(0);
    expect(computeStepFadeState(0, 2).opacity).toBe(0);

    expect(computeStepFadeState(0.5, 0).opacity).toBe(0);
    expect(computeStepFadeState(0.5, 1).opacity).toBe(1);
    expect(computeStepFadeState(0.5, 2).opacity).toBe(0);

    expect(computeStepFadeState(1, 0).opacity).toBe(0);
    expect(computeStepFadeState(1, 1).opacity).toBe(0);
    expect(computeStepFadeState(1, 2).opacity).toBe(1);
  });

  it('develops bottom frames (04A) earlier than top frames (01A) as the strip feeds downward', () => {
    const bottomFrameMid = computeFrameDevelopOpacity(0.35, 3);
    const topFrameMid = computeFrameDevelopOpacity(0.35, 0);
    expect(bottomFrameMid).toBeGreaterThan(topFrameMid);
    expect(computeFrameDevelopOpacity(1, 0)).toBe(1);
  });
});
