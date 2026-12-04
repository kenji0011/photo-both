# KOMA BOOTH — Editorial Analog Photo Kiosk

A responsive, 100% client-side online photobooth for desktop webcams and mobile selfie/rear cameras. Built with **Vite + React + TypeScript + Tailwind CSS**, HTML5 Canvas, Web Audio API, and `gifenc` — zero servers, zero cloud uploads.

## Features
- **Editorial Analog Kiosk UI:** Warm archival paper (`#F4F1EA`), matte darkroom viewfinder (`#161513`), shutter vermilion (`#D9381E`), `Instrument Serif` + `IBM Plex Mono`.
- **4 Studio Layouts:** `4-Cut Strip (1×4)`, `3-Cut Strip (1×3)`, `2×2 Studio Grid`, and `Single Polaroid`.
- **Live Camera + Upload Fallback:** Front/rear camera toggle, mirror toggle, `3s` / `5s` / `Manual` countdowns, Web Audio mechanical shutter click (with mute), individual frame retake, and instant file upload fallback.
- **5 Cross-Browser Film Stocks:** `RAW`, `ILFORD B&W`, `KODAK GOLD`, `SEOUL SOFT`, and `1998 CAM` (pixel-accurate Canvas grading for iOS Safari, Android, and desktop parity).
- **1.5-Second Live Burst Animated Strip:** Continuously records a rolling 1.5s motion burst before every camera snap, plays live inside the Print Dispenser, and exports as an **Animated GIF** or a **9:16 Instagram/TikTok Story Video**.
- **Print Dispenser & Customization Desk:** 6 paper finishes (including `Olive Contact Sheet` with 35mm sprocket holes), custom footer note, quartz orange/mono analog date stamp, frame numbers (`01A`–`04A`), film grain, light dust, minimalist vector stamps, and high-res PNG (`1200px+`) download.

## Local Development

```bash
npm install
npm run dev
```

Run tests and production typecheck/build:

```bash
npm test
npm run build
```

## Deploy for Free on Vercel

Camera access (`getUserMedia`) on mobile devices requires HTTPS, which Vercel provides automatically for free:

### Option A: GitHub + Vercel (Recommended — Auto-Deploys on Push)
1. Push this folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel automatically detects Vite (`npm run build` → `dist/`) and reads `vercel.json`.
4. Click **Deploy** — you'll get a live `https://<your-project>.vercel.app` link ready for desktop & mobile!

### Option B: Direct CLI Deploy (No GitHub Needed)
```bash
npx vercel
```
Follow the prompts to link and deploy directly to a free HTTPS preview/production URL (`npx vercel --prod` for production).
