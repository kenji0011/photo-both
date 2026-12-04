import type { PaperFinishId } from '../types/booth';

export type ThemeMotif =
  | 'cinema'
  | 'midnight'
  | 'christmas'
  | 'autumn'
  | 'spring'
  | 'summer';

export interface PaperFinishPreset {
  id: PaperFinishId;
  label: string;
  shortLabel: string;
  category: 'studio' | 'seasonal';
  tagline: string;
  paperHex: string;
  inkHex: string;
  mutedInkHex: string;
  accentHex: string;
  photoBorderHex: string;
  quartzDateHex: string;
  isDark: boolean;
  hasSprockets?: boolean;
  seasonalMotif?: ThemeMotif;
  editionStamp?: string;
}

export const PAPER_FINISHES: Record<PaperFinishId, PaperFinishPreset> = {
  'seoul-white': {
    id: 'seoul-white',
    label: 'Seoul White',
    shortLabel: 'Seoul White',
    category: 'studio',
    tagline: 'Minimal matte gallery stock',
    paperHex: '#FAF9F6',
    inkHex: '#181715',
    mutedInkHex: '#57534C',
    accentHex: '#D9381E',
    photoBorderHex: 'rgba(24, 23, 21, 0.12)',
    quartzDateHex: '#D9431E',
    isDark: false,
  },
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian Studio',
    shortLabel: 'Obsidian',
    category: 'studio',
    tagline: 'Deep charcoal darkroom card',
    paperHex: '#141414',
    inkHex: '#F0ECE3',
    mutedInkHex: '#A09B92',
    accentHex: '#D9381E',
    photoBorderHex: 'rgba(244, 241, 234, 0.16)',
    quartzDateHex: '#F06438',
    isDark: true,
  },
  'archival-cream': {
    id: 'archival-cream',
    label: 'Archival Cream',
    shortLabel: 'Cream',
    category: 'studio',
    tagline: 'Warm cotton-rag paper tone',
    paperHex: '#EFE7D6',
    inkHex: '#231F1A',
    mutedInkHex: '#635A4F',
    accentHex: '#C23D1E',
    photoBorderHex: 'rgba(35, 31, 26, 0.14)',
    quartzDateHex: '#CC3F1D',
    isDark: false,
  },
  'powder-blue': {
    id: 'powder-blue',
    label: 'Powder Blue',
    shortLabel: 'Powder Blue',
    category: 'studio',
    tagline: 'Airy sky studio cardstock',
    paperHex: '#DCE7F2',
    inkHex: '#1A2636',
    mutedInkHex: '#4F6175',
    accentHex: '#D9381E',
    photoBorderHex: 'rgba(26, 38, 54, 0.14)',
    quartzDateHex: '#D9381E',
    isDark: false,
  },
  'cherry-red': {
    id: 'cherry-red',
    label: 'Cherry Red',
    shortLabel: 'Cherry Red',
    category: 'studio',
    tagline: 'Bold crimson editorial print',
    paperHex: '#B8251E',
    inkHex: '#F4F1EA',
    mutedInkHex: 'rgba(244, 241, 234, 0.78)',
    accentHex: '#F9D89C',
    photoBorderHex: 'rgba(244, 241, 234, 0.24)',
    quartzDateHex: '#F9D89C',
    isDark: true,
  },
  'olive-contact': {
    id: 'olive-contact',
    label: 'Olive Contact Sheet',
    shortLabel: 'Contact 35mm',
    category: 'studio',
    tagline: '35mm film sprockets & edge marks',
    paperHex: '#262B22',
    inkHex: '#E5DEC7',
    mutedInkHex: '#A7AB98',
    accentHex: '#EE7039',
    photoBorderHex: 'rgba(229, 222, 199, 0.22)',
    quartzDateHex: '#EE7039',
    isDark: true,
    hasSprockets: true,
  },
  'edition-cinema': {
    id: 'edition-cinema',
    label: 'Cinema Ticket',
    shortLabel: 'Cinema Ticket',
    category: 'seasonal',
    tagline: 'Perforated burgundy stub · Theater Show',
    paperHex: '#FAF4E8',
    inkHex: '#631418',
    mutedInkHex: '#8E3E42',
    accentHex: '#631418',
    photoBorderHex: 'rgba(99, 20, 24, 0.45)',
    quartzDateHex: '#F2C66D',
    isDark: false,
    seasonalMotif: 'cinema',
    editionStamp: 'SAVE THE BEST MOMENT · KOMA CINEMA',
  },
  'edition-midnight': {
    id: 'edition-midnight',
    label: 'Midnight Doodle',
    shortLabel: 'Midnight Film',
    category: 'seasonal',
    tagline: 'Y2K dark film · white-ink stars & hearts',
    paperHex: '#100F0F',
    inkHex: '#F4F1EA',
    mutedInkHex: '#D8B46C',
    accentHex: '#F4F1EA',
    photoBorderHex: 'rgba(244, 241, 234, 0.14)',
    quartzDateHex: '#F2A248',
    isDark: true,
    seasonalMotif: 'midnight',
    editionStamp: 'PHOTOBOOTH · KOMA 400',
  },
  'season-christmas': {
    id: 'season-christmas',
    label: 'Christmas Noel',
    shortLabel: 'Christmas',
    category: 'seasonal',
    tagline: 'Pine velvet · hanging ornaments & holly',
    paperHex: '#1D3327',
    inkHex: '#F4EDE0',
    mutedInkHex: '#C5B89E',
    accentHex: '#E5C478',
    photoBorderHex: 'rgba(229, 196, 120, 0.45)',
    quartzDateHex: '#F2C66D',
    isDark: true,
    seasonalMotif: 'christmas',
    editionStamp: 'NOEL EDITION · WINTER',
  },
  'season-autumn': {
    id: 'season-autumn',
    label: 'Autumn Maple',
    shortLabel: 'Autumn',
    category: 'seasonal',
    tagline: 'Harvest parchment · layered maple leaves',
    paperHex: '#ECDAC2',
    inkHex: '#4A2416',
    mutedInkHex: '#7D4A32',
    accentHex: '#B24322',
    photoBorderHex: 'rgba(140, 56, 28, 0.28)',
    quartzDateHex: '#B83D18',
    isDark: false,
    seasonalMotif: 'autumn',
    editionStamp: 'AUTUMN EDITION · MAPLE',
  },
  'season-spring': {
    id: 'season-spring',
    label: 'Spring Sakura',
    shortLabel: 'Spring',
    category: 'seasonal',
    tagline: 'Blossom washi · arching sakura branch',
    paperHex: '#F6E7EA',
    inkHex: '#3B252B',
    mutedInkHex: '#785660',
    accentHex: '#D16C84',
    photoBorderHex: 'rgba(173, 96, 116, 0.28)',
    quartzDateHex: '#C44563',
    isDark: false,
    seasonalMotif: 'spring',
    editionStamp: 'SPRING EDITION · SAKURA',
  },
  'season-summer': {
    id: 'season-summer',
    label: 'Summer Coast',
    shortLabel: 'Summer',
    category: 'seasonal',
    tagline: 'Sea-glass paper · coastal palm & sun',
    paperHex: '#E2EFEA',
    inkHex: '#173447',
    mutedInkHex: '#47697D',
    accentHex: '#E07A38',
    photoBorderHex: 'rgba(23, 52, 71, 0.22)',
    quartzDateHex: '#D95D24',
    isDark: false,
    seasonalMotif: 'summer',
    editionStamp: 'SUMMER EDITION · COAST',
  },
};

export const STUDIO_FINISH_ORDER: PaperFinishId[] = [
  'seoul-white',
  'obsidian',
  'archival-cream',
  'powder-blue',
  'cherry-red',
  'olive-contact',
];

export const SEASONAL_FINISH_ORDER: PaperFinishId[] = [
  'edition-cinema',
  'edition-midnight',
  'season-christmas',
  'season-autumn',
  'season-spring',
  'season-summer',
];

export const FINISH_ORDER: PaperFinishId[] = [
  ...STUDIO_FINISH_ORDER,
  ...SEASONAL_FINISH_ORDER,
];
