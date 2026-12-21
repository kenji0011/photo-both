export interface FolioPose {
  /** Horizontal offset in pixels relative to viewport center */
  xPx: number;
  /** Depth offset in pixels (0 at center, negative receding backward) */
  zPx: number;
  /** Vertical slight settle offset in pixels */
  yPx: number;
  /** Y-axis rotation in degrees (+18 center, +10 left, +165 right back cover) */
  rotateYDeg: number;
  /** Subtle scale factor (1.0 at center, slightly smaller on flanks) */
  scale: number;
  /** Overall opacity (1.0 across [-1..+1], fades smoothly past flanks) */
  opacity: number;
  /** Optical depth blur in px (0 at center focus, soft blur on distant flanks) */
  blurPx: number;
  /** Stacking z-index so the foreground centered volume stays cleanly in front */
  zIndex: number;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * Computes the continuous 3D pose of a physical archival folio at signed slot
 * offset `d = slotIndex - currentPosition`, matching the Atmos coverflow kinematics:
 * - `d = 0` (center): hero scale, `rotateY = +18deg` showing front cover + left spine
 * - `d = -1` (left flank): front-facing at `rotateY = +10deg`, peeking from left edge
 * - `d = +1` (right flank): rotated `rotateY = +165deg` showing archival back cover;
 *   crossing `d = 0.5` swings the printed vertical spine smoothly across the viewer.
 */
export function computeFolioPose(
  d: number,
  spacingPx: number,
  pointerYawDeg = 0,
): FolioPose {
  const absD = Math.abs(d);
  const clampedD = clamp(d, -2.2, 2.2);
  const xPx = clampedD * spacingPx;

  let rotateYDeg: number;
  let zPx: number;
  if (d >= 0) {
    // Center -> Right: smooth 180-degree spine flip (+18deg -> +165deg)
    const t = clamp(d, 0, 1);
    const smoothT = t * t * (3 - 2 * t);
    rotateYDeg = 18 + smoothT * 147;
    // Slight backward arc mid-flip so sweeping 3D corners clear the camera cleanly
    zPx = -Math.sin(t * Math.PI) * 95 - clamp(d, 0, 1.8) * 120;
  } else {
    // Center -> Left: stays front-facing while gliding back to the left edge
    const t = clamp(-d, 0, 1);
    rotateYDeg = 18 - t * 8;
    zPx = -clamp(-d, 0, 1.8) * 120;
  }

  // Apply subtle cursor tracking ONLY near center focus
  const centerWeight = clamp(1 - absD * 1.4, 0, 1);
  rotateYDeg += pointerYawDeg * centerWeight;

  const yPx = clamp(absD, 0, 1.4) * 8;
  const scale = 1 - clamp(absD, 0, 1.5) * 0.08;

  // Keep opacity strictly 1.0 across all visible slots so CSS preserve-3d never flattens
  const opacity = absD <= 1.38 ? 1 : 0;

  // Soft atmospheric mist veil (0 at center, gentle stone fade on distant flanks)
  const blurPx = absD <= 0.14 ? 0 : clamp((absD - 0.14) * 1.65, 0, 2.4);

  const zIndex = Math.round(100 - absD * 30);

  return {
    xPx: xPx === 0 ? 0 : xPx,
    zPx: zPx === 0 ? 0 : zPx,
    yPx: yPx === 0 ? 0 : yPx,
    rotateYDeg,
    scale,
    opacity,
    blurPx,
    zIndex,
  };
}

/**
 * Computes the normalized focus visibility (0..1) for the bottom editorial
 * description fade-in: stays hidden while a folio is mid-flip and fades smoothly
 * in once the target folio settles into center focus.
 */
export function computeDescriptionFocus(position: number): number {
  const nearest = Math.round(position);
  const dist = Math.abs(position - nearest);
  // Full visibility at dist <= 0.06, fades cleanly to 0 by dist >= 0.34
  return clamp(1 - (dist - 0.06) / 0.28, 0, 1);
}
