import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/newsreader/400-italic.css';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/500.css';

export const FONT_SERIF = '"Newsreader", Georgia, serif';
export const FONT_SANS = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
export const FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

let fontsReadyPromise: Promise<void> | null = null;

export function ensureStudioFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) {
    return Promise.resolve();
  }
  if (!fontsReadyPromise) {
    fontsReadyPromise = Promise.all([
      document.fonts.load('400 48px "Newsreader"'),
      document.fonts.load('italic 400 48px "Newsreader"'),
      document.fonts.load('500 24px "IBM Plex Sans"'),
      document.fonts.load('500 18px "IBM Plex Mono"'),
      document.fonts.ready,
    ]).then(() => undefined);
  }
  return fontsReadyPromise;
}
