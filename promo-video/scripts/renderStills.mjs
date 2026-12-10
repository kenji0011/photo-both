import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'out', 'stills');
fs.mkdirSync(outDir, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const browserExecutable = CHROME_CANDIDATES.find((p) => fs.existsSync(p)) ?? null;

const KEYFRAMES = [
  { name: '01-entrance.png', frame: 68 },
  { name: '02-capture-countdown.png', frame: 162 },
  { name: '03-capture-snaps.png', frame: 334 },
  { name: '04-frames-cinema.png', frame: 484 },
  { name: '05-frames-valentine.png', frame: 556 },
  { name: '06-duo-split.png', frame: 718 },
  { name: '07-duo-grid.png', frame: 794 },
  { name: '08-dispenser-drop.png', frame: 912 },
  { name: '09-dispenser-done.png', frame: 982 },
  { name: '10-outro-qr.png', frame: 1096 },
];

console.log('[Still QA] Bundling Remotion composition...');
const serveUrl = await bundle({
  entryPoint: path.join(rootDir, 'src', 'index.ts'),
  publicDir: path.join(rootDir, 'public'),
});

const browser = await openBrowser('chrome', {
  chromiumOptions: { enableMultiProcessOnLinux: true },
});

try {
  const composition = await selectComposition({
    serveUrl,
    id: 'KomaBoothReels',
    puppeteerInstance: browser,
  });

  for (const kf of KEYFRAMES) {
    const output = path.join(outDir, kf.name);
    await renderStill({
      composition,
      serveUrl,
      output,
      frame: kf.frame,
      imageFormat: 'png',
      puppeteerInstance: browser,
    });
    console.log(`[Still QA] Exported f${kf.frame} -> ${kf.name}`);
  }
} finally {
  await browser.close({ silent: true });
}

console.log(`[Still QA] Done — ${KEYFRAMES.length} stills in ${outDir}`);
