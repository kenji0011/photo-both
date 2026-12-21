export type StudioLightMode = 'studio' | 'softbox' | 'warm' | 'dark';

export interface StudioLightPreset {
  id: StudioLightMode;
  label: string;
  description: string;
  swatchHex: string;
  swatchBorderHex: string;
  isDark: boolean;
  /** Shows subtle studio contact-sheet grid only when not maximizing fill luminance */
  showGrid: boolean;
  headerBg: string;
  stageBg: string;
  deckBg: string;
  mobileDockBg: string;
  sidebarBg: string;
  sidebarHeaderBg: string;
  sidebarFooterBg: string;
}

export const STUDIO_LIGHT_ORDER: StudioLightMode[] = [
  'studio',
  'softbox',
  'warm',
  'dark',
];

export const STUDIO_LIGHT_MODES: Record<StudioLightMode, StudioLightPreset> = {
  studio: {
    id: 'studio',
    label: 'Studio',
    description: 'Bright warm archival paper for balanced natural fill light',
    swatchHex: '#F4F1EA',
    swatchBorderHex: 'rgba(24, 23, 21, 0.24)',
    isDark: false,
    showGrid: true,
    headerBg: '#F4F1EA',
    stageBg: '#F4F1EA',
    deckBg: '#EAE5DA',
    mobileDockBg: '#EAE5DA',
    sidebarBg: '#EAE5DA',
    sidebarHeaderBg: 'rgba(244, 241, 234, 0.78)',
    sidebarFooterBg: '#F4F1EA',
  },
  softbox: {
    id: 'softbox',
    label: 'Softbox',
    description: 'Maximum luminous white screen fill for dark or nighttime rooms',
    swatchHex: '#FFFFFF',
    swatchBorderHex: 'rgba(24, 23, 21, 0.22)',
    isDark: false,
    showGrid: false,
    headerBg: '#FFFFFF',
    stageBg: '#FFFFFF',
    deckBg: '#F7F6F3',
    mobileDockBg: '#F7F6F3',
    sidebarBg: '#FAF9F7',
    sidebarHeaderBg: 'rgba(255, 255, 255, 0.88)',
    sidebarFooterBg: '#FFFFFF',
  },
  warm: {
    id: 'warm',
    label: 'Warm',
    description: 'Soft golden tungsten bounce light for warm, flattering skin tones',
    swatchHex: '#FFE7C7',
    swatchBorderHex: 'rgba(120, 74, 30, 0.28)',
    isDark: false,
    showGrid: false,
    headerBg: '#FFF3E2',
    stageBg: '#FFF0DA',
    deckBg: '#F7E5CA',
    mobileDockBg: '#F7E5CA',
    sidebarBg: '#F8E7CE',
    sidebarHeaderBg: 'rgba(255, 243, 226, 0.86)',
    sidebarFooterBg: '#FFF3E2',
  },
  dark: {
    id: 'dark',
    label: 'Darkroom',
    description: 'Low-glare matte charcoal surround for brightly lit rooms',
    swatchHex: '#161513',
    swatchBorderHex: 'rgba(244, 241, 234, 0.35)',
    isDark: true,
    showGrid: true,
    headerBg: '#161513',
    stageBg: '#161513',
    deckBg: '#1B1917',
    mobileDockBg: '#161513',
    sidebarBg: '#EAE5DA',
    sidebarHeaderBg: 'rgba(244, 241, 234, 0.78)',
    sidebarFooterBg: '#F4F1EA',
  },
};
