export interface StepFadeState {
  opacity: number;
  translateYPx: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Normalizes a sticky scroll runway section into progress [0, 1]:
 * - `0` when the section top reaches the top of the viewport
 * - `1` when the section bottom reaches the bottom of the viewport
 */
export function computePrinterRunwayProgress(
  sectionTop: number,
  sectionHeight: number,
  viewportHeight: number,
): number {
  const scrollableDistance = Math.max(1, sectionHeight - viewportHeight);
  const progress = clamp(-sectionTop / scrollableDistance, 0, 1);
  return progress === 0 ? 0 : progress;
}

/**
 * Maps raw sticky runway progress [0, 1] onto active print progress [0, 1]
 * while reserving the final `holdFraction` (default 22%) as a pinned completion
 * buffer so the print and progress rail hit 100% cleanly with room to spare
 * before scrolling out into the next section.
 */
export function computePrinterStageProgress(
  runwayProgress: number,
  holdFraction = 0.22,
): number {
  const activeSpan = Math.max(0.1, 1 - clamp(holdFraction, 0, 0.5));
  const stage = clamp(runwayProgress / activeSpan, 0, 1);
  return stage === 0 ? 0 : stage;
}

/**
 * Maps scroll progress [0, 1] to vertical translateY percentage for the emerging
 * 4-cut photocard strip: starts at -74% (bottom imprint + frame 04 peeking out
 * of the darkroom slot immediately on entry) and glides to 0% (fully dispensed).
 */
export function computePrinterExtrudePct(progress: number): number {
  const p = clamp(progress, 0, 1);
  // Subtle ease-out finish near the final clear of the dispenser rollers
  const shaped = p < 0.9 ? p : 0.9 + smoothstep(0.9, 1, p) * 0.1;
  const pct = -74 + shaped * 74;
  return pct === 0 ? 0 : pct;
}

/**
 * Returns the active integer step index (`0 | 1 | 2`) for scroll progress [0, 1].
 */
export function computePrinterActiveStep(progress: number): 0 | 1 | 2 {
  const p = clamp(progress, 0, 1);
  if (p < 0.34) return 0;
  if (p < 0.68) return 1;
  return 2;
}

/**
 * Computes smooth fade-in / fade-out opacity and vertical settle offset for each
 * of the three editorial ritual descriptions synchronized to scroll progress:
 * - Step 0: crisp at p = 0, fades gently out across [0.27, 0.36]
 * - Step 1: fades smoothly in across [0.32, 0.42], fades out across [0.61, 0.70]
 * - Step 2: fades smoothly in across [0.66, 0.76], stays crisp through p = 1.0
 */
export function computeStepFadeState(
  progress: number,
  stepIndex: 0 | 1 | 2,
): StepFadeState {
  const p = clamp(progress, 0, 1);

  if (stepIndex === 0) {
    const out = smoothstep(0.27, 0.36, p);
    return {
      opacity: 1 - out,
      translateYPx: out === 0 ? 0 : -out * 14,
    };
  }

  if (stepIndex === 1) {
    const enter = smoothstep(0.32, 0.42, p);
    const exit = smoothstep(0.61, 0.70, p);
    const opacity = enter * (1 - exit);
    const translateYPx = (1 - enter) * 16 - exit * 14;
    return {
      opacity,
      translateYPx: translateYPx === 0 ? 0 : translateYPx,
    };
  }

  const enter = smoothstep(0.66, 0.76, p);
  const translateYPx = (1 - enter) * 16;
  return {
    opacity: enter,
    translateYPx: translateYPx === 0 ? 0 : translateYPx,
  };
}

/**
 * Per-frame darkroom develop opacity (frames exit bottom-first: index 3 = 04A
 * exits earliest, index 0 = 01A exits last), gently lifting each portrait from
 * latent shadow (0.42) to crisp full exposure (1.0) as it clears the printer lip.
 */
export function computeFrameDevelopOpacity(
  progress: number,
  frameIndexFromTop: number,
): number {
  const p = clamp(progress, 0, 1);
  // Frame 3 (04A) emerges around p=0.04, Frame 2 (03A) ~0.26, Frame 1 (02A) ~0.48, Frame 0 (01A) ~0.70
  const emergeStart = Math.max(0, (3 - frameIndexFromTop) * 0.22 + 0.02);
  const reveal = smoothstep(emergeStart, emergeStart + 0.24, p);
  return 0.42 + reveal * 0.58;
}
