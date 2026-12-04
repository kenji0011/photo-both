import type { StickerCategoryId, StickerId } from '../types/booth';

export interface StickerPreset {
  id: StickerId;
  label: string;
  description: string;
  category: Exclude<StickerCategoryId, 'all'>;
  /** Default render diameter in full-resolution print canvas px (at scale = 1) */
  baseSize: number;
  /** Single-source inner SVG markup authored in `-50 -50 100 100` coordinate space */
  svgInner: string;
}

export interface StickerCategoryMeta {
  id: StickerCategoryId;
  label: string;
}

export const STICKER_CATEGORIES: StickerCategoryMeta[] = [
  { id: 'all', label: 'All' },
  { id: 'cute', label: 'Cute' },
  { id: 'love', label: 'Love' },
  { id: 'props', label: 'Props' },
  { id: 'nature', label: 'Nature' },
  { id: 'retro', label: 'Retro' },
  { id: 'fun', label: 'Food & Fun' },
  { id: 'seasonal', label: 'Seasonal' },
];

export const STICKERS: Record<StickerId, StickerPreset> = {
  /* ===================== CUTE & COQUETTE (10) ===================== */
  'ribbon-bow': {
    id: 'ribbon-bow',
    label: 'Bow',
    description: 'Minimalist coquette satin ribbon bow',
    category: 'cute',
    baseSize: 108,
    svgInner: `
      <path d="M-4 4 Q-18 22 -26 36 L-14 34 Q-8 20 0 8 Z" fill="#DA6D85" stroke="#7A2A3D" stroke-width="2.4"/>
      <path d="M4 4 Q18 22 26 36 L14 34 Q8 20 0 8 Z" fill="#DA6D85" stroke="#7A2A3D" stroke-width="2.4"/>
      <path d="M0 0 C-18 -32,-48 -20,-40 4 C-34 18,-14 12,0 4 Z" fill="#DA6D85" stroke="#7A2A3D" stroke-width="2.4"/>
      <path d="M0 0 C18 -32,48 -20,40 4 C34 18,14 12,0 4 Z" fill="#DA6D85" stroke="#7A2A3D" stroke-width="2.4"/>
      <circle cx="0" cy="2" r="8.5" fill="#E88DA1" stroke="#7A2A3D" stroke-width="2.4"/>
    `,
  },
  'cherry-pair': {
    id: 'cherry-pair',
    label: 'Cherries',
    description: 'Glossy twin ruby cherries with stems',
    category: 'cute',
    baseSize: 96,
    svgInner: `
      <path d="M-18 14 C-14 -14,2 -32,12 -36 C6 -16,12 -2,18 14" fill="none" stroke="#4D7844" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M10 -34 C24 -38,34 -26,24 -16 C16 -14,10 -22,10 -34 Z" fill="#639856" stroke="#36592F" stroke-width="2"/>
      <circle cx="-18" cy="20" r="17" fill="#C92A37" stroke="#6E121B" stroke-width="2.2"/>
      <circle cx="17" cy="23" r="16.5" fill="#DC3644" stroke="#6E121B" stroke-width="2.2"/>
      <ellipse cx="-24" cy="14" rx="4" ry="6.5" fill="#FAF9F6" opacity="0.55" transform="rotate(-22 -24 14)"/>
      <ellipse cx="11" cy="17" rx="3.8" ry="6" fill="#FAF9F6" opacity="0.55" transform="rotate(-22 11 17)"/>
    `,
  },
  'angel-halo': {
    id: 'angel-halo',
    label: 'Halo',
    description: 'Floating golden halo—drag right above heads!',
    category: 'cute',
    baseSize: 122,
    svgInner: `
      <ellipse cx="0" cy="0" rx="40" ry="14" fill="none" stroke="#FAF2CC" stroke-width="11" opacity="0.55"/>
      <ellipse cx="0" cy="0" rx="40" ry="14" fill="none" stroke="#E8B944" stroke-width="6.5"/>
      <ellipse cx="0" cy="-1.5" rx="36" ry="10.5" fill="none" stroke="#FFF7D6" stroke-width="1.8"/>
    `,
  },
  'angel-wings': {
    id: 'angel-wings',
    label: 'Wings',
    description: 'Delicate pair of ivory angel wings',
    category: 'cute',
    baseSize: 136,
    svgInner: `
      <path d="M-4 6 C-16 -24,-46 -28,-44 -6 C-42 6,-30 6,-24 4 C-36 14,-28 24,-16 18 C-24 26,-12 30,-4 16 Z" fill="#FAF8F2" stroke="#9C9589" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M4 6 C16 -24,46 -28,44 -6 C42 6,30 6,24 4 C36 14,28 24,16 18 C24 26,12 30,4 16 Z" fill="#FAF8F2" stroke="#9C9589" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M-12 2 C-22 -10,-32 -12,-35 -4 M12 2 C22 -10,32 -12,35 -4" fill="none" stroke="#D6D0C4" stroke-width="1.8" stroke-linecap="round"/>
    `,
  },
  'pink-bear': {
    id: 'pink-bear',
    label: 'Teddy',
    description: 'Cozy butterscotch teddy bear face',
    category: 'cute',
    baseSize: 102,
    svgInner: `
      <circle cx="-27" cy="-24" r="14" fill="#C9986B" stroke="#6B4728" stroke-width="2.4"/>
      <circle cx="27" cy="-24" r="14" fill="#C9986B" stroke="#6B4728" stroke-width="2.4"/>
      <circle cx="-27" cy="-24" r="7" fill="#E8C2A0"/>
      <circle cx="27" cy="-24" r="7" fill="#E8C2A0"/>
      <ellipse cx="0" cy="4" rx="36" ry="33" fill="#D4A373" stroke="#6B4728" stroke-width="2.4"/>
      <ellipse cx="0" cy="14" rx="16" ry="12" fill="#F5E4D0"/>
      <ellipse cx="-21" cy="11" rx="6" ry="3.8" fill="#E58B94" opacity="0.6"/>
      <ellipse cx="21" cy="11" rx="6" ry="3.8" fill="#E58B94" opacity="0.6"/>
      <circle cx="-13" cy="-2" r="3.6" fill="#2A1C12"/>
      <circle cx="13" cy="-2" r="3.6" fill="#2A1C12"/>
      <ellipse cx="0" cy="9" rx="5.5" ry="3.8" fill="#4A2E1B"/>
      <path d="M-6 17 Q0 22 6 17" fill="none" stroke="#4A2E1B" stroke-width="2.2" stroke-linecap="round"/>
    `,
  },
  'kitty-face': {
    id: 'kitty-face',
    label: 'Kitty',
    description: 'Minimalist cream kitten with pink ears',
    category: 'cute',
    baseSize: 102,
    svgInner: `
      <path d="M-32 -8 L-34 -38 L-10 -24 Z" fill="#FAF8F2" stroke="#3D3732" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M32 -8 L34 -38 L10 -24 Z" fill="#FAF8F2" stroke="#3D3732" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-28 -14 L-29 -30 L-16 -22 Z" fill="#F2B1C0"/>
      <path d="M28 -14 L29 -30 L16 -22 Z" fill="#F2B1C0"/>
      <ellipse cx="0" cy="6" rx="36" ry="30" fill="#FAF8F2" stroke="#3D3732" stroke-width="2.4"/>
      <circle cx="-14" cy="3" r="3.5" fill="#181715"/>
      <circle cx="14" cy="3" r="3.5" fill="#181715"/>
      <ellipse cx="-22" cy="12" rx="5.5" ry="3.4" fill="#F09CB0" opacity="0.65"/>
      <ellipse cx="22" cy="12" rx="5.5" ry="3.4" fill="#F09CB0" opacity="0.65"/>
      <polygon points="0,12 -4,8 4,8" fill="#E67A92"/>
      <path d="M-7 16 Q-3.5 20 0 16 Q3.5 20 7 16" fill="none" stroke="#3D3732" stroke-width="2" stroke-linecap="round"/>
      <path d="M-43 5 L-28 8 M-43 14 L-28 13 M43 5 L28 8 M43 14 L28 13" stroke="#3D3732" stroke-width="1.8" stroke-linecap="round"/>
    `,
  },
  'bunny-ears': {
    id: 'bunny-ears',
    label: 'Bunny',
    description: 'Tall blush bunny ears—drag onto heads!',
    category: 'cute',
    baseSize: 120,
    svgInner: `
      <g transform="rotate(-12 -16 14)">
        <ellipse cx="-16" cy="-12" rx="12" ry="33" fill="#FAF8F2" stroke="#575049" stroke-width="2.4"/>
        <ellipse cx="-16" cy="-10" rx="6" ry="23" fill="#F4B8C7"/>
      </g>
      <g transform="rotate(14 16 14)">
        <ellipse cx="16" cy="-12" rx="12" ry="33" fill="#FAF8F2" stroke="#575049" stroke-width="2.4"/>
        <ellipse cx="16" cy="-10" rx="6" ry="23" fill="#F4B8C7"/>
      </g>
    `,
  },
  'cloud-smile': {
    id: 'cloud-smile',
    label: 'Cloud',
    description: 'Dreamy puffy studio cloud with smile',
    category: 'cute',
    baseSize: 112,
    svgInner: `
      <path d="M-28 22 H28 C39 22,45 14,44 5 C43 -4,35 -9,26 -8 C24 -22,12 -30,-2 -28 C-14 -26,-22 -18,-24 -7 C-35 -7,-44 0,-43 10 C-42 18,-36 22,-28 22 Z" fill="#F6F8FB" stroke="#6B7D91" stroke-width="2.4"/>
      <circle cx="-11" cy="2" r="2.8" fill="#3B4959"/>
      <circle cx="11" cy="2" r="2.8" fill="#3B4959"/>
      <path d="M-5 8 Q0 13 5 8" fill="none" stroke="#3B4959" stroke-width="2.1" stroke-linecap="round"/>
      <ellipse cx="-19" cy="8" rx="4.5" ry="2.6" fill="#F09CB0" opacity="0.6"/>
      <ellipse cx="19" cy="8" rx="4.5" ry="2.6" fill="#F09CB0" opacity="0.6"/>
    `,
  },
  'pearl-bow': {
    id: 'pearl-bow',
    label: 'Pearl Bow',
    description: 'Cream satin ribbon with pearl charm',
    category: 'cute',
    baseSize: 108,
    svgInner: `
      <path d="M-3 4 Q-16 22 -24 37 L-12 34 Q-6 20 0 8 Z" fill="#F4ECE0" stroke="#9A8975" stroke-width="2.2"/>
      <path d="M3 4 Q16 22 24 37 L12 34 Q6 20 0 8 Z" fill="#F4ECE0" stroke="#9A8975" stroke-width="2.2"/>
      <path d="M0 0 C-18 -30,-46 -18,-38 5 C-32 18,-14 12,0 4 Z" fill="#FAF6EE" stroke="#9A8975" stroke-width="2.2"/>
      <path d="M0 0 C18 -30,46 -18,38 5 C32 18,14 12,0 4 Z" fill="#FAF6EE" stroke="#9A8975" stroke-width="2.2"/>
      <circle cx="0" cy="2" r="8" fill="#FFFDF8" stroke="#9A8975" stroke-width="2.2"/>
      <circle cx="-2.5" cy="-0.5" r="2.4" fill="#FFFFFF"/>
    `,
  },
  'crown-mini': {
    id: 'crown-mini',
    label: 'Crown',
    description: 'Golden princess crown—drag onto heads!',
    category: 'cute',
    baseSize: 106,
    svgInner: `
      <path d="M-36 22 L-40 -14 L-18 4 L0 -24 L18 4 L40 -14 L36 22 Z" fill="#E8BE4A" stroke="#7A5B14" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="-36" y="20" width="72" height="10" rx="4" fill="#D9A832" stroke="#7A5B14" stroke-width="2.2"/>
      <circle cx="-40" cy="-17" r="4.5" fill="#FAF3D7" stroke="#7A5B14" stroke-width="1.8"/>
      <circle cx="0" cy="-27" r="5.5" fill="#D9381E" stroke="#7A5B14" stroke-width="1.8"/>
      <circle cx="40" cy="-17" r="4.5" fill="#FAF3D7" stroke="#7A5B14" stroke-width="1.8"/>
    `,
  },

  /* ===================== LOVE & SPARKLES (10) ===================== */
  'sparkle-star': {
    id: 'sparkle-star',
    label: 'Sparkle',
    description: 'Four-point vermilion & gold editorial sparkle',
    category: 'love',
    baseSize: 92,
    svgInner: `
      <path d="M-6 -36 L4 -12 L28 -2 L4 8 L-6 32 L-16 8 L-40 -2 L-16 -12 Z" fill="#E8C05A"/>
      <path d="M24 -38 L29 -27 L40 -22 L29 -17 L24 -6 L19 -17 L8 -22 L19 -27 Z" fill="#D9381E"/>
      <path d="M22 13 L25.5 20.5 L33 24 L25.5 27.5 L22 35 L18.5 27.5 L11 24 L18.5 20.5 Z" fill="#FAF9F6" stroke="#181715" stroke-width="1.2"/>
    `,
  },
  'heart-sketch': {
    id: 'heart-sketch',
    label: 'Heart',
    description: 'Hand-drawn crimson editorial heart sticker',
    category: 'love',
    baseSize: 88,
    svgInner: `
      <path d="M0 34 C-44 8,-46 -28,-20 -32 C-6 -34,0 -18,0 -14 C0 -18,6 -34,20 -32 C46 -28,44 8,0 34 Z" fill="#D9381E" stroke="#FAF9F6" stroke-width="3"/>
    `,
  },
  'kiss-mark': {
    id: 'kiss-mark',
    label: 'Kiss',
    description: 'Vintage cherry-red lipstick mark',
    category: 'love',
    baseSize: 96,
    svgInner: `
      <path d="M-36 2 Q-18 -22 0 -9 Q18 -22 36 2 Q14 -4 0 1 Q-14 -4 -36 2 Z" fill="#C42E3B"/>
      <path d="M-32 6 Q0 2 32 6 Q16 28 0 26 Q-16 28 -32 6 Z" fill="#C42E3B"/>
    `,
  },
  'double-hearts': {
    id: 'double-hearts',
    label: 'Twin Hearts',
    description: 'Floating rose & blush twin hearts',
    category: 'love',
    baseSize: 100,
    svgInner: `
      <g transform="translate(-14, 6) rotate(-14) scale(0.74)">
        <path d="M0 32 C-38 8,-40 -24,-18 -28 C-5 -30,0 -15,0 -12 C0 -15,5 -30,18 -28 C40 -24,38 8,0 32 Z" fill="#E86A82" stroke="#FAF9F6" stroke-width="3.2"/>
      </g>
      <g transform="translate(18, -12) rotate(14) scale(0.56)">
        <path d="M0 32 C-38 8,-40 -24,-18 -28 C-5 -30,0 -15,0 -12 C0 -15,5 -30,18 -28 C40 -24,38 8,0 32 Z" fill="#F4A8B8" stroke="#FAF9F6" stroke-width="3.6"/>
      </g>
    `,
  },
  'pixel-heart': {
    id: 'pixel-heart',
    label: 'Pixel Heart',
    description: 'Retro 8-bit arcade crimson heart',
    category: 'love',
    baseSize: 90,
    svgInner: `
      <path d="M-28 -26 H-12 V-18 H-4 V-10 H4 V-18 H12 V-26 H28 V-18 H36 V6 H28 V14 H20 V22 H12 V30 H4 V38 H-4 V30 H-12 V22 H-20 V14 H-28 V6 H-36 V-18 H-28 Z" fill="#D9381E" stroke="#181715" stroke-width="2.4"/>
      <rect x="-24" y="-14" width="8" height="8" fill="#FAF9F6" opacity="0.8"/>
      <rect x="-24" y="-6" width="8" height="8" fill="#FAF9F6" opacity="0.45"/>
    `,
  },
  'heart-envelope': {
    id: 'heart-envelope',
    label: 'Love Letter',
    description: 'Archival cream envelope with red wax heart',
    category: 'love',
    baseSize: 108,
    svgInner: `
      <g transform="rotate(-6)">
        <rect x="-40" y="-26" width="80" height="52" rx="6" fill="#FAF5EB" stroke="#47413A" stroke-width="2.4"/>
        <path d="M-38 -24 L0 6 L38 -24" fill="none" stroke="#47413A" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-38 24 L-12 0 M38 24 L12 0" stroke="#C5BCAD" stroke-width="2"/>
        <path d="M0 14 C-14 4,-14 -8,-6 -9 C-2 -10,0 -5,0 -3 C0 -5,2 -10,6 -9 C14 -8,14 4,0 14 Z" fill="#D9381E"/>
      </g>
    `,
  },
  'cupid-arrow': {
    id: 'cupid-arrow',
    label: 'Cupid',
    description: 'Crimson heart struck by a gold arrow',
    category: 'love',
    baseSize: 108,
    svgInner: `
      <line x1="-42" y1="26" x2="36" y2="-28" stroke="#C9962D" stroke-width="3.6" stroke-linecap="round"/>
      <polygon points="42,-32 25,-29 33,-16" fill="#C9962D"/>
      <path d="M-44 27 L-34 14 M-40 31 L-28 21" stroke="#C9962D" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M0 28 C-34 6,-36 -22,-15 -26 C-4 -28,0 -14,0 -11 C0 -14,4 -28,15 -26 C36 -22,34 6,0 28 Z" fill="#D9381E" stroke="#FAF9F6" stroke-width="2.5"/>
    `,
  },
  'gold-star': {
    id: 'gold-star',
    label: 'Gold Star',
    description: 'Chunky matte-gold collectible star sticker',
    category: 'love',
    baseSize: 92,
    svgInner: `
      <polygon points="0,-40 12,-14 40,-10 19,10 24,38 0,24 -24,38 -19,10 -40,-10 -12,-14" fill="#E8BE4A" stroke="#856314" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="0,-24 6,-10 20,-8 10,2 12,16 0,9 -12,16 -10,2 -20,-8 -6,-10" fill="#F8DD82" opacity="0.7"/>
    `,
  },
  'shooting-star': {
    id: 'shooting-star',
    label: 'Comet',
    description: 'Golden shooting star with pastel tail',
    category: 'love',
    baseSize: 118,
    svgInner: `
      <path d="M-44 18 Q-12 20 12 -4" fill="none" stroke="#E8C05A" stroke-width="5" stroke-linecap="round" opacity="0.55"/>
      <path d="M-38 28 Q-8 26 16 2" fill="none" stroke="#E57A66" stroke-width="3.5" stroke-linecap="round" opacity="0.65"/>
      <path d="M-42 6 Q-14 10 10 -10" fill="none" stroke="#FAF4E0" stroke-width="3" stroke-linecap="round"/>
      <polygon points="18,-32 24,-14 42,-12 28,-1 32,17 18,7 4,17 8,-1 -6,-12 12,-14" fill="#F0C64E" stroke="#7A5B14" stroke-width="2.2" stroke-linejoin="round"/>
    `,
  },
  'rainbow-arc': {
    id: 'rainbow-arc',
    label: 'Rainbow',
    description: 'Warm retro muted rainbow with twin clouds',
    category: 'love',
    baseSize: 116,
    svgInner: `
      <path d="M-36 22 A36 36 0 0 1 36 22" fill="none" stroke="#D94E3B" stroke-width="8" stroke-linecap="round"/>
      <path d="M-28 22 A28 28 0 0 1 28 22" fill="none" stroke="#EAB84A" stroke-width="8" stroke-linecap="round"/>
      <path d="M-20 22 A20 20 0 0 1 20 22" fill="none" stroke="#78A88C" stroke-width="8" stroke-linecap="round"/>
      <path d="M-12 22 A12 12 0 0 1 12 22" fill="none" stroke="#6E94B8" stroke-width="7" stroke-linecap="round"/>
      <circle cx="-34" cy="24" r="10" fill="#FAF8F2" stroke="#9C9589" stroke-width="1.8"/>
      <circle cx="34" cy="24" r="10" fill="#FAF8F2" stroke="#9C9589" stroke-width="1.8"/>
    `,
  },

  /* ===================== PROPS & FACES (10) ===================== */
  'retro-shades': {
    id: 'retro-shades',
    label: 'Shades',
    description: 'Retro dark sunglasses—drag onto faces!',
    category: 'props',
    baseSize: 132,
    svgInner: `
      <rect x="-46" y="-16" width="40" height="30" rx="10" fill="#181715" stroke="#F4F1EA" stroke-width="2.2"/>
      <rect x="6" y="-16" width="40" height="30" rx="10" fill="#181715" stroke="#F4F1EA" stroke-width="2.2"/>
      <path d="M-6 -6 Q0 -11 6 -6" fill="none" stroke="#181715" stroke-width="4"/>
      <line x1="-36" y1="-6" x2="-26" y2="4" stroke="rgba(244,241,234,0.55)" stroke-width="2.4"/>
      <line x1="16" y1="-6" x2="26" y2="4" stroke="rgba(244,241,234,0.55)" stroke-width="2.4"/>
    `,
  },
  'heart-glasses': {
    id: 'heart-glasses',
    label: 'Heart Shades',
    description: 'Rose-tinted heart sunglasses for portraits',
    category: 'props',
    baseSize: 132,
    svgInner: `
      <path d="M-24 18 C-46 4,-48 -18,-34 -20 C-26 -21,-24 -12,-24 -10 C-24 -12,-22 -21,-14 -20 C-2 -18,-4 4,-24 18 Z" fill="#D9455F" stroke="#FAF9F6" stroke-width="2.8"/>
      <path d="M24 18 C4 4,2 -18,14 -20 C22 -21,24 -12,24 -10 C24 -12,26 -21,34 -20 C48 -18,46 4,24 18 Z" fill="#D9455F" stroke="#FAF9F6" stroke-width="2.8"/>
      <path d="M-7 -8 Q0 -13 7 -8" fill="none" stroke="#E5BE5C" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M-36 -8 L-30 -2 M12 -8 L18 -2" stroke="#FAF9F6" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
    `,
  },
  'star-glasses': {
    id: 'star-glasses',
    label: 'Star Shades',
    description: 'Y2K gold star-shaped party glasses',
    category: 'props',
    baseSize: 134,
    svgInner: `
      <g transform="translate(-25, 0) scale(0.54)">
        <polygon points="0,-38 11,-13 38,-9 18,10 23,36 0,23 -23,36 -18,10 -38,-9 -11,-13" fill="#E8B842" stroke="#6E4E0D" stroke-width="4" stroke-linejoin="round"/>
      </g>
      <g transform="translate(25, 0) scale(0.54)">
        <polygon points="0,-38 11,-13 38,-9 18,10 23,36 0,23 -23,36 -18,10 -38,-9 -11,-13" fill="#E8B842" stroke="#6E4E0D" stroke-width="4" stroke-linejoin="round"/>
      </g>
      <path d="M-8 -4 Q0 -10 8 -4" fill="none" stroke="#6E4E0D" stroke-width="3.2" stroke-linecap="round"/>
    `,
  },
  'cat-ears-prop': {
    id: 'cat-ears-prop',
    label: 'Cat Ears',
    description: 'Playful black cat-ear headband prop',
    category: 'props',
    baseSize: 134,
    svgInner: `
      <path d="M-34 22 C-34 -8,34 -8,34 22" fill="none" stroke="#181715" stroke-width="5" stroke-linecap="round"/>
      <path d="M-34 6 L-36 -30 L-10 -8 Z" fill="#181715" stroke="#FAF9F6" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M34 6 L36 -30 L10 -8 Z" fill="#181715" stroke="#FAF9F6" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-29 0 L-30 -20 L-16 -7 Z" fill="#E88DA1"/>
      <path d="M29 0 L30 -20 L16 -7 Z" fill="#E88DA1"/>
    `,
  },
  'devil-horns': {
    id: 'devil-horns',
    label: 'Horns',
    description: 'Glossy crimson devil horns—drag onto heads!',
    category: 'props',
    baseSize: 124,
    svgInner: `
      <path d="M-14 22 C-36 18,-44 -6,-34 -32 C-24 -12,-14 -4,-4 12 Z" fill="#C9221E" stroke="#610C0A" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M14 22 C36 18,44 -6,34 -32 C24 -12,14 -4,4 12 Z" fill="#C9221E" stroke="#610C0A" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-32 -14 C-31 -4,-25 4,-18 9 M32 -14 C31 -4,25 4,18 9" fill="none" stroke="#F48A82" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    `,
  },
  'party-hat': {
    id: 'party-hat',
    label: 'Party Hat',
    description: 'Festive striped birthday cone hat',
    category: 'props',
    baseSize: 112,
    svgInner: `
      <polygon points="0,-34 -32,34 32,34" fill="#E05C52" stroke="#7A241E" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-12,-8 L12,-8 M-21,12 L21,12 M-28,26 L28,26" stroke="#F5D97E" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="0" cy="-36" r="8.5" fill="#F5D97E" stroke="#7A5B14" stroke-width="2"/>
    `,
  },
  'beret-hat': {
    id: 'beret-hat',
    label: 'Beret',
    description: 'Chic Parisian crimson studio beret',
    category: 'props',
    baseSize: 128,
    svgInner: `
      <path d="M0 -28 C4 -36,12 -36,12 -30" fill="none" stroke="#6E1820" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M-42 12 C-44 -16,-16 -28,8 -26 C32 -24,46 -8,40 12 C34 22,-34 22,-42 12 Z" fill="#A82430" stroke="#5A1018" stroke-width="2.4"/>
      <path d="M-34 16 Q0 24 34 16" fill="none" stroke="#5A1018" stroke-width="4" stroke-linecap="round"/>
    `,
  },
  headphones: {
    id: 'headphones',
    label: 'Headphones',
    description: 'Retro studio silver over-ear headphones',
    category: 'props',
    baseSize: 132,
    svgInner: `
      <path d="M-34 8 C-34 -34,34 -34,34 8" fill="none" stroke="#47443F" stroke-width="7" stroke-linecap="round"/>
      <path d="M-30 6 C-30 -28,30 -28,30 6" fill="none" stroke="#C8C2B8" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="-44" y="2" width="16" height="32" rx="7" fill="#23211E" stroke="#C8C2B8" stroke-width="2.2"/>
      <rect x="28" y="2" width="16" height="32" rx="7" fill="#23211E" stroke="#C8C2B8" stroke-width="2.2"/>
      <rect x="-40" y="8" width="5" height="20" rx="2.5" fill="#D9381E"/>
      <rect x="35" y="8" width="5" height="20" rx="2.5" fill="#D9381E"/>
    `,
  },
  'blush-stickers': {
    id: 'blush-stickers',
    label: 'Blush',
    description: 'Kawaii rosy cheek blush pair',
    category: 'props',
    baseSize: 120,
    svgInner: `
      <ellipse cx="-24" cy="0" rx="18" ry="11" fill="#F0889C" opacity="0.72"/>
      <ellipse cx="24" cy="0" rx="18" ry="11" fill="#F0889C" opacity="0.72"/>
      <path d="M-32 4 L-28 -4 M-24 4 L-20 -4 M-16 4 L-12 -4" stroke="#C94B66" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
      <path d="M16 4 L20 -4 M24 4 L28 -4 M32 4 L36 -4" stroke="#C94B66" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
    `,
  },
  'band-aid': {
    id: 'band-aid',
    label: 'Band-Aid',
    description: 'Cute pastel nose plaster sticker',
    category: 'props',
    baseSize: 108,
    svgInner: `
      <g transform="rotate(-12)">
        <rect x="-42" y="-16" width="84" height="32" rx="16" fill="#F2D4BA" stroke="#9C7152" stroke-width="2.2"/>
        <rect x="-14" y="-12" width="28" height="24" rx="4" fill="#FAF0E4" stroke="#C7A284" stroke-width="1.5"/>
        <circle cx="-26" cy="-5" r="2" fill="#B58969"/>
        <circle cx="-26" cy="5" r="2" fill="#B58969"/>
        <circle cx="26" cy="-5" r="2" fill="#B58969"/>
        <circle cx="26" cy="5" r="2" fill="#B58969"/>
      </g>
    `,
  },

  /* ===================== NATURE & SKY (10) ===================== */
  'daisy-bloom': {
    id: 'daisy-bloom',
    label: 'Daisy',
    description: 'Warm archival cream daisy blossom',
    category: 'nature',
    baseSize: 94,
    svgInner: `
      <g fill="#FAF9F6" stroke="rgba(24,23,21,0.22)" stroke-width="1.6">
        <ellipse cx="0" cy="-24" rx="10" ry="17"/>
        <ellipse cx="0" cy="-24" rx="10" ry="17" transform="rotate(45)"/>
        <ellipse cx="0" cy="-24" rx="10" ry="17" transform="rotate(90)"/>
        <ellipse cx="0" cy="-24" rx="10" ry="17" transform="rotate(135)"/>
        <ellipse cx="0" cy="-24" rx="10" ry="17" transform="rotate(180)"/>
        <ellipse cx="0" cy="-24" rx="10" ry="17" transform="rotate(225)"/>
        <ellipse cx="0" cy="-24" rx="10" ry="17" transform="rotate(270)"/>
        <ellipse cx="0" cy="-24" rx="10" ry="17" transform="rotate(315)"/>
      </g>
      <circle cx="0" cy="0" r="13" fill="#EAB73D"/>
    `,
  },
  butterfly: {
    id: 'butterfly',
    label: 'Butterfly',
    description: 'Delicate ink-blue editorial butterfly',
    category: 'nature',
    baseSize: 96,
    svgInner: `
      <path d="M0 -4 C-18 -42,-52 -26,-34 4 C-24 12,-8 6,0 2 Z" fill="#6A8EB8" stroke="#1E3148" stroke-width="2.2"/>
      <path d="M0 -4 C18 -42,52 -26,34 4 C24 12,8 6,0 2 Z" fill="#6A8EB8" stroke="#1E3148" stroke-width="2.2"/>
      <path d="M0 4 C-28 6,-34 34,-12 32 C-4 30,-2 16,0 10 Z" fill="#9BB8D9" stroke="#1E3148" stroke-width="2.2"/>
      <path d="M0 4 C28 6,34 34,12 32 C4 30,2 16,0 10 Z" fill="#9BB8D9" stroke="#1E3148" stroke-width="2.2"/>
      <ellipse cx="0" cy="4" rx="3.2" ry="18" fill="#1E3148"/>
    `,
  },
  'tulip-pink': {
    id: 'tulip-pink',
    label: 'Tulip',
    description: 'Blush spring tulip with sage leaves',
    category: 'nature',
    baseSize: 96,
    svgInner: `
      <line x1="0" y1="2" x2="0" y2="40" stroke="#53824C" stroke-width="4" stroke-linecap="round"/>
      <path d="M0 32 C-20 26,-28 10,-16 4 C-8 10,-4 22,0 32 Z" fill="#6C9E64" stroke="#3B6135" stroke-width="1.8"/>
      <path d="M0 34 C20 28,28 12,16 6 C8 12,4 24,0 34 Z" fill="#6C9E64" stroke="#3B6135" stroke-width="1.8"/>
      <path d="M0 8 C-24 8,-28 -18,-18 -36 C-8 -28,-4 -18,0 -38 C4 -18,8 -28,18 -36 C28 -18,24 8,0 8 Z" fill="#E87D96" stroke="#8C2E47" stroke-width="2.2" stroke-linejoin="round"/>
    `,
  },
  'clover-four': {
    id: 'clover-four',
    label: 'Clover',
    description: 'Lucky four-leaf botanical clover',
    category: 'nature',
    baseSize: 92,
    svgInner: `
      <path d="M0 4 C4 20,10 34,20 40" fill="none" stroke="#3E6E3B" stroke-width="3.6" stroke-linecap="round"/>
      <g fill="#64A35E" stroke="#2D542A" stroke-width="2">
        <path d="M0 0 C-18 -10,-18 -34,-2 -34 C4 -34,0 -20,0 -18 C0 -20,-4 -34,2 -34 C18 -34,18 -10,0 0 Z"/>
        <path d="M0 0 C-18 -10,-18 -34,-2 -34 C4 -34,0 -20,0 -18 C0 -20,-4 -34,2 -34 C18 -34,18 -10,0 0 Z" transform="rotate(90)"/>
        <path d="M0 0 C-18 -10,-18 -34,-2 -34 C4 -34,0 -20,0 -18 C0 -20,-4 -34,2 -34 C18 -34,18 -10,0 0 Z" transform="rotate(180)"/>
        <path d="M0 0 C-18 -10,-18 -34,-2 -34 C4 -34,0 -20,0 -18 C0 -20,-4 -34,2 -34 C18 -34,18 -10,0 0 Z" transform="rotate(270)"/>
      </g>
    `,
  },
  'sun-smile': {
    id: 'sun-smile',
    label: 'Sun',
    description: 'Warm golden sun with retro rays',
    category: 'nature',
    baseSize: 96,
    svgInner: `
      <g stroke="#E39D2E" stroke-width="4" stroke-linecap="round">
        <line x1="0" y1="-42" x2="0" y2="-30"/>
        <line x1="0" y1="30" x2="0" y2="42"/>
        <line x1="-42" y1="0" x2="-30" y2="0"/>
        <line x1="30" y1="0" x2="42" y2="0"/>
        <line x1="-30" y1="-30" x2="-21" y2="-21"/>
        <line x1="21" y1="21" x2="30" y2="30"/>
        <line x1="30" y1="-30" x2="21" y2="-21"/>
        <line x1="-21" y1="21" x2="-30" y2="30"/>
      </g>
      <circle cx="0" cy="0" r="22" fill="#F2C249" stroke="#B5791A" stroke-width="2.2"/>
      <circle cx="-7" cy="-3" r="2.4" fill="#6E440C"/>
      <circle cx="7" cy="-3" r="2.4" fill="#6E440C"/>
      <path d="M-5 5 Q0 10 5 5" fill="none" stroke="#6E440C" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  'crescent-moon': {
    id: 'crescent-moon',
    label: 'Moon',
    description: 'Champagne crescent moon & tiny star',
    category: 'nature',
    baseSize: 94,
    svgInner: `
      <path d="M12 -36 C-18 -34,-36 -10,-32 16 C-28 36,-4 44,18 36 C28 32,34 24,36 18 C16 24,-4 12,-4 -8 C-4 -20,4 -30,12 -36 Z" fill="#F2CE68" stroke="#8C6B18" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M24 -16 L27 -9 L34 -6 L27 -3 L24 4 L21 -3 L14 -6 L21 -9 Z" fill="#FAF6E6" stroke="#8C6B18" stroke-width="1.2"/>
    `,
  },
  'mushroom-red': {
    id: 'mushroom-red',
    label: 'Mushroom',
    description: 'Spotted forest toadstool illustration',
    category: 'nature',
    baseSize: 96,
    svgInner: `
      <path d="M-14 4 L-18 34 C-18 40,18 40,18 34 L14 4 Z" fill="#F5ECD8" stroke="#6E5B46" stroke-width="2.4"/>
      <path d="M-38 8 C-40 -26,-16 -38,0 -38 C16 -38,40 -26,38 8 C24 14,-24 14,-38 8 Z" fill="#CE3A2E" stroke="#6E1812" stroke-width="2.4"/>
      <circle cx="-16" cy="-14" r="6" fill="#FAF6EE"/>
      <circle cx="14" cy="-20" r="5" fill="#FAF6EE"/>
      <circle cx="4" cy="-2" r="5.5" fill="#FAF6EE"/>
      <circle cx="24" cy="-2" r="4" fill="#FAF6EE"/>
    `,
  },
  strawberry: {
    id: 'strawberry',
    label: 'Strawberry',
    description: 'Sweet ruby strawberry with tiny seeds',
    category: 'nature',
    baseSize: 92,
    svgInner: `
      <path d="M0 38 C-28 34,-34 -6,-20 -20 C-10 -28,10 -28,20 -20 C34 -6,28 34,0 38 Z" fill="#D93644" stroke="#751620" stroke-width="2.4"/>
      <path d="M-18 -18 L-6 -12 L0 -26 L6 -12 L18 -18 L10 -28 L-10 -28 Z" fill="#5D9654" stroke="#2F5928" stroke-width="2" stroke-linejoin="round"/>
      <line x1="0" y1="-26" x2="0" y2="-36" stroke="#2F5928" stroke-width="3" stroke-linecap="round"/>
      <g fill="#F8E2A8">
        <circle cx="-12" cy="-2" r="2"/>
        <circle cx="0" cy="4" r="2"/>
        <circle cx="12" cy="-2" r="2"/>
        <circle cx="-7" cy="16" r="2"/>
        <circle cx="8" cy="16" r="2"/>
        <circle cx="0" cy="27" r="1.8"/>
      </g>
    `,
  },
  'peach-fruit': {
    id: 'peach-fruit',
    label: 'Peach',
    description: 'Soft blush summer peach with leaf',
    category: 'nature',
    baseSize: 94,
    svgInner: `
      <path d="M2 -24 C14 -38,34 -34,26 -18 C18 -14,8 -16,2 -24 Z" fill="#639856" stroke="#34592C" stroke-width="2"/>
      <path d="M0 36 C-30 30,-38 -2,-20 -20 C-10 -28,-2 -22,0 -18 C2 -22,10 -28,20 -20 C38 -2,30 30,0 36 Z" fill="#F29E8A" stroke="#9C4738" stroke-width="2.4"/>
      <path d="M0 -18 C8 -6,8 18,0 35" fill="none" stroke="#CC6A58" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="-14" cy="-6" rx="5" ry="9" fill="#FCE0D5" opacity="0.55" transform="rotate(-18 -14 -6)"/>
    `,
  },
  'lemon-slice': {
    id: 'lemon-slice',
    label: 'Lemon',
    description: 'Sunny citrus wedge for summer cards',
    category: 'nature',
    baseSize: 92,
    svgInner: `
      <circle cx="0" cy="0" r="36" fill="#F2C83B" stroke="#9C7A14" stroke-width="2.4"/>
      <circle cx="0" cy="0" r="29" fill="#FAF6E1"/>
      <g fill="#F7D859">
        <path d="M0 -4 L-12 -24 A26 26 0 0 1 12 -24 Z"/>
        <path d="M0 -4 L-12 -24 A26 26 0 0 1 12 -24 Z" transform="rotate(60)"/>
        <path d="M0 -4 L-12 -24 A26 26 0 0 1 12 -24 Z" transform="rotate(120)"/>
        <path d="M0 -4 L-12 -24 A26 26 0 0 1 12 -24 Z" transform="rotate(180)"/>
        <path d="M0 -4 L-12 -24 A26 26 0 0 1 12 -24 Z" transform="rotate(240)"/>
        <path d="M0 -4 L-12 -24 A26 26 0 0 1 12 -24 Z" transform="rotate(300)"/>
      </g>
      <circle cx="0" cy="0" r="4" fill="#FAF6E1"/>
    `,
  },

  /* ===================== RETRO & FILM (10) ===================== */
  'film-tag': {
    id: 'film-tag',
    label: '35mm Tag',
    description: 'Retro 35mm darkroom canister stamp',
    category: 'retro',
    baseSize: 112,
    svgInner: `
      <rect x="-44" y="-22" width="88" height="44" rx="6" fill="#181715" stroke="#F4F1EA" stroke-width="2.5"/>
      <g fill="#F4F1EA">
        <rect x="-35" y="-17" width="6" height="4"/><rect x="-35" y="13" width="6" height="4"/>
        <rect x="-19" y="-17" width="6" height="4"/><rect x="-19" y="13" width="6" height="4"/>
        <rect x="-3" y="-17" width="6" height="4"/><rect x="-3" y="13" width="6" height="4"/>
        <rect x="13" y="-17" width="6" height="4"/><rect x="13" y="13" width="6" height="4"/>
        <rect x="29" y="-17" width="6" height="4"/><rect x="29" y="13" width="6" height="4"/>
      </g>
      <text x="0" y="5" text-anchor="middle" fill="#F4F1EA" font-size="16" font-family="ui-monospace, monospace" font-weight="700">35MM</text>
    `,
  },
  'matte-tape': {
    id: 'matte-tape',
    label: 'Tape',
    description: 'Translucent matte archival masking tape strip',
    category: 'retro',
    baseSize: 150,
    svgInner: `
      <polygon points="-46,-15 44,-17 47,15 -44,17" fill="rgba(225, 215, 192, 0.85)" stroke="rgba(24,23,21,0.22)" stroke-width="1.6"/>
    `,
  },
  'approved-ink': {
    id: 'approved-ink',
    label: 'Approved',
    description: 'Tilted red rubber-ink studio approval stamp',
    category: 'retro',
    baseSize: 138,
    svgInner: `
      <g transform="rotate(-8)">
        <rect x="-45" y="-20" width="90" height="40" rx="4" fill="none" stroke="#D9381E" stroke-width="2.8"/>
        <rect x="-41" y="-16" width="82" height="32" rx="2" fill="none" stroke="#D9381E" stroke-width="1.1"/>
        <text x="0" y="1" text-anchor="middle" fill="#D9381E" font-size="12.5" font-family="ui-monospace, monospace" font-weight="700">APPROVED</text>
        <text x="0" y="11" text-anchor="middle" fill="#D9381E" font-size="7.5" font-family="ui-monospace, monospace">KOMA STUDIO</text>
      </g>
    `,
  },
  'vintage-cam': {
    id: 'vintage-cam',
    label: 'Rangefinder',
    description: 'Classic silver & black 35mm camera',
    category: 'retro',
    baseSize: 112,
    svgInner: `
      <rect x="-32" y="-28" width="16" height="8" rx="2" fill="#D9381E"/>
      <rect x="14" y="-27" width="18" height="7" rx="2" fill="#C9C3B8" stroke="#24221F" stroke-width="1.8"/>
      <rect x="-42" y="-20" width="84" height="52" rx="7" fill="#24221F" stroke="#F4F1EA" stroke-width="2"/>
      <rect x="-41" y="-19" width="82" height="15" rx="5" fill="#DDD7CB"/>
      <circle cx="2" cy="8" r="18" fill="#C9C3B8" stroke="#181715" stroke-width="2.2"/>
      <circle cx="2" cy="8" r="12" fill="#181715"/>
      <circle cx="6" cy="4" r="3.5" fill="#F4F1EA" opacity="0.6"/>
      <rect x="-34" y="-15" width="12" height="7" rx="1.5" fill="#181715"/>
    `,
  },
  'cassette-tape': {
    id: 'cassette-tape',
    label: 'Mixtape',
    description: '90s analog audio cassette tape',
    category: 'retro',
    baseSize: 118,
    svgInner: `
      <rect x="-44" y="-28" width="88" height="56" rx="6" fill="#2B2825" stroke="#F4F1EA" stroke-width="2"/>
      <rect x="-36" y="-20" width="72" height="32" rx="3" fill="#EFE7D6"/>
      <rect x="-36" y="-20" width="72" height="9" rx="2" fill="#D95338"/>
      <rect x="-26" y="-6" width="52" height="14" rx="4" fill="#2B2825"/>
      <circle cx="-14" cy="1" r="5.5" fill="#FAF8F2"/>
      <circle cx="14" cy="1" r="5.5" fill="#FAF8F2"/>
      <polygon points="-24,28 -18,16 18,16 24,28" fill="#1A1816"/>
    `,
  },
  'vinyl-record': {
    id: 'vinyl-record',
    label: 'Vinyl LP',
    description: 'Classic 12-inch vinyl record with red label',
    category: 'retro',
    baseSize: 100,
    svgInner: `
      <circle cx="0" cy="0" r="40" fill="#1B1A18" stroke="#F4F1EA" stroke-width="2"/>
      <circle cx="0" cy="0" r="31" fill="none" stroke="#3B3833" stroke-width="1.4"/>
      <circle cx="0" cy="0" r="24" fill="none" stroke="#3B3833" stroke-width="1.4"/>
      <circle cx="0" cy="0" r="15" fill="#D9381E"/>
      <circle cx="0" cy="0" r="4" fill="#FAF9F6"/>
    `,
  },
  'ticket-stub': {
    id: 'ticket-stub',
    label: 'Ticket',
    description: 'Vintage burgundy admit-one cinema stub',
    category: 'retro',
    baseSize: 122,
    svgInner: `
      <g transform="rotate(-6)">
        <path d="M-44 -20 H44 V-7 A7 7 0 0 0 44 7 V20 H-44 V7 A7 7 0 0 0 -44 -7 Z" fill="#F5E6CB" stroke="#6E1E22" stroke-width="2.2"/>
        <rect x="-36" y="-14" width="72" height="28" fill="none" stroke="#6E1E22" stroke-width="1.2" stroke-dasharray="3 2"/>
        <text x="0" y="3" text-anchor="middle" fill="#6E1E22" font-size="11" font-family="ui-monospace, monospace" font-weight="700">ADMIT ONE</text>
      </g>
    `,
  },
  'cd-disc': {
    id: 'cd-disc',
    label: 'Y2K CD',
    description: 'Shimmering early-2000s silver disc',
    category: 'retro',
    baseSize: 98,
    svgInner: `
      <circle cx="0" cy="0" r="38" fill="#E3E6EC" stroke="#6C7380" stroke-width="2.2"/>
      <path d="M0 0 L-26 -28 A38 38 0 0 1 8 -37 Z" fill="#F4C2D7" opacity="0.65"/>
      <path d="M0 0 L28 24 A38 38 0 0 1 -10 36 Z" fill="#B5D8F2" opacity="0.65"/>
      <path d="M0 0 L34 -14 A38 38 0 0 1 32 18 Z" fill="#F7E5A8" opacity="0.6"/>
      <circle cx="0" cy="0" r="13" fill="#FAF9F6" stroke="#8F96A3" stroke-width="2"/>
      <circle cx="0" cy="0" r="6" fill="#C9CED8"/>
    `,
  },
  'polaroid-mini': {
    id: 'polaroid-mini',
    label: 'Mini Print',
    description: 'Tiny tilted instant photo frame charm',
    category: 'retro',
    baseSize: 102,
    svgInner: `
      <g transform="rotate(8)">
        <rect x="-30" y="-36" width="60" height="72" rx="3" fill="#FAF9F6" stroke="#47413A" stroke-width="2.2"/>
        <rect x="-23" y="-29" width="46" height="44" fill="#9CB6CC" stroke="#47413A" stroke-width="1.5"/>
        <circle cx="-10" cy="-16" r="5" fill="#F4D06F"/>
        <path d="M-23 15 L-8 -2 L6 10 L15 2 L23 15 Z" fill="#5D7D6E"/>
      </g>
    `,
  },
  'washi-checker': {
    id: 'washi-checker',
    label: 'Washi Tape',
    description: 'Checkered cream & ink decorative tape',
    category: 'retro',
    baseSize: 146,
    svgInner: `
      <g transform="rotate(-4)">
        <rect x="-46" y="-14" width="92" height="28" fill="#FAF6EE" stroke="#2B2825" stroke-width="1.8"/>
        <g fill="#2B2825">
          <rect x="-46" y="-14" width="11.5" height="14"/><rect x="-23" y="-14" width="11.5" height="14"/>
          <rect x="0" y="-14" width="11.5" height="14"/><rect x="23" y="-14" width="11.5" height="14"/>
          <rect x="-34.5" y="0" width="11.5" height="14"/><rect x="-11.5" y="0" width="11.5" height="14"/>
          <rect x="11.5" y="0" width="11.5" height="14"/><rect x="34.5" y="0" width="11.5" height="14"/>
        </g>
      </g>
    `,
  },

  /* ===================== FOOD & FUN (10) ===================== */
  'matcha-cup': {
    id: 'matcha-cup',
    label: 'Matcha',
    description: 'Iced oat matcha latte café cup',
    category: 'fun',
    baseSize: 100,
    svgInner: `
      <line x1="6" y1="-40" x2="2" y2="-10" stroke="#3E6E3B" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M-24 -16 H24 L18 36 H-18 Z" fill="#F5EFE2" stroke="#3D3732" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-22 -4 H22 L19 24 H-19 Z" fill="#82B06B"/>
      <rect x="-28" y="-22" width="56" height="8" rx="4" fill="#FAF9F6" stroke="#3D3732" stroke-width="2.2"/>
      <circle cx="0" cy="10" r="7" fill="#FAF8F2" opacity="0.85"/>
    `,
  },
  'boba-tea': {
    id: 'boba-tea',
    label: 'Boba Tea',
    description: 'Brown sugar milk tea with tapioca pearls',
    category: 'fun',
    baseSize: 100,
    svgInner: `
      <line x1="-6" y1="-40" x2="-2" y2="-10" stroke="#24221F" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M-24 -16 H24 L18 36 H-18 Z" fill="#E3C196" stroke="#4D3520" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="-28" y="-22" width="56" height="8" rx="4" fill="#FAF8F2" stroke="#4D3520" stroke-width="2.2"/>
      <g fill="#2B1C12">
        <circle cx="-9" cy="27" r="4"/><circle cx="0" cy="29" r="4"/><circle cx="9" cy="27" r="4"/>
        <circle cx="-5" cy="19" r="3.8"/><circle cx="6" cy="19" r="3.8"/>
      </g>
    `,
  },
  croissant: {
    id: 'croissant',
    label: 'Croissant',
    description: 'Flaky golden Parisian bakery croissant',
    category: 'fun',
    baseSize: 106,
    svgInner: `
      <path d="M-38 14 C-42 -8,-22 -26,0 -26 C22 -26,42 -8,38 14 C32 22,22 18,16 12 C6 18,-6 18,-16 12 C-22 18,-32 22,-38 14 Z" fill="#DBA048" stroke="#7A4C14" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-16 -22 L-14 12 M16 -22 L14 12" stroke="#9E651E" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-28 -10 L-22 12 M28 -10 L22 12" stroke="#9E651E" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  'cake-slice': {
    id: 'cake-slice',
    label: 'Shortcake',
    description: 'Strawberry cream birthday cake slice',
    category: 'fun',
    baseSize: 104,
    svgInner: `
      <polygon points="-34,-6 32,-16 32,30 -34,30" fill="#F8E7B8" stroke="#6E4E28" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="-34" y="6" width="66" height="9" fill="#F29CAB"/>
      <path d="M-34 -6 L32 -16 L32 -4 C22 2,12 -4,0 0 C-12 4,-22 -2,-34 4 Z" fill="#FAF8F2" stroke="#6E4E28" stroke-width="2"/>
      <circle cx="-2" cy="-22" r="11" fill="#D93644" stroke="#751620" stroke-width="2"/>
      <path d="M-2 -33 L4 -38" stroke="#4D7844" stroke-width="2.5" stroke-linecap="round"/>
    `,
  },
  'ice-cream': {
    id: 'ice-cream',
    label: 'Soft Serve',
    description: 'Berry swirl soft-serve waffle cone',
    category: 'fun',
    baseSize: 98,
    svgInner: `
      <polygon points="-18,4 18,4 0,42" fill="#D9A05B" stroke="#7A4E1A" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-24 4 C-28 -10,-16 -16,-14 -16 C-20 -26,-8 -32,0 -40 C8 -32,20 -26,14 -16 C16 -16,28 -10,24 4 Z" fill="#F5B8C8" stroke="#9C455C" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-12 -14 Q0 -10 12 -14" fill="none" stroke="#FAF9F6" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
    `,
  },
  'music-notes': {
    id: 'music-notes',
    label: 'Music',
    description: 'Playful dancing studio eighth notes',
    category: 'fun',
    baseSize: 96,
    svgInner: `
      <path d="M-12 24 V-24 L30 -34 V14" fill="none" stroke="#181715" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-12 -12 L30 -22" stroke="#D9381E" stroke-width="4"/>
      <ellipse cx="-20" cy="26" rx="11" ry="8.5" fill="#181715" transform="rotate(-18 -20 26)"/>
      <ellipse cx="22" cy="16" rx="11" ry="8.5" fill="#181715" transform="rotate(-18 22 16)"/>
    `,
  },
  'lightning-bolt': {
    id: 'lightning-bolt',
    label: 'Spark Bolt',
    description: 'High-energy electric gold lightning bolt',
    category: 'fun',
    baseSize: 94,
    svgInner: `
      <polygon points="8,-42 -26,4 -2,4 -12,42 28,-6 4,-6" fill="#F2C23A" stroke="#181715" stroke-width="2.6" stroke-linejoin="round"/>
    `,
  },
  'balloon-red': {
    id: 'balloon-red',
    label: 'Balloon',
    description: 'Glossy crimson celebration balloon',
    category: 'fun',
    baseSize: 98,
    svgInner: `
      <path d="M0 16 Q-8 28 4 38" fill="none" stroke="#57534C" stroke-width="2.2" stroke-linecap="round"/>
      <polygon points="0,14 -5,21 5,21" fill="#C92C23"/>
      <ellipse cx="0" cy="-12" rx="26" ry="30" fill="#D9381E" stroke="#6E1410" stroke-width="2.4"/>
      <ellipse cx="-10" cy="-22" rx="5" ry="9" fill="#FAF9F6" opacity="0.55" transform="rotate(-22 -10 -22)"/>
    `,
  },
  'trophy-gold': {
    id: 'trophy-gold',
    label: 'Trophy',
    description: 'Golden MVP mini studio cup',
    category: 'fun',
    baseSize: 98,
    svgInner: `
      <path d="M-24 -24 C-38 -24,-38 -2,-20 0 M24 -24 C38 -24,38 -2,20 0" fill="none" stroke="#D9A832" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M-24 -32 H24 V-6 C24 12,12 18,0 18 C-12 18,-24 12,-24 -6 Z" fill="#E8BE4A" stroke="#7A5B14" stroke-width="2.4"/>
      <rect x="-5" y="18" width="10" height="12" fill="#D9A832" stroke="#7A5B14" stroke-width="2"/>
      <rect x="-20" y="28" width="40" height="10" rx="3" fill="#4A3818"/>
    `,
  },
  'confetti-pop': {
    id: 'confetti-pop',
    label: 'Confetti',
    description: 'Festive party popper burst',
    category: 'fun',
    baseSize: 108,
    svgInner: `
      <polygon points="-34,34 -16,-6 12,22" fill="#E8BE4A" stroke="#7A5B14" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-22 10 L-4 28 M-14 2 L0 16" stroke="#D9381E" stroke-width="4"/>
      <circle cx="8" cy="-22" r="5" fill="#D9381E"/>
      <circle cx="30" cy="-4" r="4.5" fill="#6A8EB8"/>
      <rect x="20" y="-28" width="9" height="9" rx="2" fill="#78A88C" transform="rotate(24 24 -24)"/>
      <path d="M-6 -24 Q4 -36 14 -30 M24 12 Q36 8 38 18" fill="none" stroke="#E87D96" stroke-width="3" stroke-linecap="round"/>
    `,
  },

  /* ===================== MOOD & SEASONAL (10) ===================== */
  'santa-hat': {
    id: 'santa-hat',
    label: 'Santa Hat',
    description: 'Festive Santa cap—drag right onto heads!',
    category: 'seasonal',
    baseSize: 122,
    svgInner: `
      <path d="M-36 18 C-24 -26,10 -40,36 -10 Q16 -8 12 18 Z" fill="#C92C23" stroke="#6E1410" stroke-width="2.2"/>
      <rect x="-42" y="12" width="64" height="18" rx="9" fill="#FAF8F2" stroke="rgba(24,23,21,0.22)" stroke-width="1.8"/>
      <circle cx="38" cy="-6" r="10" fill="#FAF8F2" stroke="rgba(24,23,21,0.22)" stroke-width="1.8"/>
    `,
  },
  'snowflake-gem': {
    id: 'snowflake-gem',
    label: 'Snowflake',
    description: 'Crisp champagne-gold winter snowflake',
    category: 'seasonal',
    baseSize: 92,
    svgInner: `
      <g stroke="#D9AD4E" stroke-width="3.4" stroke-linecap="round">
        <g><line x1="0" y1="0" x2="0" y2="-36"/><line x1="0" y1="-20" x2="-10" y2="-29"/><line x1="0" y1="-20" x2="10" y2="-29"/></g>
        <g transform="rotate(60)"><line x1="0" y1="0" x2="0" y2="-36"/><line x1="0" y1="-20" x2="-10" y2="-29"/><line x1="0" y1="-20" x2="10" y2="-29"/></g>
        <g transform="rotate(120)"><line x1="0" y1="0" x2="0" y2="-36"/><line x1="0" y1="-20" x2="-10" y2="-29"/><line x1="0" y1="-20" x2="10" y2="-29"/></g>
        <g transform="rotate(180)"><line x1="0" y1="0" x2="0" y2="-36"/><line x1="0" y1="-20" x2="-10" y2="-29"/><line x1="0" y1="-20" x2="10" y2="-29"/></g>
        <g transform="rotate(240)"><line x1="0" y1="0" x2="0" y2="-36"/><line x1="0" y1="-20" x2="-10" y2="-29"/><line x1="0" y1="-20" x2="10" y2="-29"/></g>
        <g transform="rotate(300)"><line x1="0" y1="0" x2="0" y2="-36"/><line x1="0" y1="-20" x2="-10" y2="-29"/><line x1="0" y1="-20" x2="10" y2="-29"/></g>
      </g>
      <circle cx="0" cy="0" r="6" fill="#FAF8F2" stroke="#D9AD4E" stroke-width="1.5"/>
    `,
  },
  'maple-leaf': {
    id: 'maple-leaf',
    label: 'Maple',
    description: 'Pressed autumn rust-terracotta maple leaf',
    category: 'seasonal',
    baseSize: 100,
    svgInner: `
      <path d="M0 -40 L8 -18 L28 -26 L18 -6 L38 4 L14 14 L18 28 L0 20 L-18 28 L-14 14 L-38 4 L-18 -6 L-28 -26 L-8 -18 Z" fill="#C64C23" stroke="#6E230E" stroke-width="2"/>
      <line x1="0" y1="18" x2="0" y2="40" stroke="#6E230E" stroke-width="2.4"/>
    `,
  },
  'sakura-bloom': {
    id: 'sakura-bloom',
    label: 'Sakura',
    description: 'Soft five-petal spring cherry blossom',
    category: 'seasonal',
    baseSize: 94,
    svgInner: `
      <g fill="#F7C7D4" stroke="#C96E87" stroke-width="1.6">
        <path d="M0 0 C-15 -10,-16 -32,-4 -38 L0 -30 L4 -38 C16 -32,15 -10,0 0 Z"/>
        <path d="M0 0 C-15 -10,-16 -32,-4 -38 L0 -30 L4 -38 C16 -32,15 -10,0 0 Z" transform="rotate(72)"/>
        <path d="M0 0 C-15 -10,-16 -32,-4 -38 L0 -30 L4 -38 C16 -32,15 -10,0 0 Z" transform="rotate(144)"/>
        <path d="M0 0 C-15 -10,-16 -32,-4 -38 L0 -30 L4 -38 C16 -32,15 -10,0 0 Z" transform="rotate(216)"/>
        <path d="M0 0 C-15 -10,-16 -32,-4 -38 L0 -30 L4 -38 C16 -32,15 -10,0 0 Z" transform="rotate(288)"/>
      </g>
      <circle cx="0" cy="0" r="7" fill="#E8A84A"/>
    `,
  },
  'palm-tree': {
    id: 'palm-tree',
    label: 'Palm Tree',
    description: 'Coastal summer palm tree silhouette',
    category: 'seasonal',
    baseSize: 102,
    svgInner: `
      <path d="M-8 38 C-4 14,-2 -4,2 -14" fill="none" stroke="#8C5A34" stroke-width="7" stroke-linecap="round"/>
      <path d="M2 -14 C-16 -26,-34 -18,-36 -4 C-22 -12,-10 -12,2 -14 Z" fill="#4E8C5E" stroke="#264D31" stroke-width="1.8"/>
      <path d="M2 -14 C-12 -36,4 -42,16 -30 C10 -24,6 -18,2 -14 Z" fill="#5EA370" stroke="#264D31" stroke-width="1.8"/>
      <path d="M2 -14 C22 -28,38 -16,36 0 C24 -10,14 -12,2 -14 Z" fill="#4E8C5E" stroke="#264D31" stroke-width="1.8"/>
      <path d="M2 -14 C16 -6,28 6,20 18 C14 6,8 -4,2 -14 Z" fill="#3D754C" stroke="#264D31" stroke-width="1.8"/>
    `,
  },
  seashell: {
    id: 'seashell',
    label: 'Seashell',
    description: 'Pearl-tinted coastal scallop shell',
    category: 'seasonal',
    baseSize: 96,
    svgInner: `
      <path d="M0 32 L-16 32 L-10 22 C-34 18,-40 -10,-22 -24 C-10 -34,10 -34,22 -24 C40 -10,34 18,10 22 L16 32 Z" fill="#F7DCE0" stroke="#8C5460" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M0 24 L-22 -14 M0 24 L-10 -26 M0 24 L0 -28 M0 24 L10 -26 M0 24 L22 -14" stroke="#B87A88" stroke-width="1.8" stroke-linecap="round"/>
    `,
  },
  'pumpkin-cute': {
    id: 'pumpkin-cute',
    label: 'Pumpkin',
    description: 'Cute smiling autumn pumpkin',
    category: 'seasonal',
    baseSize: 98,
    svgInner: `
      <path d="M0 -24 C2 -36,10 -38,14 -34" fill="none" stroke="#4D7844" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="-18" cy="6" rx="18" ry="26" fill="#DE6B24" stroke="#7A320C" stroke-width="2.2"/>
      <ellipse cx="18" cy="6" rx="18" ry="26" fill="#DE6B24" stroke="#7A320C" stroke-width="2.2"/>
      <ellipse cx="0" cy="6" rx="18" ry="28" fill="#EB7B2D" stroke="#7A320C" stroke-width="2.2"/>
      <circle cx="-8" cy="2" r="3" fill="#3A1806"/>
      <circle cx="8" cy="2" r="3" fill="#3A1806"/>
      <path d="M-7 12 Q0 18 7 12" fill="none" stroke="#3A1806" stroke-width="2.2" stroke-linecap="round"/>
    `,
  },
  'ghost-cute': {
    id: 'ghost-cute',
    label: 'Ghost',
    description: 'Friendly blushing sheet ghost',
    category: 'seasonal',
    baseSize: 96,
    svgInner: `
      <path d="M-28 32 V-4 C-28 -26,-16 -36,0 -36 C16 -36,28 -26,28 -4 V32 L18 24 L9 32 L0 24 L-9 32 L-18 24 Z" fill="#FAF9F6" stroke="#3D3732" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="-10" cy="-6" r="3.6" fill="#181715"/>
      <circle cx="10" cy="-6" r="3.6" fill="#181715"/>
      <ellipse cx="-17" cy="2" rx="4.5" ry="2.6" fill="#F09CB0" opacity="0.65"/>
      <ellipse cx="17" cy="2" rx="4.5" ry="2.6" fill="#F09CB0" opacity="0.65"/>
      <circle cx="0" cy="4" r="3.5" fill="#181715"/>
    `,
  },
  'speech-wow': {
    id: 'speech-wow',
    label: 'WOW!',
    description: 'Retro comic exclamation bubble',
    category: 'seasonal',
    baseSize: 122,
    svgInner: `
      <path d="M-38 -24 H38 C42 -24,44 -20,44 -16 V10 C44 14,42 18,38 18 H-12 L-28 34 L-24 18 H-38 C-42 18,-44 14,-44 10 V-16 C-44 -20,-42 -24,-38 -24 Z" fill="#FAF6E8" stroke="#181715" stroke-width="2.6" stroke-linejoin="round"/>
      <text x="0" y="3" text-anchor="middle" fill="#D9381E" font-size="21" font-family="ui-monospace, monospace" font-weight="800">WOW!</text>
    `,
  },
  'speech-xoxo': {
    id: 'speech-xoxo',
    label: 'XOXO',
    description: 'Bold cherry-pink XOXO stamp badge',
    category: 'seasonal',
    baseSize: 122,
    svgInner: `
      <g transform="rotate(-7)">
        <rect x="-44" y="-19" width="88" height="38" rx="19" fill="#D9385A" stroke="#FAF9F6" stroke-width="2.6"/>
        <text x="0" y="6" text-anchor="middle" fill="#FAF9F6" font-size="20" font-family="ui-monospace, monospace" font-weight="800" letter-spacing="1.5">XOXO</text>
      </g>
    `,
  },
};

