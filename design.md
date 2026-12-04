Build a responsive, 100% client-side Online Photobooth web application using HTML5 Canvas, the browser MediaDevices (`getUserMedia`) API, and clean modern frontend code (React / Next.js + Tailwind CSS).

### 1. VISUAL DIRECTION: "EDITORIAL ANALOG KIOSK"
Design the app to feel like a minimalist Seoul/Tokyo self-portrait studio crossed with a tactile 35mm analog camera kiosk.

**STRICT ANTI-AI-SLOP GUARDRAILS (DO NOT VIOLATE):**
- NO purple/blue/pink gradients, NO neon glows, NO glassmorphism/backdrop-blur cards, NO floating SaaS feature grids, NO emoji-stuffed headings, and NO generic marketing landing page sections ("How it works", "Testimonials", "FAQ").
- NO default Inter/Roboto-only typography and NO pure `#000000` or `#FFFFFF` harsh contrast.
- Keep the experience focused, uncluttered, and single-viewport (kiosk-first) on both desktop webcams and mobile selfie cameras.

**DESIGN TOKENS:**
- **Canvas Background:** `#F4F1EA` (warm archival paper) with a subtle CSS/SVG film-grain noise texture (3–4% opacity).
- **Secondary Surface:** `#EAE5DA` (matte warm stone) with crisp `1px solid #D6D0C4` hairline borders.
- **Viewfinder Chassis:** `#161513` (warm darkroom charcoal) framing the live camera feed.
- **Primary Ink:** `#181715` | **Muted Ink:** `#6E6A63`.
- **Signature Accent:** `#D9381E` (shutter vermilion red) — use sparingly ONLY for the shutter button core, live `REC ●` indicator, and registration marks.
- **Typography:**
  - Display / Brand Title: `Instrument Serif` (or `Playfair Display`), regular/italic, tight tracking.
  - UI Labels, Timers, & Film Metadata: `IBM Plex Mono` (or `JetBrains Mono`), `11px–13px`, uppercase, `tracking-widest`, tabular numerals (`tabular-nums`).
- **Borders & Geometry:** Crisp `2px–4px` radii on frames and panels (editorial/hardware feel), fully rounded (`rounded-full`) ONLY for the physical circular shutter button and small toggle pills. Subtle tactile drop-shadows (`0 2px 0 #181715` or soft paper lift on photo strips), never fuzzy glowing shadows.

---

### 2. CORE USER FLOW (3 SEAMLESS STATES)

#### State 1: Kiosk Entrance (Minimalist Cover)
- A clean, full-height split or centered composition.
- Left/Top: Editorial brand title (e.g., *KOMA BOOTH* or *ATELIER 04*), a one-line subtitle (*"Four frames. Processed locally on your device."*), and a bold high-contrast **"STEP INSIDE →"** button.
- Right/Bottom: An interactive, slightly tilted (`-2deg`) realistic sample 4-cut vertical photo strip pinned with a tiny piece of translucent matte tape, featuring film date stamps and crisp borders.
- Tiny monospace footer stamp: `BROWSER-NATIVE · ZERO CLOUD UPLOADS · WEBCAM & MOBILE`.

#### State 2: The Capture Booth (Live Camera Viewfinder)
- **Layout:**
  - Desktop: 2-column studio layout. Left (65%): Matte darkroom viewfinder containing the live video feed. Right (35%): Live vertical "Contact Sheet" preview showing 4 numbered slots (`01`–`04`) that populate in real time as each photo snaps.
  - Mobile: Full-width viewfinder on top, compact horizontal filmstrip thumbnails below, and thumb-reachable shutter bar at the bottom.
- **Viewfinder Details:**
  - Corner L-bracket focus guides (`1px` subtle white/50), live aspect-ratio mask matching the selected layout (`4:3` classic strip or `1:1` square grid), and a tiny blinking red `● READY` / `● CAPTURING` indicator.
  - **Mirror Toggle** (`MIRROR: ON/OFF`, default ON for selfie familiarity, correctly applied to both preview and final canvas capture).
  - **Camera Switch** button for mobile devices (`facingMode: "user"` / `"environment"`) + an **"Upload Photos"** fallback option if a user has no camera or denies permission.
