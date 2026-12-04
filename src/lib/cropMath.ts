export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Computes exact mathematical `object-fit: cover` source crop rectangle
 * so landscape desktop webcams and portrait mobile cameras never stretch
 * or distort faces when drawn into a target slot.
 */
export function computeCoverCrop(
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number,
): CropRect {
  if (srcWidth <= 0 || srcHeight <= 0 || targetWidth <= 0 || targetHeight <= 0) {
    return { sx: 0, sy: 0, sw: Math.max(0, srcWidth), sh: Math.max(0, srcHeight) };
  }

  const srcAspect = srcWidth / srcHeight;
  const targetAspect = targetWidth / targetHeight;

  if (Math.abs(srcAspect - targetAspect) < 1e-6) {
    return { sx: 0, sy: 0, sw: srcWidth, sh: srcHeight };
  }

  if (srcAspect > targetAspect) {
    // Source is wider than target -> crop left & right symmetrically
    const sw = srcHeight * targetAspect;
    const sx = (srcWidth - sw) / 2;
    return { sx, sy: 0, sw, sh: srcHeight };
  }

  // Source is taller than target -> crop top & bottom symmetrically
  const sh = srcWidth / targetAspect;
  const sy = (srcHeight - sh) / 2;
  return { sx: 0, sy, sw: srcWidth, sh };
}

/**
 * Draws any image or video element onto a 2D canvas context with exact
 * `object-fit: cover` center-cropping and optional horizontal mirroring.
 */
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  mirror = false,
): void {
  const { sx, sy, sw, sh } = computeCoverCrop(srcWidth, srcHeight, dw, dh);
  ctx.save();
  if (mirror) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);
  } else {
    ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  ctx.restore();
}
