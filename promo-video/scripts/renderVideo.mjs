import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderMedia, selectComposition } from '@remotion/renderer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'out');
fs.mkdirSync(outDir, { recursive: true });
const outMp4 = path.join(outDir, 'koma-booth-reels-9x16.mp4');

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const browserExecutable = CHROME_CANDIDATES.find((p) => fs.existsSync(p)) ?? null;

console.log('[KOMA Promo Render] Bundling composition...');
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

  console.log(
    `[KOMA Promo Render] Rendering ${composition.width}×${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames)...`,
  );

  let lastPct = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    pixelFormat: 'yuv420p',
    crf: 16,
    imageFormat: 'jpeg',
    jpegQuality: 95,
    audioCodec: 'aac',
    audioBitrate: '256k',
    outputLocation: outMp4,
    puppeteerInstance: browser,
    concurrency: 1,
    port: 3456,
    onProgress: ({ progress, stitchStage }) => {
      const pct = Math.floor(progress * 10) * 10;
      if (pct !== lastPct) {
        lastPct = pct;
        console.log(`[KOMA Promo Render] ${pct}% (${stitchStage})`);
      }
    },
  });
} finally {
  await browser.close({ silent: true });
}

console.log(`[KOMA Promo Render] Applying BT.709 +faststart mastering pass...`);
const rawMp4 = path.join(outDir, 'koma-booth-reels-9x16.raw.mp4');
fs.renameSync(outMp4, rawMp4);
const ff = spawnSync(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'warning',
    '-y',
    '-i',
    rawMp4,
    '-c:v',
    'libx264',
    '-profile:v',
    'high',
    '-level',
    '4.2',
    '-crf',
    '17',
    '-preset',
    'medium',
    '-pix_fmt',
    'yuv420p',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    outMp4,
  ],
  { stdio: 'inherit' },
);
if (ff.status === 0 && fs.existsSync(outMp4)) {
  fs.rmSync(rawMp4, { force: true });
} else {
  fs.renameSync(rawMp4, outMp4);
}

console.log(`[KOMA Promo Render] Complete -> ${outMp4}`);
