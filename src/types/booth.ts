export type AppState = 'entrance' | 'select-card' | 'capture' | 'dispenser';

export type LayoutId = 'strip-4' | 'strip-3' | 'grid-2x2' | 'polaroid';

export type TimerMode = 3 | 5 | 0;

export type FilterId =
  | 'raw'
  | 'ilford-bw'
  | 'kodak-gold'
  | 'seoul-soft'
  | 'cam-1998';

export type PaperFinishId =
  | 'seoul-white'
  | 'obsidian'
  | 'archival-cream'
  | 'powder-blue'
  | 'cherry-red'
  | 'olive-contact'
  | 'season-christmas'
  | 'season-autumn'
  | 'season-spring'
  | 'season-summer';

export type StampId = 'star' | 'heart' | 'sparkle' | 'approved' | 'tape';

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
  /** Rolling 1.5s live motion burst frames (ordered oldest -> newest, ending with final snap) */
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
