import type { FilterId, InfoPageId, PaperFinishId } from '../types/booth';

export const STUDIO_CONTACT_EMAIL = 'keangabriel101@gmail.com';
export const LEGAL_EFFECTIVE_DATE = 'December 2026';

export interface InfoPageMeta {
  id: InfoPageId;
  label: string;
  shortLabel: string;
  hash: string;
  eyebrow: string;
  titlePrefix: string;
  titleItalic: string;
  subtitle: string;
  group: 'guide' | 'studio' | 'legal';
}

export const INFO_PAGES: Record<InfoPageId, InfoPageMeta> = {
  tips: {
    id: 'tips',
    label: 'Tips',
    shortLabel: 'Tips',
    hash: '#/tips',
    eyebrow: 'STUDIO NOTES · 01',
    titlePrefix: 'Tips for your best',
    titleItalic: 'photocard.',
    subtitle:
      'Small adjustments to light, timing, live face filters, and film pairing turn a quick webcam snap into a strip worth keeping.',
    group: 'guide',
  },
  'how-to-guide': {
    id: 'how-to-guide',
    label: 'How to Guide',
    shortLabel: 'Guide',
    hash: '#/how-to-guide',
    eyebrow: 'USER GUIDE · 02',
    titlePrefix: 'How to use',
    titleItalic: 'KOMA Booth.',
    subtitle:
      'No accounts, no installs, and no cloud queue—everything happens directly inside your browser from photocard selection to export.',
    group: 'guide',
  },
  'our-story': {
    id: 'our-story',
    label: 'Our Story',
    shortLabel: 'Our Story',
    hash: '#/our-story',
    eyebrow: 'ORIGIN & PHILOSOPHY · 03',
    titlePrefix: 'An analog darkroom,',
    titleItalic: 'built for your browser.',
    subtitle:
      'In Japanese, koma (コマ) means a single exposed frame on a roll of 35mm film—one small, deliberate slice of time.',
    group: 'studio',
  },
  contact: {
    id: 'contact',
    label: 'Contact Us',
    shortLabel: 'Contact',
    hash: '#/contact',
    eyebrow: 'STUDIO DESK · 04',
    titlePrefix: 'Get in',
    titleItalic: 'touch.',
    subtitle:
      'Have an idea for a seasonal photocard, spotted a camera quirk on your device, or want to collaborate on a custom frame? Drop a note.',
    group: 'studio',
  },
  privacy: {
    id: 'privacy',
    label: 'Privacy Policy',
    shortLabel: 'Privacy',
    hash: '#/privacy',
    eyebrow: 'LEGAL · 05',
    titlePrefix: 'Privacy',
    titleItalic: 'Policy.',
    subtitle:
      'Your camera stream, face tracking, and photos never leave your device. Privacy is not a setting here—it is the architecture.',
    group: 'legal',
  },
  terms: {
    id: 'terms',
    label: 'Terms of Service',
    shortLabel: 'Terms',
    hash: '#/terms',
    eyebrow: 'LEGAL · 06',
    titlePrefix: 'Terms of',
    titleItalic: 'Service.',
    subtitle:
      'Plain-English studio terms covering ownership of your photos, acceptable use, and browser-native compatibility.',
    group: 'legal',
  },
};

export const INFO_PAGE_ORDER: InfoPageId[] = [
  'tips',
  'how-to-guide',
  'our-story',
  'contact',
  'privacy',
  'terms',
];

export const FOOTER_LINK_GROUPS: {
  id: 'guide' | 'studio' | 'legal';
  heading: string;
  pages: InfoPageId[];
}[] = [
  { id: 'guide', heading: 'Guide', pages: ['tips', 'how-to-guide'] },
  { id: 'studio', heading: 'Studio', pages: ['our-story', 'contact'] },
  { id: 'legal', heading: 'Legal', pages: ['privacy', 'terms'] },
];

/**
 * Parses a browser URL hash (e.g. `#/tips` or `#privacy`) into a valid InfoPageId.
 * Returns `null` for landing anchors like `#story`, `#ritual`, or empty hashes.
 */
