export type DemoStickerId = 'sparkle-star' | 'heart-sketch' | 'santa-hat';

/**
 * Lightweight single-source SVG inner markup for the 3 stickers previewed on the
 * landing page (`RitualPolaroids`), avoiding pulling all 70 stickers into the initial bundle.
 */
export const DEMO_STICKER_SVGS: Record<DemoStickerId, string> = {
  'sparkle-star': `
      <path d="M-6 -36 L4 -12 L28 -2 L4 8 L-6 32 L-16 8 L-40 -2 L-16 -12 Z" fill="#E8C05A"/>
      <path d="M24 -38 L29 -27 L40 -22 L29 -17 L24 -6 L19 -17 L8 -22 L19 -27 Z" fill="#D9381E"/>
      <path d="M22 13 L25.5 20.5 L33 24 L25.5 27.5 L22 35 L18.5 27.5 L11 24 L18.5 20.5 Z" fill="#FAF9F6" stroke="#181715" stroke-width="1.2"/>
    `,
  'heart-sketch': `
      <path d="M0 34 C-44 8,-46 -28,-20 -32 C-6 -34,0 -18,0 -14 C0 -18,6 -34,20 -32 C46 -28,44 8,0 34 Z" fill="#D9381E" stroke="#FAF9F6" stroke-width="3"/>
    `,
  'santa-hat': `
      <path d="M-36 18 C-24 -26,10 -40,36 -10 Q16 -8 12 18 Z" fill="#C92C23" stroke="#6E1410" stroke-width="2.2"/>
      <rect x="-42" y="12" width="64" height="18" rx="9" fill="#FAF8F2" stroke="rgba(24,23,21,0.22)" stroke-width="1.8"/>
      <circle cx="38" cy="-6" r="10" fill="#FAF8F2" stroke="rgba(24,23,21,0.22)" stroke-width="1.8"/>
    `,
};