export const STICKER_ORDER: StickerId[] = [
  // Featured & Cute first
  'sparkle-star',
  'heart-sketch',
  'ribbon-bow',
  'cherry-pair',
  'angel-halo',
  'kitty-face',
  'bunny-ears',
  'pink-bear',
  'crown-mini',
  'retro-shades',
  'heart-glasses',
  'star-glasses',
  'cat-ears-prop',
  'devil-horns',
  'sakura-bloom',
  'daisy-bloom',
  'butterfly',
  'santa-hat',
  'snowflake-gem',
  'maple-leaf',
  'kiss-mark',
  'double-hearts',
  'pixel-heart',
  'heart-envelope',
  'cupid-arrow',
  'gold-star',
  'shooting-star',
  'rainbow-arc',
  'angel-wings',
  'cloud-smile',
  'pearl-bow',
  'party-hat',
  'beret-hat',
  'headphones',
  'blush-stickers',
  'band-aid',
  'tulip-pink',
  'clover-four',
  'sun-smile',
  'crescent-moon',
  'mushroom-red',
  'strawberry',
  'peach-fruit',
  'lemon-slice',
  'film-tag',
  'matte-tape',
  'approved-ink',
  'vintage-cam',
  'cassette-tape',
  'vinyl-record',
  'ticket-stub',
  'cd-disc',
  'polaroid-mini',
  'washi-checker',
  'matcha-cup',
  'boba-tea',
  'croissant',
  'cake-slice',
  'ice-cream',
  'music-notes',
  'lightning-bolt',
  'balloon-red',
  'trophy-gold',
  'confetti-pop',
  'palm-tree',
  'seashell',
  'pumpkin-cute',
  'ghost-cute',
  'speech-wow',
  'speech-xoxo',
];

