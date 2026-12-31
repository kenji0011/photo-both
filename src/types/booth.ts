export type AppState = 'entrance' | 'select-card' | 'capture' | 'dispenser';

export type InfoPageId =
  | 'tips'
  | 'how-to-guide'
  | 'whats-new'
  | 'our-story'
  | 'contact'
  | 'privacy'
  | 'terms';

export type LayoutId =
  | 'strip-4'
  | 'strip-3'
  | 'grid-2x3'
  | 'grid-2x2'
  | 'polaroid';

export type TimerMode = 3 | 5 | 10 | 0;

export type FilterId =
  | 'raw'
  | 'ilford-bw'
  | 'kodak-gold'
  | 'seoul-soft'
  | 'kodak-portra'
  | 'tokyo-mint'
  | 'cam-1998'
  | 'fuji-pro'
  | 'cinestill-800t'
  | 'velvia-vivid'
  | 'peach-milk'
  | 'amber-sunset'
  | 'sepia-noir'
  | 'tri-x-noir'
  | 'y2k-digicam';

export type PaperFinishId =
  | 'seoul-white'
  | 'obsidian'
  | 'archival-cream'
  | 'powder-blue'
  | 'cherry-red'
  | 'olive-contact'
  | 'matcha-sage'
  | 'blush-rose'
  | 'espresso-walnut'
  | 'edition-cinema'
  | 'edition-midnight'
  | 'edition-cafe'
  | 'edition-valentine'
  | 'edition-y2k'
  | 'edition-press'
  | 'season-newyear'
  | 'season-christmas'
  | 'season-autumn'
  | 'season-spring'
  | 'season-summer';

export type StampId = 'star' | 'heart' | 'sparkle' | 'approved' | 'tape';

export type FaceFilterId =
  | 'none'
  | 'puppy'
  | 'kitty'
  | 'bunny'
  | 'retro-shades'
  | 'heart-shades'
  | 'blush-sparkle'
  | 'flower-crown'
  | 'angel'
  | 'devil'
  | 'coquette-bow';

export type StickerCategoryId =
  | 'all'
  | 'cute'
  | 'love'
  | 'props'
  | 'nature'
  | 'retro'
  | 'fun'
  | 'seasonal';

export type StickerId =
  // Cute & Coquette (10)
  | 'ribbon-bow'
  | 'cherry-pair'
  | 'angel-halo'
  | 'angel-wings'
  | 'pink-bear'
  | 'kitty-face'
  | 'bunny-ears'
  | 'cloud-smile'
  | 'pearl-bow'
  | 'crown-mini'
  // Love & Sparkles (10)
  | 'sparkle-star'
  | 'heart-sketch'
  | 'kiss-mark'
  | 'double-hearts'
  | 'pixel-heart'
  | 'heart-envelope'
  | 'cupid-arrow'
  | 'gold-star'
  | 'shooting-star'
  | 'rainbow-arc'
  // Props & Faces (10)
  | 'retro-shades'
  | 'heart-glasses'
  | 'star-glasses'
  | 'cat-ears-prop'
  | 'devil-horns'
  | 'party-hat'
  | 'beret-hat'
  | 'headphones'
  | 'blush-stickers'
  | 'band-aid'
  // Nature & Sky (10)
  | 'daisy-bloom'
  | 'butterfly'
  | 'tulip-pink'
  | 'clover-four'
  | 'sun-smile'
  | 'crescent-moon'
  | 'mushroom-red'
  | 'strawberry'
  | 'peach-fruit'
  | 'lemon-slice'
  // Retro & Film (10)
  | 'film-tag'
  | 'matte-tape'
  | 'approved-ink'
  | 'vintage-cam'
  | 'cassette-tape'
  | 'vinyl-record'
  | 'ticket-stub'
  | 'cd-disc'
  | 'polaroid-mini'
  | 'washi-checker'
  // Food & Fun (10)
  | 'matcha-cup'
  | 'boba-tea'
  | 'croissant'
  | 'cake-slice'
  | 'ice-cream'
  | 'music-notes'
  | 'lightning-bolt'
  | 'balloon-red'
  | 'trophy-gold'
  | 'confetti-pop'
  // Mood & Seasonal (10)
  | 'santa-hat'
  | 'snowflake-gem'
  | 'maple-leaf'
  | 'sakura-bloom'
  | 'palm-tree'
  | 'seashell'
  | 'pumpkin-cute'
  | 'ghost-cute'
  | 'speech-wow'
  | 'speech-xoxo';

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

export type DuoRole = 'solo' | 'host' | 'guest';

export type DuoSplitMode = 'side-by-side' | 'top-bottom';

export type DuoPlacementId =
  | 'alternate'
  | 'halves'
  | 'columns'
  | 'rows'
  | 'checker'
  | 'single'
  | 'together';

export type DuoConnectionStatus =
  | 'idle'
  | 'creating'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface DuoSyncConfig {
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
  timerMode: TimerMode;
  liveBurstEnabled: boolean;
  splitMode: DuoSplitMode;
  swapSides: boolean;
  placement: DuoPlacementId;
  step: AppState;
}

export interface CapturedShot {
  id: string;
  /** High-res cropped still image (unfiltered base so filters can be switched non-destructively) */
  stillBlob: Blob;
  stillUrl: string;
  /** Rolling 1.5s live motion burst frames (ordered oldest -> newest) */
  burstBlobs: Blob[];
  capturedAt: number;
  source: 'camera' | 'upload';
  /** Individual film stock active when this specific shot was captured */
  filterId?: FilterId;
}

export interface CustomizationOptions {
  finish: PaperFinishId;
  filter: FilterId;
  /** When true (e.g. user picks a single film at Print Desk), applies `filter` uniformly to all shots */
  applyFilterToAll?: boolean;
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
