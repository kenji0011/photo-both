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
  'whats-new': {
    id: 'whats-new',
    label: "What's New",
    shortLabel: "What's New",
    hash: '#/whats-new',
    eyebrow: 'STUDIO UPDATES · 03',
    titlePrefix: "What's",
    titleItalic: 'New.',
    subtitle:
      'See the newest photocards, filters, and booth upgrades — plus a preview of what you can try in your next photo session.',
    group: 'studio',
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
      'The craft, street-booth heritage, and local-first philosophy behind KOMA Booth.',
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

export {
  FOOTER_LINK_GROUPS,
  INFO_PAGE_ORDER,
  getInfoPageHash,
  parseInfoPageHash,
} from './infoPageRoutes';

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
    title: 'Face soft, even light',
    body: 'Sit facing a window, or tap Lighting in the camera toolbar to switch your screen into Softbox white or Warm glow fill.',
  },
  {
    number: '02',
    title: 'Frame for your chosen cut',
    body: 'Leave a little space above your head so 4:3, 4:5, and 1:1 frames crop cleanly. Tap Mirror anytime to un-flip text on shirts.',
  },
  {
    number: '03',
    title: 'Match timer to your crowd',
    body: 'Use 3s for solo snaps, 5s for group poses, or Manual (Space on desktop). Blink on one shot? Tap that frame to retake just that pose.',
  },
  {
    number: '04',
    title: 'Move naturally for Live Photo',
    body: 'Live Photo captures the 1.5 seconds right before each snap—start smiling or waving near the end of the countdown for lively GIFs and Stories.',
  },
  {
    number: '05',
    title: 'Try live face filters with friends',
    body: 'Tap the face-filter icon to add live props onto up to 4 faces at once—including Puppy, Kitty, Shades, and Angel—baked into stills and Live clips.',
  },
  {
    number: '06',
    title: 'Fine-tune stickers like a pro',
    body: 'Hold and drag any of the 70 stickers onto your card. Pinch and twist with two fingers on mobile, or pull the corner handle on desktop.',
  },
  {
    number: '07',
    title: 'Shoot anywhere—or upload photos',
    body: 'No webcam handy? Tap Upload (or drag images onto the desktop viewfinder) to turn gallery snapshots into any KOMA photocard.',
  },
  {
    number: '08',
    title: 'Shoot together in Duo Booth',
    body: 'Pair two phones or laptops with a 6-character code or invite link—take turns or pose split-frame onto one shared photocard.',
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
    title: 'Choose your photocard',
    summary: 'Pick your cardstock edition and layout cut before stepping up.',
    bullets: [
      '9 Studio Classics and 10 Collector & Seasonal Editions (Cinema Ticket, Midnight Film, Café Memo, Love Letter, Silver Y2K, Daily Press, and all 4 seasons).',
      '5 layouts: 4-Cut (1×4), 3-Cut (1×3), 6-Cut (2×3), 2×2 Grid, or Single Polaroid.',
      'Turn on live camera preview to test framing inside your card before shooting.',
    ],
  },
  {
    step: '02',
    badge: 'SHOOT',
    title: 'Pose, filter & capture',
    summary: 'Set your lighting, film look, and timer, then press the red shutter.',
    bullets: [
      'Preview 15 film looks live, pick a 3s, 5s, 10s, or Manual timer, and toggle Live Photo for a 1.5s motion clip.',
      'Switch Screen Lighting (Studio, Softbox, Warm, Darkroom), add live Face Filters, flip cameras, or Upload gallery photos.',
      'Tap any captured frame in your strip to retake just that single pose.',
    ],
  },
  {
    step: '03',
    badge: 'PRINT',
    title: 'Customize at the print desk',
    summary: 'Add stickers, notes, dates, and finishing touches on your print.',
    bullets: [
      'Drag any of 70 stickers onto your card—pinch & twist on mobile, or pull the corner handle on desktop.',
      'Add a short footer note, toggle quartz date stamps, grain, or dust, and drag photos to reorder.',
      'Switch cardstock themes or film looks anytime—even after shooting.',
    ],
  },
  {
    step: '04',
    badge: 'DUO BOOTH',
    title: 'Shoot together across two devices',
    summary: 'Pair two phones or laptops with a 6-character code or invite link.',
    bullets: [
      'Host picks the card layout and how photos share the strip (turns, columns, rows, or side-by-side Polaroid).',
      'Watch for the “Your turn” cue—each person uses their own timer, face filter, and retakes while seeing their friend live.',
      'Every photo and Live Photo clip syncs onto both devices automatically.',
    ],
  },
  {
    step: '05',
    badge: 'SAVE',
    title: 'Export & share locally',
    summary: 'Everything saves straight on your device—free and watermark-free.',
    bullets: [
      'Download PNG for a crisp, print-ready photocard.',
      'Use Share on mobile to save straight to Photos or send to friends in one tap.',
      'Export a looping Live GIF or 9:16 Story video ready for Instagram Reels and TikTok.',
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
      'In Japanese, koma (コマ) means a single exposed frame on a roll of 35mm film. Before infinite camera rolls, every frame mattered—you paused, smiled, waited for the click, and kept what developed.',
    ],
  },
  {
    index: '02',
    title: 'From street-corner curtains to your screen',
    paragraphs: [
      'From 1925 New York Photomaton booths to 1990s Tokyo print-clubs and modern Seoul 4-cut studios, a short countdown and a crisp paper border have always brought out our most candid expressions.',
    ],
  },
  {
    index: '03',
    title: 'Crafted locally, privately by design',
    paragraphs: [
      'No accounts, no watermarks, and no cloud uploads. Your camera feed, live face filters, stickers, and exported strips stay strictly on your device—so your candid moments belong only to you.',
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
    title: 'General feedback',
    detail: 'Share what you loved, what felt clunky, or what would make your next photo session smoother.',
  },
  {
    id: 'Frame Idea',
    label: 'Frame Idea',
    title: 'Frame & sticker ideas',
    detail: 'Suggest seasonal themes, collector ticket stubs, film stocks, face filters, or new sticker packs.',
  },
  {
    id: 'Bug Report',
    label: 'Bug Report',
    title: 'Bug reports & device help',
    detail: 'Spotted a camera, audio, or export quirk? Include your device model and browser so we can fix it fast.',
  },
  {
    id: 'Collaboration',
    label: 'Collaboration',
    title: 'Events & collaborations',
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
    title: 'The short version',
    body: 'KOMA Booth runs 100% locally inside your web browser. Your live camera feed, captured photos, uploaded gallery images, face landmarks, captions, stickers, and exported files are processed strictly on your device and are never uploaded to our servers. We do not require accounts, do not store photos, and do not sell or share personal data.',
  },
  {
    number: '02',
    title: 'Camera access, Duo Booth & face tracking',
    body: 'When you allow camera access, your browser MediaDevices (getUserMedia) stream is used solely to display the live viewfinder preview and capture frames into temporary in-memory HTML5 Canvas buffers. If you start or join a Duo Booth session with an invite code, video and captured frames travel directly peer-to-peer between the two invited browsers over encrypted WebRTC—neither your live video nor your finished photos are ever stored on our servers. If you enable a live Face AR Filter, on-device face landmark tracking (MediaPipe FaceLandmarker) runs locally in WebAssembly/WebGL on your device. Leaving the camera view immediately stops all camera tracks, and refreshing or closing your tab clears temporary session images from memory. Images added via Upload Photos follow the exact same local-only workflow.',
  },
  {
    number: '03',
    title: 'No cookies, ads, or tracking scripts',
    body: 'KOMA Booth does not place advertising cookies, run third-party behavioral analytics, or build user profiles, and does not write your photos or personal identifiers to browser storage.',
  },
  {
    number: '04',
    title: 'Static hosting, typography & on-demand ML assets',
    body: 'Static application files are delivered over HTTPS via Vercel, editorial typography (Newsreader, IBM Plex Sans, and IBM Plex Mono) is served by Google Fonts, and—only if you activate a live Face AR Filter—the read-only MediaPipe WASM runtime and face landmarker model are fetched from jsDelivr and Google Cloud Storage. Those infrastructure providers may process standard technical HTTP request metadata (such as IP address and browser user-agent) required to deliver static files securely under their respective privacy policies.',
  },
  {
    number: '05',
    title: 'Downloads & device sharing',
    body: 'Exported PNG strips, Live GIFs, and 9:16 Story clips are generated on your device and saved wherever you choose. If you use your operating system’s native Share sheet, the exported file is passed directly to the destination app you select.',
  },
  {
    number: '06',
    title: 'Contact form, direct email & policy updates',
    body: `If you send a note through our Contact form or email us directly at ${STUDIO_CONTACT_EMAIL}, your message (and optional name/reply email) is forwarded to our studio inbox via FormSubmit solely so we can read and reply to you. We never sell or share contact messages. We may update this Privacy Policy as KOMA Booth evolves; the latest effective date always appears at the top of this page.`,
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    number: '01',
    title: 'Acceptance of terms',
    body: 'By accessing or using KOMA Booth, you agree to these Terms of Service. If you do not agree with any part of these terms, please discontinue use of the site.',
  },
  {
    number: '02',
    title: 'Ownership of your photos & exports',
    body: 'You retain 100% ownership and all rights to the photographs, strips, GIFs, and video clips you create with KOMA Booth. Because KOMA Booth does not upload, back up, or store your media on any server, you are solely responsible for downloading and keeping copies of your work before refreshing or closing your browser tab.',
  },
  {
    number: '03',
    title: 'Acceptable use',
    body: 'KOMA Booth is provided free for personal, creative, and social use. You agree not to capture, alter, or share photos of others without their consent, use the service for unlawful or abusive purposes, or attempt to disrupt, reverse-abuse, or interfere with the hosted site.',
  },
  {
    number: '04',
    title: 'KOMA Booth designs & intellectual property',
    body: 'The KOMA Booth name, interface design, custom seasonal frame illustrations, vector stickers, face filter artwork, and source code remain the intellectual property of KOMA Booth. You are warmly encouraged to download, print, and share your finished photocards online, provided you do not extract or redistribute the underlying template artwork or site assets standalone.',
  },
  {
    number: '05',
    title: 'Availability & browser compatibility',
    body: 'KOMA Booth is provided on an “as is” and “as available” basis without warranties of any kind. Camera resolution, audio playback, real-time face tracking speed, 9:16 video recording (MediaRecorder), and native Share sheet availability depend on your browser, operating system, and device hardware.',
  },
  {
    number: '06',
    title: 'Limitation of liability',
    body: 'To the fullest extent permitted by applicable law, KOMA Booth is not liable for any indirect, incidental, or consequential damages—including unsaved sessions lost on tab refresh, browser crashes, device compatibility limitations, or third-party sharing outcomes.',
  },
  {
    number: '07',
    title: 'Changes & contact',
    body: `We may revise these Terms of Service occasionally by updating the effective date above. Continued use after an update takes effect constitutes acceptance of the revised terms. For questions, feedback, or event collaborations, email us at ${STUDIO_CONTACT_EMAIL}.`,
  },
];
