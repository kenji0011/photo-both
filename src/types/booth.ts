export type AppState = 'entrance' | 'select-card' | 'capture' | 'dispenser';

export type LayoutId =
  | 'strip-4'
  | 'strip-3'
  | 'grid-2x3'
  | 'grid-2x2'
  | 'polaroid';

export type TimerMode = 3 | 5 | 0;

export type FilterId =
  | 'raw'
  | 'ilford-bw'
  | 'kodak-gold'
  | 'seoul-soft'
  | 'cam-1998'
  | 'fuji-pro'
  | 'cinestill-800t'
  | 'peach-milk'
  | 'sepia-noir'
  | 'y2k-digicam';

export type PaperFinishId =
  | 'seoul-white'
  | 'obsidian'
  | 'archival-cream'
  | 'powder-blue'
  | 'cherry-red'
  | 'olive-contact'
  | 'edition-cinema'
  | 'edition-midnight'
  | 'season-christmas'
  | 'season-autumn'
  | 'season-spring'
  | 'season-summer';

export type StampId = 'star' | 'heart' | 'sparkle' | 'approved' | 'tape';

export type StickerId =
  | 'sparkle-star'
  | 'heart-sketch'
  | 'ribbon-bow'
  | 'daisy-bloom'
  | 'butterfly'
  | 'film-tag'
  | 'kiss-mark'
  | 'matte-tape'
  | 'approved-ink'
  | 'santa-hat'
  | 'snowflake-gem'
  | 'maple-leaf'
  | 'sakura-bloom'
  | 'retro-shades';

export interface PlacedSticker {
  id: string;
  stickerId: StickerId;
  /** Normalized horizontal position (0..1) relative to strip canvas width */
  x: number;
  /** Normalized vertical position (0..1) relative to strip canvas height */
  y: number;
  /** Uniform scale multiplier (0.45 .. 2.4) */
  scale: number;
  /** Rotation in degrees (-180 .. 180) */
  rotation: number;
}

export type DateStampStyle = 'quartz' | 'mono';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'ready'
  | 'denied'
  | 'no-camera'
  | 'error';

export type FacingMode = 'user' | 'environment';

export interface CapturedShot {
  id: string;
  /** High-res cropped still image (unfiltered base so filters can be switched non-destructively) */
  stillBlob: Blob;
  stillUrl: string;
  /** Rolling 1.5s live motion burst frames (ordered oldest -> newest) */
  burstBlobs: Blob[];
  capturedAt: number;
  source: 'camera' | 'upload';
}

export interface CustomizationOptions {
  finish: PaperFinishId;
  filter: FilterId;
  caption: string;
  showDateStamp: boolean;
  dateStyle: DateStampStyle;
  showFrameNumbers: boolean;
  filmGrain: boolean;
  lightDust: boolean;
  stamps: StampId[];
  stickers: PlacedSticker[];
}

export interface LayoutSlotRect {
  index: number;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutDefinition {
  id: LayoutId;
  label: string;
  shortLabel: string;
  description: string;
  slotCount: number;
  /** Aspect ratio of each individual frame (width / height) */
  slotAspect: number;
  aspectLabel: string;
  /** Print-resolution canvas dimensions (height >= 1200px) */
  canvasWidth: number;
  canvasHeight: number;
  /** Exact slot rects in print canvas coordinates */
  slots: LayoutSlotRect[];
  /** Footer bounding area for caption, brand mark, and date stamp */
  footerY: number;
  footerHeight: number;
  /** Recommended burst frame resolution for low-RAM animated GIF/video */
  burstWidth: number;
  burstHeight: number;
}