export function getStickersByCategory(category: StickerCategoryId): StickerId[] {
  if (category === 'all') return STICKER_ORDER;
  return STICKER_ORDER.filter((id) => STICKERS[id].category === category);
}

/* ============================================================================
 * SINGLE-SOURCE SVG -> CANVAS IMAGE CACHE (Crisp HiDPI export, 1-to-1 parity)
 * ============================================================================ */

const stickerImageCache = new Map<StickerId, HTMLImageElement>();
const stickerPendingCache = new Map<StickerId, Promise<HTMLImageElement | null>>();

function buildStandaloneStickerSvg(stickerId: StickerId): string {
  const preset = STICKERS[stickerId];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="256" height="256">${preset.svgInner}</svg>`;
}

/**
 * Pre-decodes vector SVG stickers into cached HTMLImageElements so synchronous
 * Canvas export (`renderStripToCanvas`) draws crisp 1-to-1 stickers with zero flicker.
 */
export async function preloadStickers(ids: StickerId[]): Promise<void> {
  if (typeof Image === 'undefined' || ids.length === 0) return;

  const unique = Array.from(new Set(ids));
  await Promise.all(
    unique.map((id) => {
      if (stickerImageCache.has(id)) return Promise.resolve();
      const existing = stickerPendingCache.get(id);
      if (existing) return existing.then(() => undefined);

      const preset = STICKERS[id];
      if (!preset) return Promise.resolve();

      const promise = new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          stickerImageCache.set(id, img);
          stickerPendingCache.delete(id);
          resolve(img);
        };
        img.onerror = () => {
          stickerPendingCache.delete(id);
          resolve(null);
        };
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
          buildStandaloneStickerSvg(id),
        )}`;
      });

      stickerPendingCache.set(id, promise);
      return promise.then(() => undefined);
    }),
  );
}

/**
 * Draws any sticker crisply centered at (cx, cy) at exact print resolution using
 * the preloaded single-source vector SVG image.
 */
export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  stickerId: StickerId,
  cx: number,
  cy: number,
  size: number,
  rotationDeg = 0,
): void {
  const img = stickerImageCache.get(stickerId);
  if (!img) {
    // Trigger background preload for any subsequent frame
    void preloadStickers([stickerId]);
    return;
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotationDeg * Math.PI) / 180);

  // Subtle physical sticker lift shadow
  ctx.shadowColor = 'rgba(20, 17, 14, 0.22)';
  ctx.shadowBlur = size * 0.08;
  ctx.shadowOffsetY = size * 0.03;

  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
}
