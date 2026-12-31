import type { BoothLaunchPreset } from '../components/KioskEntrance';

export type ChangelogCategory = 'New Feature' | 'Improvement' | 'Edition' | 'Fix';

export type ChangelogMedia =
  | {
      kind: 'image';
      src: string;
      alt: string;
      caption?: string;
      aspect?: '16/9' | '4/3' | '4/5';
    }
  | {
      kind: 'gallery';
      items: {
        src: string;
        alt: string;
        label?: string;
      }[];
      caption?: string;
    }
  | {
      kind: 'video';
      src: string;
      poster?: string;
      alt: string;
      caption?: string;
      aspect?: '16/9' | '9/16' | '4/3';
    };

export interface ChangelogEntry {
  id: string;
  version: string;
  date: string;
  category: ChangelogCategory;
  title: string;
  summary: string;
  highlights: string[];
  media?: ChangelogMedia;
  cta?: {
    label: string;
    preset?: BoothLaunchPreset;
  };
}

/**
 * Chronological release log (newest first).
 *
 * To add a future feature release:
 * 1. Drop preview images (.jpg/.png/.webp) or video clips (.mp4/.webm) into `public/changelog/`.
 * 2. Prepend a new entry to `CHANGELOG_ENTRIES` below using `media.kind`:
 *    - `'image'`   for a single screenshot or feature graphic
 *    - `'gallery'` for 2–3 side-by-side shots (great for before/after or Duo frames)
 *    - `'video'`   for a looping muted video preview (with optional `poster` frame)
 */
export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    id: 'v1-4-duo-and-cards',
    version: 'v1.4',
    date: 'December 2026',
    category: 'Improvement',
    title: 'Smoother Duo Booth connections & face-safe photocards',
    summary:
      'Hardened peer-to-peer pairing for mobile app switches and refined decorative overlays across all 9 illustrated photocard editions so portraits stay unobstructed.',
    highlights: [
      'Auto-reconnects the Duo Booth room when switching back from WhatsApp or iMessage after sharing an invite link.',
      'Adds automatic join retries, media stream recovery, heartbeat keepalives, and a 550 kbps live preview cap so full-res photo transfers stay fast on 4G/5G.',
      'Scaled down and tucked corner artwork across Christmas Noel, Spring Sakura, Summer Coast, Autumn Maple, and all collector editions so objects never cover faces.',
    ],
    media: {
      kind: 'gallery',
      items: [
        {
          src: '/sample/duo-you-1.jpg',
          alt: 'Host portrait inside a Duo Booth split frame',
          label: 'HOST · 01A',
        },
        {
          src: '/sample/duo-friend-1.jpg',
          alt: 'Guest portrait paired live inside a Duo Booth split frame',
          label: 'GUEST · 01B',
        },
      ],
      caption: 'Live P2P Duo Booth pairing with refined corner-tucked frame accents.',
    },
    cta: {
      label: 'Try it in the booth',
    },
  },
  {
    id: 'v1-3-duo-booth',
    version: 'v1.3',
    date: 'December 2026',
    category: 'New Feature',
    title: 'Duo Booth — shoot together across two devices',
    summary:
      'Pair any two phones or laptops with a 6-character code or invite link and fill one shared photocard in real time over encrypted peer-to-peer WebRTC.',
    highlights: [
      'Choose per-card placement modes: Alternate or Halves on strips, Columns / Rows / Checker on 2×2 & 2×3 grids, or Together / One Person on Polaroid.',
      'Live corner viewfinder lets both people pose together while keeping individual timers, Face AR filters, and retakes.',
      'Every high-res still and 1.5-second Live Photo burst transfers directly between browsers with zero server storage.',
    ],
    media: {
      kind: 'gallery',
      items: [
        {
          src: '/sample/duo-you-2.jpg',
          alt: 'Duo Booth pose captured on host device',
          label: 'DEVICE A',
        },
        {
          src: '/sample/duo-friend-2.jpg',
          alt: 'Duo Booth pose captured on guest device',
          label: 'DEVICE B',
        },
      ],
      caption: 'Two devices, one shared photocard — direct browser-to-browser sync.',
    },
    cta: {
      label: 'Open booth',
    },
  },
  {
    id: 'v1-2-editions-and-ar',
    version: 'v1.2',
    date: 'November 2026',
    category: 'Edition',
    title: '19 photocards, 15 film stocks & on-device Face AR',
    summary:
      'Expanded the darkroom collection with collector & seasonal cardstock themes, real-time multi-face AR props, and local 9:16 Story & Live GIF exports.',
    highlights: [
      '9 Studio Classics plus 10 Collector & Seasonal Editions including Cinema Ticket, Midnight Film, Café Memo, Love Letter, Silver Y2K, and Daily Press.',
      '10 live Face AR filters (Puppy, Kitty, Bunny, Shades, Sakura Crown, Angel, and more) tracking up to 4 faces locally via WebAssembly.',
      'Non-destructive finishing desk with 70 vector stickers, quartz date stamps, film grain, light dust, and one-tap PNG / Live GIF / 9:16 Story export.',
    ],
    media: {
      kind: 'gallery',
      items: [
        {
          src: '/sample/pose-1.jpg',
          alt: 'Photobooth portrait sample 1',
          label: '01A · SEOUL SOFT',
        },
        {
          src: '/sample/pose-2.jpg',
          alt: 'Photobooth portrait sample 2',
          label: '02A · KODAK GOLD',
        },
        {
          src: '/sample/pose-3.jpg',
          alt: 'Photobooth portrait sample 3',
          label: '03A · CINESTILL 800T',
        },
      ],
      caption: 'Per-pixel analog film grading paired with tactile archival cardstock.',
    },
    cta: {
      label: 'Try Cinema Ticket',
      preset: { finish: 'edition-cinema', filter: 'cinestill-800t' },
    },
  },
];
