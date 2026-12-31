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
    id: 'v1-5-new-year-2027',
    version: 'v1.5',
    date: 'December 2026',
    category: 'Edition',
    title: 'Happy New Year 2027 — midnight gold photocard edition',
    summary:
      'Ring in 2027 with our newest collector cardstock in deep midnight indigo, accented with champagne-gold fireworks, starbursts, and a 2027 foil seal tucked cleanly along the borders.',
    highlights: [
      'New “New Year 2027” photocard edition available across all 5 layouts (4-Cut, 3-Cut, 6-Cut, 2×2 Grid, and Polaroid).',
      'Designed with face-safe corner fireworks and a champagne-gold 2027 stamp so your portraits stay clear and unobstructed.',
      'Jump straight into the New Year card from the greeting at the top of the home screen.',
    ],
    cta: {
      label: 'Try New Year 2027 card',
      preset: { finish: 'season-newyear', filter: 'kodak-gold' },
    },
  },
  {
    id: 'v1-4-duo-and-cards',
    version: 'v1.4',
    date: 'December 2026',
    category: 'Improvement',
    title: 'More reliable Duo Booth & cleaner photocard frames',
    summary:
      'Duo Booth now stays connected when you switch apps to share your invite link, and illustrated photocards have been tidied up so decorations frame your photos without covering faces.',
    highlights: [
      'Switching to WhatsApp, Messenger, or iMessage to send your Duo Booth invite link will no longer kick you out of your room when you come back.',
      'Faster, smoother Duo sessions on mobile data — your friend’s live camera preview and shared photos stay crisp without freezing or stalling.',
      'Tucked hanging ornaments, cherry blossoms, palm leaves, and corner stamps neatly along the edges across all 9 illustrated photocards so everyone’s face stays clearly visible.',
    ],
    media: {
      kind: 'gallery',
      items: [
        {
          src: '/sample/duo-you-1.jpg',
          alt: 'Host portrait inside a Duo Booth split frame',
          label: 'YOU · 01A',
        },
        {
          src: '/sample/duo-friend-1.jpg',
          alt: 'Friend portrait paired live inside a Duo Booth split frame',
          label: 'FRIEND · 01B',
        },
      ],
      caption: 'Smoother Duo Booth sessions and face-friendly photocard borders.',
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
    title: 'Duo Booth — take photostrips with a friend anywhere',
    summary:
      'Start a private room with a 6-character code or invite link and take a shared photocard together from two phones or laptops, even if you are miles apart.',
    highlights: [
      'Pick how your photos share the card — take turns on strips, split columns or rows on grids, or pose side-by-side on a single Polaroid.',
      'See each other live in the corner while posing, and use your own timer, face filter, and retakes on your turn.',
      'Every photo and Live Photo moment appears on both screens automatically, while staying completely private between the two of you.',
    ],
    media: {
      kind: 'gallery',
      items: [
        {
          src: '/sample/duo-you-2.jpg',
          alt: 'Duo Booth pose captured on your device',
          label: 'YOUR SCREEN',
        },
        {
          src: '/sample/duo-friend-2.jpg',
          alt: 'Duo Booth pose captured on your friend’s device',
          label: 'FRIEND’S SCREEN',
        },
      ],
      caption: 'Two phones or laptops, one shared photocard in real time.',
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
    title: '19 photocards, 15 film looks & live face filters',
    summary:
      'Explore new seasonal and collector photocard designs, try cute live face filters with friends, and save animated keepsakes ready for Stories and Reels.',
    highlights: [
      'Choose from 9 classic studio colors and 10 special editions including Cinema Ticket, Midnight Film, Café Memo, Love Letter, Silver Y2K, Daily Press, and all 4 seasons.',
      'Try 10 live face filters (Puppy, Kitty, Bunny, Shades, Sakura Crown, Angel, and more) that work with up to 4 friends in the frame at once.',
      'Decorate your finished strip with 70 stickers, date stamps, and film grain, then save as a crisp photo, looping GIF, or 9:16 Story video with zero watermarks.',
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
      caption: 'Warm analog film looks paired with collector cardstock frames.',
    },
    cta: {
      label: 'Try Cinema Ticket',
      preset: { finish: 'edition-cinema', filter: 'cinestill-800t' },
    },
  },
];
