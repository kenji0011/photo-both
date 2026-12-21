import type { FaceFilterId } from '../types/booth';

export interface FaceFilterPreset {
  id: FaceFilterId;
  label: string;
  description: string;
  accentHex: string;
  /** True for our flagship Three.js 3D WebGL AR filters with head occlusion & expression triggers */
  is3D?: boolean;
  /** Compact inline SVG icon inside `-20 -20 40 40` for the viewfinder AR picker */
  iconSvg: string;
}

export const FACE_FILTERS: Record<FaceFilterId, FaceFilterPreset> = {
  none: {
    id: 'none',
    label: 'Off',
    description: 'No live face filter',
    accentHex: '#A6A096',
    iconSvg:
      '<circle cx="0" cy="0" r="12" fill="none" stroke="currentColor" stroke-width="2.2"/><line x1="-8.5" y1="-8.5" x2="8.5" y2="8.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  },
  puppy: {
    id: 'puppy',
    label: 'Puppy',
    description: 'Floppy ears, glossy nose & tongue when you open your mouth',
    accentHex: '#C8925C',
    iconSvg:
      '<ellipse cx="-11" cy="-2" rx="5" ry="10" fill="#A66D3F" transform="rotate(14 -11 -2)"/><ellipse cx="11" cy="-2" rx="5" ry="10" fill="#A66D3F" transform="rotate(-14 11 -2)"/><circle cx="0" cy="0" r="9.5" fill="#E8C69F"/><ellipse cx="0" cy="2" rx="3.4" ry="2.4" fill="#2A1C12"/><path d="M-2.2 6 Q0 12 2.2 6 Z" fill="#F08398"/>',
  },
  kitty: {
    id: 'kitty',
    label: 'Kitty',
    description: 'Pointed cat ears, pink button nose & delicate whiskers',
    accentHex: '#F2B1C0',
    iconSvg:
      '<path d="M-11 -2 L-13 -14 L-3 -9 Z" fill="#FAF8F2"/><path d="M11 -2 L13 -14 L3 -9 Z" fill="#FAF8F2"/><path d="M-10 -4 L-11 -11 L-5 -8 Z" fill="#F29EB2"/><path d="M10 -4 L11 -11 L5 -8 Z" fill="#F29EB2"/><circle cx="0" cy="2" r="9" fill="#FAF8F2"/><polygon points="0,4 -2.5,1 2.5,1" fill="#E67A92"/><path d="M-14 2 L-8 3 M-14 6 L-8 5 M14 2 L8 3 M14 6 L8 5" stroke="#181715" stroke-width="1.3" stroke-linecap="round"/>',
  },
  bunny: {
    id: 'bunny',
    label: 'Bunny',
    description: '3D plush velvet ears with bounce physics, cheek blush & wink heart bursts',
    accentHex: '#F4B8C7',
    is3D: true,
    iconSvg:
      '<ellipse cx="-5.5" cy="-6" rx="4" ry="11" fill="#FAF8F2" transform="rotate(-10 -5.5 -6)"/><ellipse cx="-5.5" cy="-5.5" rx="2" ry="7.5" fill="#F4A8BC" transform="rotate(-10 -5.5 -5.5)"/><ellipse cx="5.5" cy="-6" rx="4" ry="11" fill="#FAF8F2" transform="rotate(12 5.5 -6)"/><ellipse cx="5.5" cy="-5.5" rx="2" ry="7.5" fill="#F4A8BC" transform="rotate(12 5.5 -5.5)"/><circle cx="0" cy="7" r="7" fill="#FAF8F2"/><circle cx="0" cy="8" r="2.2" fill="#E67A92"/>',
  },
  'retro-shades': {
    id: 'retro-shades',
    label: 'Shades',
    description: '3D glossy studio sunglasses with reflections & eyebrow-raise peek dip',
    accentHex: '#181715',
    is3D: true,
    iconSvg:
      '<rect x="-16" y="-6" width="13.5" height="11" rx="3.8" fill="#181715" stroke="#F4F1EA" stroke-width="1.6"/><rect x="2.5" y="-6" width="13.5" height="11" rx="3.8" fill="#181715" stroke="#F4F1EA" stroke-width="1.6"/><path d="M-2.5 -2 Q0 -4.5 2.5 -2" fill="none" stroke="#F4F1EA" stroke-width="1.8"/><line x1="-13" y1="-2" x2="-9" y2="2" stroke="#F4F1EA" stroke-width="1.5" opacity="0.65"/><line x1="5.5" y1="-2" x2="9.5" y2="2" stroke="#F4F1EA" stroke-width="1.5" opacity="0.65"/>',
  },
  'heart-shades': {
    id: 'heart-shades',
    label: 'Hearts',
    description: 'Rose-tinted Y2K heart sunglasses',
    accentHex: '#D9455F',
    iconSvg:
      '<path d="M-9 7 C-17 1,-17 -7,-12 -8 C-9.5 -8.5,-9 -5,-9 -4 C-9 -5,-8.5 -8.5,-6 -8 C-1 -7,-1 1,-9 7 Z" fill="#D9455F" stroke="#FAF9F6" stroke-width="1.4"/><path d="M9 7 C1 1,1 -7,6 -8 C8.5 -8.5,9 -5,9 -4 C9 -5,9.5 -8.5,12 -8 C17 -7,17 1,9 7 Z" fill="#D9455F" stroke="#FAF9F6" stroke-width="1.4"/><path d="M-2.5 -3 Q0 -5 2.5 -3" fill="none" stroke="#E8C05A" stroke-width="1.6"/>',
  },
  'blush-sparkle': {
    id: 'blush-sparkle',
    label: 'Kawaii',
    description: 'Rosy anime cheek blush, sparkles & mini heart freckle',
    accentHex: '#F0889C',
    iconSvg:
      '<ellipse cx="-8" cy="4" rx="6.5" ry="4" fill="#F0889C" opacity="0.85"/><ellipse cx="8" cy="4" rx="6.5" ry="4" fill="#F0889C" opacity="0.85"/><path d="M0 -13 L2.5 -6.5 L9 -4 L2.5 -1.5 L0 5 L-2.5 -1.5 L-9 -4 L-2.5 -6.5 Z" fill="#F0C64E"/>',
  },
  'flower-crown': {
    id: 'flower-crown',
    label: 'Sakura',
    description: 'Arching spring blossom & daisy crown across your forehead',
    accentHex: '#F4B4C6',
    iconSvg:
      '<path d="M-13 6 C-10 -6,10 -6,13 6" fill="none" stroke="#639856" stroke-width="2.5" stroke-linecap="round"/><circle cx="-10" cy="1" r="4.5" fill="#F7C7D4"/><circle cx="0" cy="-4" r="5.5" fill="#FAF9F6"/><circle cx="10" cy="1" r="4.5" fill="#F7C7D4"/><circle cx="0" cy="-4" r="2" fill="#E8B842"/><circle cx="-10" cy="1" r="1.6" fill="#E8A84A"/><circle cx="10" cy="1" r="1.6" fill="#E8A84A"/>',
  },
  angel: {
    id: 'angel',
    label: 'Angel',
    description: '3D brushed-gold halo, orbiting stars & brow/mouth star burst',
    accentHex: '#E8B944',
    is3D: true,
    iconSvg:
      '<ellipse cx="0" cy="-3" rx="13" ry="5" fill="none" stroke="#FFF2B8" stroke-width="4.5" opacity="0.55"/><ellipse cx="0" cy="-3" rx="13" ry="5" fill="none" stroke="#E8B944" stroke-width="2.6"/><path d="M11 6 L12.5 9.5 L16 11 L12.5 12.5 L11 16 L9.5 12.5 L6 11 L9.5 9.5 Z" fill="#FAF4D6"/>',
  },
  devil: {
    id: 'devil',
    label: 'Devil',
    description: 'Sculpted crimson horns & mischievous blush',
    accentHex: '#C9221E',
    iconSvg:
      '<path d="M-4 8 C-13 6,-16 -3,-12 -13 C-8 -5,-4 -2,-1 4 Z" fill="#C9221E" stroke="#FAF9F6" stroke-width="1"/><path d="M4 8 C13 6,16 -3,12 -13 C8 -5,4 -2,1 4 Z" fill="#C9221E" stroke="#FAF9F6" stroke-width="1"/>',
  },
  'coquette-bow': {
    id: 'coquette-bow',
    label: 'Coquette',
    description: '3D satin pearl bows with sway physics, skin blush/freckles & smile stars',
    accentHex: '#DA6D85',
    is3D: true,
    iconSvg:
      '<path d="M0 0 C-7 -12,-18 -7,-14 2 C-11 7,-4 5,0 2 Z" fill="#DA6D85" stroke="#FAF9F6" stroke-width="1.1"/><path d="M0 0 C7 -12,18 -7,14 2 C11 7,4 5,0 2 Z" fill="#DA6D85" stroke="#FAF9F6" stroke-width="1.1"/><circle cx="0" cy="1" r="3.4" fill="#F09FB2"/>',
  },
};

export const FACE_FILTER_ORDER: FaceFilterId[] = [
  'none',
  // Flagship True 3D WebGL AR batch (head occlusion, PBR reflections, spring physics & expression triggers)
  'retro-shades',
  'bunny',
  'coquette-bow',
  'angel',
  // Classic 2D Canvas AR favorites
  'puppy',
  'kitty',
  'heart-shades',
  'blush-sparkle',
  'flower-crown',
  'devil',
];
