import type { InfoPageId } from '../types/booth';

export interface InfoPageNavMeta {
  id: InfoPageId;
  label: string;
  shortLabel: string;
  hash: string;
  group: 'guide' | 'studio' | 'legal';
}

export const INFO_PAGE_NAV: Record<InfoPageId, InfoPageNavMeta> = {
  tips: {
    id: 'tips',
    label: 'Tips',
    shortLabel: 'Tips',
    hash: '#/tips',
    group: 'guide',
  },
  'how-to-guide': {
    id: 'how-to-guide',
    label: 'How to Guide',
    shortLabel: 'Guide',
    hash: '#/how-to-guide',
    group: 'guide',
  },
  'whats-new': {
    id: 'whats-new',
    label: "What's New",
    shortLabel: "What's New",
    hash: '#/whats-new',
    group: 'studio',
  },
  'our-story': {
    id: 'our-story',
    label: 'Our Story',
    shortLabel: 'Our Story',
    hash: '#/our-story',
    group: 'studio',
  },
  contact: {
    id: 'contact',
    label: 'Contact Us',
    shortLabel: 'Contact',
    hash: '#/contact',
    group: 'studio',
  },
  privacy: {
    id: 'privacy',
    label: 'Privacy Policy',
    shortLabel: 'Privacy',
    hash: '#/privacy',
    group: 'legal',
  },
  terms: {
    id: 'terms',
    label: 'Terms of Service',
    shortLabel: 'Terms',
    hash: '#/terms',
    group: 'legal',
  },
};

export const INFO_PAGE_ORDER: InfoPageId[] = [
  'tips',
  'how-to-guide',
  'whats-new',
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
  {
    id: 'studio',
    heading: 'Studio',
    pages: ['whats-new', 'our-story', 'contact'],
  },
  { id: 'legal', heading: 'Legal', pages: ['privacy', 'terms'] },
];

/**
 * Parses a browser URL hash (e.g. `#/tips` or `#privacy`) into a valid InfoPageId.
 * Returns `null` for landing anchors like `#story`, `#ritual`, or empty hashes.
 */
export function parseInfoPageHash(hash: string): InfoPageId | null {
  const cleaned = hash.trim().replace(/^#\/?/, '').toLowerCase();
  if (!cleaned) return null;
  if (cleaned in INFO_PAGE_NAV) {
    return cleaned as InfoPageId;
  }
  return null;
}

export function getInfoPageHash(page: InfoPageId): string {
  return INFO_PAGE_NAV[page].hash;
}
