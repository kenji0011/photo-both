import type { PaperFinishId } from '../types/booth';

export interface PaperFinishPreset {
  id: PaperFinishId;
  label: string;
  shortLabel: string;
  paperHex: string;
  inkHex: string;
  mutedInkHex: string;
  photoBorderHex: string;
  quartzDateHex: string;
  isDark: boolean;
  hasSprockets?: boolean;
}

export const PAPER_FINISHES: Record<PaperFinishId, PaperFinishPreset> = {
  'seoul-white': {
    id: 'seoul-white',
    label: 'Seoul White',
    shortLabel: 'SEOUL WHITE',
    paperHex: '#FAF9F6',
    inkHex: '#181715',
    mutedInkHex: '#6E6A63',
    photoBorderHex: 'rgba(24, 23, 21, 0.12)',
    quartzDateHex: '#D9431E',
    isDark: false,
  },
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian Studio',
    shortLabel: 'OBSIDIAN',
    paperHex: '#141414',
    inkHex: '#F0ECE3',
    mutedInkHex: '#8E8980',
    photoBorderHex: 'rgba(244, 241, 234, 0.16)',
    quartzDateHex: '#F06438',
    isDark: true,
  },
  'archival-cream': {
    id: 'archival-cream',
    label: 'Archival Cream',
    shortLabel: 'CREAM',
    paperHex: '#EFE7D6',
    inkHex: '#231F1A',
    mutedInkHex: '#736A5E',
    photoBorderHex: 'rgba(35, 31, 26, 0.14)',
    quartzDateHex: '#CC3F1D',
    isDark: false,
  },
  'powder-blue': {
    id: 'powder-blue',
    label: 'Powder Blue',
    shortLabel: 'POWDER BLUE',
    paperHex: '#DCE7F2',
    inkHex: '#1A2636',
    mutedInkHex: '#59697D',
    photoBorderHex: 'rgba(26, 38, 54, 0.14)',
    quartzDateHex: '#D9381E',
    isDark: false,
  },
  'cherry-red': {
    id: 'cherry-red',
    label: 'Cherry Red',
    shortLabel: 'CHERRY RED',
    paperHex: '#B8251E',
    inkHex: '#F4F1EA',
    mutedInkHex: 'rgba(244, 241, 234, 0.72)',
    photoBorderHex: 'rgba(244, 241, 234, 0.22)',
    quartzDateHex: '#F9D89C',
    isDark: true,
  },
  'olive-contact': {
    id: 'olive-contact',
    label: 'Olive Contact Sheet',
    shortLabel: 'CONTACT',
    paperHex: '#262B22',
    inkHex: '#E5DEC7',
    mutedInkHex: '#9DA18E',
    photoBorderHex: 'rgba(229, 222, 199, 0.22)',
    quartzDateHex: '#EE7039',
    isDark: true,
    hasSprockets: true,
  },
};

export const FINISH_ORDER: PaperFinishId[] = [
  'seoul-white',
  'obsidian',
  'archival-cream',
  'powder-blue',
  'cherry-red',
  'olive-contact',
];