export function parseInfoPageHash(hash: string): InfoPageId | null {
  const cleaned = hash.trim().replace(/^#\/?/, '').toLowerCase();
  if (!cleaned) return null;
  if (cleaned in INFO_PAGES) {
    return cleaned as InfoPageId;
  }
  return null;
}

export function getInfoPageHash(page: InfoPageId): string {
  return INFO_PAGES[page].hash;
}

/* ============================================================================
 * STRUCTURED CONTENT FOR ALL SIX EDITORIAL PAGES
 * ============================================================================ */

export interface StudioTipItem {
  number: string;
  title: string;
  body: string;
}

export const STUDIO_TIPS: StudioTipItem[] = [
  {
    number: '01',
    title: 'Face Soft, Even Light',
    body: 'Sit facing a window or warm desk lamp instead of placing bright light behind you. Front-facing light keeps skin tones clean across all 10 film stocks and avoids harsh shadows during Ilford B&W or CineStill 800T grading.',
  },
  {
    number: '02',
    title: 'Frame for Your Chosen Cut',
    body: 'Leave a small margin above your head so automatic center-cropping feels balanced across 4:3 (4-Cut & 3-Cut), 4:5 (6-Cut), and 1:1 (2×2 Grid & Polaroid) slots. Toggle Mirror in the bottom-right of the camera preview whenever you want un-flipped text on shirts or signs.',
  },
  {
    number: '03',
    title: 'Match Timer to Your Crowd',
    body: 'Use 3s for crisp solo energy, 5s when coordinating group poses with friends, or Manual (and Space on desktop) to shoot at your own rhythm. Blink on one frame? Tap any single thumbnail in the tray to retake just that shot without restarting.',
  },
  {
    number: '04',
    title: 'Move Naturally for Live 1.5s',
    body: 'When Live is turned on, KOMA Booth buffers a rolling 1.5-second motion burst right before the shutter clicks. Start smiling, waving, or leaning in during the final second of the countdown so your Live GIF and 9:16 Story exports feel candid and alive.',
  },
  {
    number: '05',
    title: 'Try Live Face Filters with Friends',
    body: 'Tap the face-filter icon in the bottom-right of the viewfinder to lock real-time AR props onto up to 4 detected faces at once—including Puppy (open your mouth for a wagging tongue), Kitty, Bunny, Shades, Sakura Crown, and Angel. They bake cleanly into both stills and Live clips.',
  },
  {
    number: '06',
    title: 'Fine-Tune Stickers Like a Pro',
    body: 'Browse 70 vector stickers across 7 categories. On mobile, hold and drag a sticker straight out of the grid onto your card, then use two fingers anywhere on the print stage to pinch-zoom, twist-rotate, and position it cleanly. On desktop, drag the corner handle to scale and rotate in one motion.',
  },
  {
    number: '07',
    title: 'Shoot Anywhere—or Upload Gallery Photos',
    body: 'No webcam handy or already have favorite snapshots from a trip? Tap Upload in the viewfinder (or drag-and-drop images on desktop) to format existing JPG, PNG, or WebP photos into any KOMA Booth theme and film stock.',
  },
];

export interface FilmPairingRecipe {
  title: string;
  filterId: FilterId;
  finishId: PaperFinishId;
  note: string;
}

export const FILM_PAIRING_RECIPES: FilmPairingRecipe[] = [
  {
    title: 'Minimal Seoul Studio',
    filterId: 'seoul-soft',
    finishId: 'seoul-white',
    note: 'Bright, airy pastel skin tones inside a crisp gallery border (4-Cut).',
  },
  {
    title: 'After-Hours Cinema',
    filterId: 'cinestill-800t',
    finishId: 'edition-cinema',
    note: 'Tungsten teal shadows paired with the perforated vintage Theater Show stub.',
  },
  {
    title: 'Warm Analog Keepsake',
    filterId: 'kodak-gold',
    finishId: 'archival-cream',
    note: 'Golden highlights on cotton-rag paper—timeless for casual portraits.',
  },
  {
    title: 'Darkroom Monochrome',
    filterId: 'ilford-bw',
    finishId: 'olive-contact',
    note: 'High-contrast silver-halide B&W framed inside 35mm contact sheet sprockets.',
  },
  {
    title: 'Y2K Digicam Flash',
    filterId: 'y2k-digicam',
    finishId: 'edition-y2k',
    note: 'Punchy early-2000s flash contrast framed inside brushed chrome viewfinder brackets.',
  },
  {
    title: 'Blossom Keepsake',
    filterId: 'peach-milk',
    finishId: 'season-spring',
    note: 'Dreamy rose-peach softness layered under arching sakura branches.',
  },
];

export interface GuideStepItem {
  step: string;
  badge: string;
  title: string;
  summary: string;
  bullets: string[];
}

export const HOW_TO_STEPS: GuideStepItem[] = [
  {
    step: '01',
    badge: 'CARD',
    title: 'Choose Your Photocard',
    summary:
      'Start by picking the physical mood and format of your strip before stepping into the darkroom.',
    bullets: [
      'Choose from 9 Studio Classics (Seoul White, Obsidian, Cream, Powder Blue, Cherry Red, Contact 35mm, Matcha Sage, Blush Rose, Espresso Walnut) or 10 Collector & Seasonal Editions (Cinema Ticket, Midnight Film, Café Memo, Love Letter, Silver Y2K, Daily Press, Christmas, Autumn, Spring, Summer).',
      'Select your layout cut: 4-Cut (1×4), 3-Cut (1×3), 6-Cut (2×3), 2×2 Studio Grid, or Single Polaroid.',
      'Toggle Live Preview to test your chosen card with your camera before shooting.',
    ],
  },
  {
    step: '02',
    badge: 'SHOOT',
    title: 'Pose, Filter & Capture',
    summary:
      'Set your film look, optional live face filter, and countdown pace, then press the mechanical Leica shutter.',
    bullets: [
      'Swipe across 10 live film stocks, choose a 3s, 5s, or Manual timer, and toggle Live to record a 1.5-second motion clip before every snap.',
      'Use the bottom-right viewfinder controls to open 10 live Face AR Filters (visible automatically when a face is detected), toggle Mirror, switch front/rear cameras, or Upload photos.',
      'Press the concave red shutter button (or Space on desktop) to shoot. Tap any taken thumbnail in the tray to retake a single frame.',
    ],
  },
  {
    step: '03',
    badge: 'PRINT',
    title: 'Customize at the Print Desk',
    summary:
      'Watch your finished card feed out of its layout-specific dispenser, then make it unmistakably yours.',
    bullets: [
      'Stickers: Browse 70 vector stickers across 7 categories. Tap or hold-and-drag onto your card, then pinch & twist (mobile) or drag the handle (desktop).',
      'Details: Write a custom footer note (up to 28 characters) or tap a quick preset, switch the 90s quartz date stamp (Off / Orange / Mono), and toggle Frame #, Grain, Dust, or Ink Stamps.',
      'Swap & Live Toggle: Switch paper themes or film stocks non-destructively even after shooting, and toggle the circular Live button to preview still vs. moving clips.',
    ],
  },
  {
    step: '04',
    badge: 'DUO BOOTH',
    title: 'Shoot Together Across Two Devices',
    summary:
      'Pair any two phones or laptops with a 6-character code or invite link and take turns filling one shared photocard.',
    bullets: [
      'Choose Duo Booth when entering KOMA Booth (or tap Duo in the studio header) to generate a room code or join your friend’s invite link.',
      'Host chooses the card format and per-card placement—Alternate or Halves on strips, Columns / Rows / Checker on 2×2 & 2×3 grids, or Together / One Person on Polaroid—plus Swap to pick who goes first.',
      'Watch for the center “Your Turn” slate popup: each person sets their own timer (3s, 5s, or Manual), uses their own Face AR Filter, and presses their own shutter while seeing their friend live in the corner preview.',
      'Drag and drop or tap Move / Swap in Shoot (or Reorder Photos in Print) to rearrange individual frames—every shot and 1.5s Live Photo burst syncs to both devices.',
    ],
  },
  {
    step: '05',
    badge: 'SAVE',
    title: 'Export & Share Locally',
    summary:
      'Every download renders directly inside your browser—zero watermarks, zero sign-ups, zero server upload.',
    bullets: [
      'Download PNG saves a crisp full print-resolution strip (1280px–1864px tall) ready for sharing or physical printing.',
      'Use the native Share icon on mobile to save straight to Photos or send to friends in one tap.',
      'When Live bursts were captured, export a looping Live GIF or a 9:16 Story vertical video formatted for Instagram Reels and TikTok.',
    ],
  },
];

export interface TroubleshootingItem {
  question: string;
  answer: string;
}

export const TROUBLESHOOTING_ITEMS: TroubleshootingItem[] = [
  {
    question: 'Camera permission was blocked or denied?',
    answer:
      'Tap the lock or camera icon in your browser address bar, set Camera access to Allow for this site, and tap Retry inside the viewfinder.',
  },
  {
    question: 'Using an in-app browser (Instagram, Messenger, or TikTok)?',
    answer:
      'Some in-app browsers restrict camera switching, audio playback, or file downloads. Open KOMA Booth directly in Safari or Chrome for the full experience.',
  },
  {
    question: 'No camera on this device?',
    answer:
      'Tap Upload Photos inside the camera screen (or drag images onto the desktop viewfinder) to load JPG, PNG, or WebP photos from your gallery.',
  },
  {
    question: 'Duo Booth room won’t connect across devices?',
    answer:
      'Keep the Host’s tab open while waiting for your friend to join, double-check the 6-character code, and open KOMA Booth directly in Chrome or Safari (not inside an in-app browser).',
  },
];

export interface StoryChapter {
  index: string;
  title: string;
  paragraphs: string[];
}

export const OUR_STORY_CHAPTERS: StoryChapter[] = [
  {
    index: '01',
    title: 'Why “KOMA”',
    paragraphs: [
      'In Japanese, koma (コマ) means a single exposed frame on a roll of 35mm film. Before infinite camera rolls and algorithmic feeds, every frame on a 36-exposure roll mattered—you paused, composed, waited for the click, and held onto what developed.',
      'KOMA Booth borrows that same unhurried cadence. Whether you are shooting a classic 4-cut strip with friends or a single Polaroid on a slow afternoon, every session is designed to feel deliberate rather than rushed.',
    ],
  },
  {
    index: '02',
    title: 'From Street-Corner Curtains to Your Screen',
    paragraphs: [
      'A century of booth culture—from Anatol Josepho’s 1925 Photomaton curtain in New York to 1990s Tokyo print-clubs and modern Seoul minimalist 4-cut studios—proved a simple truth: gentle constraints bring out our most candid expressions.',
      'A short countdown, a handful of frames, and a crisp paper border remove the pressure to look overly staged. You smile, laugh between frames, throw a peace sign before the flash, and end up with a miniature story.',
    ],
  },
  {
    index: '03',
    title: 'Crafted Locally, Privately by Design',
    paragraphs: [
      'Too many browser photo tools bury simple moments behind logins, watermarks, ad banners, and cloud uploads. KOMA Booth is built the opposite way: warm archival paper, tactile hardware details like our Leica-inspired concave shutter and layout-matched photo dispensers, synthesized mechanical audio, and custom per-pixel Canvas film grading that renders identically across iOS, Android, and desktop.',
      'Even our live face filters and animated GIF/Story exporters run strictly inside your browser memory—so your candid moments belong only to you.',
    ],
  },
];

export interface ContactReason {
  id: string;
  label: string;
  title: string;
  detail: string;
}

export const CONTACT_REASONS: ContactReason[] = [
  {
    id: 'Feedback',
    label: 'Feedback',
    title: 'General Feedback',
    detail: 'Share what you loved, what felt clunky, or what would make your next photo session smoother.',
  },
  {
    id: 'Frame Idea',
    label: 'Frame Idea',
    title: 'Frame & Sticker Ideas',
    detail: 'Suggest seasonal themes, collector ticket stubs, film stocks, face filters, or new sticker packs.',
  },
  {
    id: 'Bug Report',
    label: 'Bug Report',
    title: 'Bug Reports & Device Help',
    detail: 'Spotted a camera, audio, or export quirk? Include your device model and browser so we can fix it fast.',
  },
  {
    id: 'Collaboration',
    label: 'Collaboration',
    title: 'Events & Collaborations',
    detail: 'Interested in custom photocard themes for weddings, pop-ups, campus events, or creative studios?',
  },
];

export interface LegalSection {
  number: string;
  title: string;
  body: string;
}

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    number: '01',
    title: 'The Short Version',
    body: 'KOMA Booth runs 100% locally inside your web browser. Your live camera feed, captured photos, uploaded gallery images, face landmarks, captions, stickers, and exported files are processed strictly on your device and are never uploaded to our servers. We do not require accounts, do not store photos, and do not sell or share personal data.',
  },
  {
    number: '02',
    title: 'Camera Access, Duo Booth & Face Tracking',
    body: 'When you allow camera access, your browser MediaDevices (getUserMedia) stream is used solely to display the live viewfinder preview and capture frames into temporary in-memory HTML5 Canvas buffers. If you start or join a Duo Booth session with an invite code, video and captured frames travel directly peer-to-peer between the two invited browsers over encrypted WebRTC—neither your live video nor your finished photos are ever stored on our servers. If you enable a live Face AR Filter, on-device face landmark tracking (MediaPipe FaceLandmarker) runs locally in WebAssembly/WebGL on your device. Leaving the camera view immediately stops all camera tracks, and refreshing or closing your tab clears temporary session images from memory. Images added via Upload Photos follow the exact same local-only workflow.',
  },
  {
    number: '03',
    title: 'No Cookies, Ads, or Tracking Scripts',
    body: 'KOMA Booth does not place advertising cookies, run third-party behavioral analytics, or build user profiles, and does not write your photos or personal identifiers to browser storage.',
  },
  {
    number: '04',
    title: 'Static Hosting, Typography & On-Demand ML Assets',
    body: 'Static application files are delivered over HTTPS via Vercel, editorial typography (Newsreader, IBM Plex Sans, and IBM Plex Mono) is served by Google Fonts, and—only if you activate a live Face AR Filter—the read-only MediaPipe WASM runtime and face landmarker model are fetched from jsDelivr and Google Cloud Storage. Those infrastructure providers may process standard technical HTTP request metadata (such as IP address and browser user-agent) required to deliver static files securely under their respective privacy policies.',
  },
  {
    number: '05',
    title: 'Downloads & Device Sharing',
    body: 'Exported PNG strips, Live GIFs, and 9:16 Story clips are generated on your device and saved wherever you choose. If you use your operating system’s native Share sheet, the exported file is passed directly to the destination app you select.',
  },
  {
    number: '06',
    title: 'Contact Form, Direct Email & Policy Updates',
    body: `If you send a note through our Contact form or email us directly at ${STUDIO_CONTACT_EMAIL}, your message (and optional name/reply email) is forwarded to our studio inbox via FormSubmit solely so we can read and reply to you. We never sell or share contact messages. We may update this Privacy Policy as KOMA Booth evolves; the latest effective date always appears at the top of this page.`,
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    number: '01',
    title: 'Acceptance of Terms',
    body: 'By accessing or using KOMA Booth, you agree to these Terms of Service. If you do not agree with any part of these terms, please discontinue use of the site.',
  },
  {
    number: '02',
    title: 'Ownership of Your Photos & Exports',
    body: 'You retain 100% ownership and all rights to the photographs, strips, GIFs, and video clips you create with KOMA Booth. Because KOMA Booth does not upload, back up, or store your media on any server, you are solely responsible for downloading and keeping copies of your work before refreshing or closing your browser tab.',
  },
  {
    number: '03',
    title: 'Acceptable Use',
    body: 'KOMA Booth is provided free for personal, creative, and social use. You agree not to capture, alter, or share photos of others without their consent, use the service for unlawful or abusive purposes, or attempt to disrupt, reverse-abuse, or interfere with the hosted site.',
  },
  {
    number: '04',
    title: 'KOMA Booth Designs & Intellectual Property',
    body: 'The KOMA Booth name, interface design, custom seasonal frame illustrations, vector stickers, face filter artwork, and source code remain the intellectual property of KOMA Booth. You are warmly encouraged to download, print, and share your finished photocards online, provided you do not extract or redistribute the underlying template artwork or site assets standalone.',
  },
  {
    number: '05',
    title: 'Availability & Browser Compatibility',
    body: 'KOMA Booth is provided on an “as is” and “as available” basis without warranties of any kind. Camera resolution, audio playback, real-time face tracking speed, 9:16 video recording (MediaRecorder), and native Share sheet availability depend on your browser, operating system, and device hardware.',
  },
  {
    number: '06',
    title: 'Limitation of Liability',
    body: 'To the fullest extent permitted by applicable law, KOMA Booth is not liable for any indirect, incidental, or consequential damages—including unsaved sessions lost on tab refresh, browser crashes, device compatibility limitations, or third-party sharing outcomes.',
  },
  {
    number: '07',
    title: 'Changes & Contact',
    body: `We may revise these Terms of Service occasionally by updating the effective date above. Continued use after an update takes effect constitutes acceptance of the revised terms. For questions, feedback, or event collaborations, email us at ${STUDIO_CONTACT_EMAIL}.`,
  },
];
