/**
 * Single source of truth for KOMA Booth 9:16 Instagram Reels Promo timing & rhythm.
 *
 * 100 BPM at 60 fps:
 * - 1 beat  = 0.60s =  36 frames (exact integer)
 * - 1 bar   = 2.40s = 144 frames (exact integer)
 * - 8 bars  = 19.20s = 1,152 frames (exact integer)
 */

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_FPS = 60;
export const VIDEO_BPM = 100;

export const FRAMES_PER_BEAT = 36;
export const FRAMES_PER_BAR = 144;
export const TOTAL_BARS = 8;
export const TOTAL_FRAMES = FRAMES_PER_BAR * TOTAL_BARS; // 1152 frames = 19.20s

export const beat = (n: number): number => Math.round(n * FRAMES_PER_BEAT);

export const ACTS = {
  /** Act 1: Archival Kiosk Entrance (0.00s – 2.40s, Bar 1) */
  entrance: { from: 0, duration: 144 },

  /** Act 2: Darkroom Viewfinder + 3-2-1 Countdown + 4 Beat-Locked Snaps (2.40s – 7.20s, Bars 2–3) */
  capture: { from: 144, duration: 288 },

  /** Act 3: 19 Studio & Collector Frames Showcase (7.20s – 11.40s, 7 beats) */
  frames: { from: 432, duration: 252 },

  /** Act 4: Duo Booth Live Split + 2×2 Grid Lock (11.40s – 13.80s, 4 beats) */
  duo: { from: 684, duration: 144 },

  /** Act 5: Mechanical Print Dispenser Slot Drop (13.80s – 16.80s, 5 beats) */
  dispenser: { from: 828, duration: 180 },

  /** Act 6: Editorial End Card + Live Domain + Scannable QR Code (16.80s – 19.20s, 4 beats) */
  outro: { from: 1008, duration: 144 },
} as const;

/** Exact global frame indices for audio-visual foley events */
export const FOLEY_CUES = {
  countdownTicks: [144, 180, 216] as readonly number[],
  captureSnaps: [252, 288, 324, 360] as readonly number[],
  themeFlips: [468, 504, 540, 576, 612, 648] as readonly number[],
  duoSnapLeft: 756,
  duoSnapRight: 761,
  dispenserStart: 842,
  dispenserRelease: 954,
  outroCloseClick: 1052,
} as const;

/** Safe-zone constants tailored for Instagram Reels 9:16 UI overlays */
export const IG_SAFE = {
  top: 200,
  bottom: 360,
  left: 84,
  right: 120,
} as const;

export const LIVE_URL = 'https://koma-booth.vercel.app';
export const LIVE_DOMAIN = 'koma-booth.vercel.app';