- **Pre-Shoot Controls (Compact Hardware Strip below Viewfinder):**
  - **Layout Picker:** `4-Cut Strip (1×4)`, `3-Cut Strip (1×3)`, `2×2 Grid`, or `Single Polaroid`.
  - **Countdown Timer:** `3s` / `5s` / `Manual` segmented mono toggle.
  - **Live Film Filters (applied via real-time CSS filter preview AND replicated identically on Canvas export):**
    1. `RAW` (Clean natural)
    2. `ILFORD B&W` (High-contrast monochrome + subtle grain)
    3. `KODAK GOLD` (Warm golden shadows, soft contrast)
    4. `SEOUL SOFT` (Brightened, airy pastel skin tones)
    5. `1998 CAM` (Cool cyan tint, slight fade, vintage contrast)
- **Capture Sequence & Micro-Interactions:**
  - Large tactile circular shutter button with a matte ring and `#D9381E` center (presses down physically on click).
  - Large, high-contrast serif/mono countdown (`3... 2... 1...`) overlaid cleanly in the center of the viewfinder.
  - On `0`: Trigger a crisp full-screen white flash animation (`300ms` fade-out) and synthesize a subtle mechanical camera shutter click using the Web Audio API (with a mute toggle).
  - Allow users to **retake an individual frame** by clicking its thumbnail in the contact sheet before proceeding to print, or click **"Retake All"**.

#### State 3: Print Dispenser & Customization Desk
- **Entrance Animation:** When entering this step, display a slim dark horizontal slot ("PHOTO DISPENSER") at the top of the preview column and animate the finished high-res photo strip sliding smoothly downward out of the slot (`1.2s ease-out`) like a real printed strip.
- **Customization Controls (Clean, Tactile Studio Panel):**
  - **Paper / Frame Finish:** `Seoul White` (`#FAF9F6`), `Obsidian Studio` (`#141414`), `Archival Cream` (`#EFE7D6`), `Powder Blue` (`#DCE7F2`), `Cherry Red` (`#B8251E`), and `Olive Contact Sheet` (with subtle film sprocket/registration markings).
  - **Custom Footer Note:** Short text input (e.g., `"NAGCARLAN · 2026"` or custom caption) + toggleable **Analog Date Stamp** (`'26 12 04` in orange-red or muted mono) and **Frame Numbers** (`01A`–`04A`).
  - **Subtle Texture Overlay:** Toggleable `Film Grain` and `Light Dust` rendered onto the final exported canvas.
  - **Minimalist Stamp/Sticker Accent (Optional):** A small curated set of clean vector stamps (tiny star, heart outline, sparkle, "APPROVED" ink stamp, tape strips) that can be toggled on the strip border—keep it tasteful and uncluttered.
- **Export Actions:**
  - **Download High-Res PNG** (render at crisp print resolution, e.g., `1200px`+ height with exact `object-fit: cover` center-cropping so photos are NEVER stretched or distorted).
  - **Start New Session** button.

---

### 3. TECHNICAL REQUIREMENTS
- Handle `getUserMedia` gracefully with clean, helpful states for permission pending, camera blocked, or no camera found (offering instant file upload fallback).
- Properly stop all media stream tracks (`track.stop()`) when leaving the camera view to release the webcam light.
- Ensure exact mathematical center-cropping (`drawImage` source rect calculation) when drawing video frames onto the HTML5 `<canvas>` so both portrait mobile cameras and landscape desktop webcams never squash or stretch faces.
- Include realistic subtle film grain generation on the exported `<canvas>` when film filters are active.
- Ensure smooth 60fps transitions and full mobile responsiveness without horizontal overflow.