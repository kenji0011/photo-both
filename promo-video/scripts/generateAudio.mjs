/**
 * Deterministic 48 kHz 16-bit Stereo Audio Master for KOMA Booth 9:16 Reels Promo.
 *
 * Layers:
 *  1. Authentic KOMA Booth physical-modeling foley (ported directly from src/lib/sound.ts):
 *     - Sample-accurate 35mm mechanical SLR shutter ("k-t-CHIK!")
 *     - Warm wooden-studio countdown ticks (3 · 2 · 1)
 *     - Crisp mechanical detent clicks for every collector photocard flip
 *     - Thermal print dispenser motor whir + velvet cardstock friction + release tap
 *  2. Tasteful, 100% copyright-safe Seoul/Tokyo analog lo-fi Rhodes & vinyl studio bed:
 *     - 100 BPM (exact frame-locked to 60fps: 36 frames/beat, 144 frames/bar, 8 bars = 19.20s)
 *     - Warm Rhodes chords (Fmaj9 -> Em7(9) -> Dm9 -> Cmaj9), mellow bass, gentle vinyl crackle
 *     - Subtle sidechain ducking on shutter & dispenser hits + soft master limiting (~ -14 LUFS)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_WAV = path.resolve(__dirname, '../public/audio/koma-promo-master.wav');

const SR = 48000;
const FPS = 60;
const TOTAL_FRAMES = 1152; // 19.20s exact (8 bars @ 100 BPM)
const DURATION = TOTAL_FRAMES / FPS;
const TOTAL_SAMPLES = Math.round(SR * DURATION);

const frameToSec = (f) => f / FPS;

// Deterministic PRNG for reproducible mastering
function createRng(seedInit) {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 4294967296) * 2 - 1;
  };
}

/**
 * Port of KOMA Booth's sample-accurate mechanical 35mm SLR shutter ("k-t-CHIK!")
 * from src/lib/sound.ts.
 */
function buildMechanicalShutterStereo(sr, seedOffset = 0) {
  const duration = 0.145;
  const length = Math.floor(sr * duration);
  const rand = createRng(0x51a7c0de + seedOffset * 97);
  const mono = new Float32Array(length);

  const addImpact = (tStart, opts) => {
    const startIdx = Math.floor(tStart * sr);
    const maxSamples = Math.min(length - startIdx, Math.floor(0.065 * sr));
    if (maxSamples <= 0) return;

    let prevRaw = 0;
    let hpState = 0;

    for (let i = 0; i < maxSamples; i++) {
      const dt = i / sr;
      const spike =
        opts.clickAmp *
        Math.exp(-dt / opts.clickTau) *
        Math.sin(2 * Math.PI * 1900 * dt + 0.35);

      const raw = rand();
      hpState = opts.hpAlpha * (hpState + raw - prevRaw);
      prevRaw = raw;
      const friction = hpState * opts.noiseAmp * Math.exp(-dt / opts.noiseTau);

      let modalSum = 0;
      for (const mode of opts.modes) {
        if (dt > mode.tau * 5.5) continue;
        modalSum +=
          mode.amp *
          Math.exp(-dt / mode.tau) *
          Math.sin(2 * Math.PI * mode.freq * dt + mode.phase);
      }

      mono[startIdx + i] += spike + friction + modalSum;
    }
  };

  // 1. Mirror-up release pin ("k-")
  addImpact(0.0, {
    clickAmp: 0.24,
    clickTau: 0.0014,
    noiseAmp: 0.22,
    noiseTau: 0.0042,
    hpAlpha: 0.78,
    modes: [
      { freq: 178, tau: 0.011, amp: 0.34, phase: 0.1 },
      { freq: 356, tau: 0.0065, amp: 0.2, phase: 0.6 },
      { freq: 1840, tau: 0.0038, amp: 0.18, phase: 1.2 },
      { freq: 3680, tau: 0.0024, amp: 0.2, phase: 0.4 },
    ],
  });

  // 2. First titanium blade latch ("-t-")
  addImpact(0.012, {
    clickAmp: 0.2,
    clickTau: 0.0011,
    noiseAmp: 0.18,
    noiseTau: 0.003,
    hpAlpha: 0.85,
    modes: [
      { freq: 2620, tau: 0.003, amp: 0.22, phase: 0.3 },
      { freq: 4460, tau: 0.002, amp: 0.19, phase: 1.7 },
      { freq: 6150, tau: 0.0015, amp: 0.12, phase: 0.9 },
    ],
  });

  // 3. Second curtain slam & mirror seat ("-CHIK!")
  addImpact(0.042, {
    clickAmp: 0.44,
    clickTau: 0.0016,
    noiseAmp: 0.34,
    noiseTau: 0.0062,
    hpAlpha: 0.82,
    modes: [
      { freq: 205, tau: 0.014, amp: 0.38, phase: 0.0 },
      { freq: 468, tau: 0.0085, amp: 0.25, phase: 0.5 },
      { freq: 1240, tau: 0.0065, amp: 0.22, phase: 1.1 },
      { freq: 2480, tau: 0.0052, amp: 0.3, phase: 0.2 },
      { freq: 3960, tau: 0.0036, amp: 0.27, phase: 1.8 },
      { freq: 5720, tau: 0.0022, amp: 0.17, phase: 0.7 },
    ],
  });

  // 4. Mirror-foam rebound micro-tick
  addImpact(0.076, {
    clickAmp: 0.08,
    clickTau: 0.001,
    noiseAmp: 0.08,
    noiseTau: 0.003,
    hpAlpha: 0.8,
    modes: [
      { freq: 152, tau: 0.008, amp: 0.1, phase: 0.4 },
      { freq: 1640, tau: 0.0024, amp: 0.09, phase: 0.9 },
      { freq: 3320, tau: 0.0018, amp: 0.07, phase: 1.5 },
    ],
  });

  let maxAbs = 0.001;
  for (let i = 0; i < length; i++) {
    mono[i] = Math.tanh(mono[i] * 1.12);
    maxAbs = Math.max(maxAbs, Math.abs(mono[i]));
  }
  const norm = 0.92 / maxAbs;
  const stereoOffset = Math.max(1, Math.round(sr * 0.00032));
  const fadeOut = Math.floor(sr * 0.016);
  const L = new Float32Array(length);
  const R = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const tail = i > length - fadeOut ? (length - i) / fadeOut : 1;
    const sL = mono[i] * norm * tail;
    const sR = (i >= stereoOffset ? mono[i - stereoOffset] : 0) * norm * tail;
    L[i] = sL;
    R[i] = sR * 0.96 + sL * 0.04;
  }
  return { L, R };
}

/** Warm wooden-studio countdown tick (dry walnut/camera-dial impulse) */
function addCountdownTick(L, R, timeSec, accent = 1.0) {
  const start = Math.floor(timeSec * SR);
  const len = Math.floor(0.055 * SR);
  const rand = createRng(Math.floor(timeSec * 1000) + 13);
  for (let i = 0; i < len && start + i < TOTAL_SAMPLES; i++) {
    const dt = i / SR;
    const body =
      0.52 * Math.exp(-dt / 0.0075) * Math.sin(2 * Math.PI * (760 * accent) * dt) +
      0.34 * Math.exp(-dt / 0.0042) * Math.sin(2 * Math.PI * (1420 * accent) * dt) +
      0.16 * Math.exp(-dt / 0.002) * rand();
    const s = body * 0.34;
    L[start + i] += s * 0.98;
    R[start + i] += s * 1.02;
  }
}

/** Tactile cardstock / mechanical aperture detent click for theme card flips */
function addDetentClick(L, R, timeSec, pan = 0, pitchMul = 1.0) {
  const start = Math.floor(timeSec * SR);
  const len = Math.floor(0.045 * SR);
  const rand = createRng(Math.floor(timeSec * 10000) + 77);
  const gL = Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = Math.sin(((pan + 1) * Math.PI) / 4);
  let lp = 0;
  for (let i = 0; i < len && start + i < TOTAL_SAMPLES; i++) {
    const dt = i / SR;
    const raw = rand();
    lp = lp * 0.72 + raw * 0.28;
    const paperFlick = lp * 0.26 * Math.exp(-dt / 0.011);
    const click =
      0.42 * Math.exp(-dt / 0.0024) * Math.sin(2 * Math.PI * 1950 * pitchMul * dt) +
      0.24 * Math.exp(-dt / 0.005) * Math.sin(2 * Math.PI * 520 * pitchMul * dt);
    const s = (paperFlick + click) * 0.3;
    L[start + i] += s * gL;
    R[start + i] += s * gR;
  }
}

/** Mechanical thermal print dispenser motor + velvet cardstock advance + release tap */
function addDispenserSequence(L, R, startSec, releaseSec) {
  const startIdx = Math.floor(startSec * SR);
  const dur = releaseSec - startSec;
  const len = Math.floor(dur * SR);
  const rand = createRng(0x9a10beef);

  let b0 = 0, b1 = 0, b2 = 0, brown = 0;
  for (let i = 0; i < len && startIdx + i < TOTAL_SAMPLES; i++) {
    const dt = i / SR;
    const progress = dt / dur;

    // Gentle ramp in & ramp out envelope
    const env =
      Math.min(1, dt / 0.06) *
      Math.min(1, Math.max(0, (dur - dt) / 0.08));

    // Stepped roller cadence (3 smooth mechanical feed waves)
    const stepPulse = 0.76 + 0.24 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * 3.15 * dt - 0.6), 1.4);

    // Subtle brushed DC stepper hum (soft warm harmonics, zero harsh buzz)
    const motor =
      0.16 * Math.sin(2 * Math.PI * (148 + progress * 8) * dt) +
      0.09 * Math.sin(2 * Math.PI * (296 + progress * 16) * dt) +
      0.045 * Math.sin(2 * Math.PI * 592 * dt);

    // Velvet matte cardstock sliding against darkroom slot lip (filtered pink/brown noise)
    const w = rand();
    b0 = 0.99 * b0 + w * 0.08;
    b1 = 0.95 * b1 + w * 0.12;
    b2 = 0.84 * b2 + w * 0.16;
    brown = (brown + 0.03 * w) / 1.03;
    const paperSlide = (b0 + b1 * 0.7 + b2 * 0.35 + brown * 1.4) * 0.18;

    const sig = (motor * 0.65 + paperSlide) * env * stepPulse * 0.42;
    L[startIdx + i] += sig * 0.96;
    R[startIdx + i] += sig * 1.04;
  }

  // Crisp paper-drop release click at finish
  addDetentClick(L, R, releaseSec, 0.05, 0.85);
}

/** Add a stereo buffer into master mix with pan & gain */
function mixStereo(L, R, clip, timeSec, gain = 1.0, pan = 0.0) {
  const start = Math.floor(timeSec * SR);
  const gL = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  const gR = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  for (let i = 0; i < clip.L.length && start + i < TOTAL_SAMPLES; i++) {
    L[start + i] += clip.L[i] * gL;
    R[start + i] += clip.R[i] * gR;
  }
}

/** Convert MIDI note number to Hz */
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** Synthesize a warm, mellow Fender Rhodes electric piano chord */
function addRhodesChord(L, R, startSec, durSec, midiNotes, velocity = 0.16) {
  const startIdx = Math.floor(startSec * SR);
  const len = Math.floor((durSec + 0.55) * SR);

  for (let nIdx = 0; nIdx < midiNotes.length; nIdx++) {
    const f0 = midiToHz(midiNotes[nIdx]);
    // Gentle voice humanization (14ms strum across keys) & soft stereo spread
    const strumOffset = Math.floor(nIdx * 0.014 * SR);
    const pan = ((nIdx / Math.max(1, midiNotes.length - 1)) - 0.5) * 0.46;
    const gL = Math.cos(((pan + 1) * Math.PI) / 4);
    const gR = Math.sin(((pan + 1) * Math.PI) / 4);

    for (let i = 0; i < len; i++) {
      const idx = startIdx + strumOffset + i;
      if (idx >= TOTAL_SAMPLES) break;
      const dt = i / SR;

      const attack = 1 - Math.exp(-dt / 0.011);
      const decay = Math.exp(-dt / 2.35);
      const release = dt > durSec ? Math.exp(-(dt - durSec) / 0.18) : 1;
      const env = attack * decay * release;
      if (env < 1e-4) continue;

      // Warm electric-piano tine bell transient + woody fundamental
      const tineEnv = Math.exp(-dt / 0.055);
      const fmIndex = 0.32 * tineEnv;
      const fundamental = Math.sin(2 * Math.PI * f0 * dt + fmIndex * Math.sin(2 * Math.PI * f0 * 3.0 * dt));
      const secondHarm = 0.16 * Math.sin(2 * Math.PI * f0 * 2.0 * dt) * Math.exp(-dt / 0.8);
      const bark = 0.05 * Math.sin(2 * Math.PI * f0 * 4.0 * dt) * tineEnv;

      // Subtle analog stereo suitcase tremolo (3.1 Hz)
      const tremL = 0.88 + 0.12 * Math.sin(2 * Math.PI * 3.1 * (startSec + dt));
      const tremR = 0.88 + 0.12 * Math.sin(2 * Math.PI * 3.1 * (startSec + dt) + Math.PI * 0.75);

      const sample = (fundamental + secondHarm + bark) * env * (velocity / Math.sqrt(midiNotes.length));
      L[idx] += sample * gL * tremL;
      R[idx] += sample * gR * tremR;
    }
  }
}

/** Mellow upright/warm sine bass note */
function addWarmBass(L, R, startSec, durSec, midiNote, gain = 0.16) {
  const startIdx = Math.floor(startSec * SR);
  const len = Math.floor((durSec + 0.18) * SR);
  const f0 = midiToHz(midiNote);
  for (let i = 0; i < len && startIdx + i < TOTAL_SAMPLES; i++) {
    const dt = i / SR;
    const attack = 1 - Math.exp(-dt / 0.014);
    const decay = Math.exp(-dt / 1.45);
    const release = dt > durSec ? Math.exp(-(dt - durSec) / 0.08) : 1;
    const env = attack * decay * release;
    const sig =
      (Math.sin(2 * Math.PI * f0 * dt) +
        0.22 * Math.sin(2 * Math.PI * f0 * 2 * dt) * Math.exp(-dt / 0.25)) *
      env *
      gain;
    L[startIdx + i] += sig;
    R[startIdx + i] += sig;
  }
}

/** Soft muted lo-fi felt kick & brushed snare groove */
function addFeltKick(L, R, startSec, gain = 0.22) {
  const startIdx = Math.floor(startSec * SR);
  const len = Math.floor(0.22 * SR);
  let phase = 0;
  for (let i = 0; i < len && startIdx + i < TOTAL_SAMPLES; i++) {
    const dt = i / SR;
    const freq = 48 + 78 * Math.exp(-dt / 0.022);
    phase += (2 * Math.PI * freq) / SR;
    const env = (1 - Math.exp(-dt / 0.004)) * Math.exp(-dt / 0.085);
    const s = Math.sin(phase) * env * gain;
    L[startIdx + i] += s;
    R[startIdx + i] += s;
  }
}

function addBrushedSnare(L, R, startSec, gain = 0.075) {
  const startIdx = Math.floor(startSec * SR);
  const len = Math.floor(0.14 * SR);
  const rand = createRng(Math.floor(startSec * 10000) + 555);
  let lp = 0, hp = 0, prev = 0;
  for (let i = 0; i < len && startIdx + i < TOTAL_SAMPLES; i++) {
    const dt = i / SR;
    const w = rand();
    hp = 0.86 * (hp + w - prev);
    prev = w;
    lp = lp * 0.55 + hp * 0.45;
    const env = Math.min(1, dt / 0.005) * Math.exp(-dt / 0.048);
    const s = lp * env * gain;
    L[startIdx + i] += s * 0.94;
    R[startIdx + i] += s * 1.06;
  }
}

function addShakerTick(L, R, startSec, gain = 0.026) {
  const startIdx = Math.floor(startSec * SR);
  const len = Math.floor(0.055 * SR);
  const rand = createRng(Math.floor(startSec * 10000) + 999);
  let hp = 0, prev = 0;
  for (let i = 0; i < len && startIdx + i < TOTAL_SAMPLES; i++) {
    const dt = i / SR;
    const w = rand();
    hp = 0.91 * (hp + w - prev);
    prev = w;
    const env = Math.min(1, dt / 0.006) * Math.exp(-dt / 0.016);
    const s = hp * env * gain;
    L[startIdx + i] += s * 1.08;
    R[startIdx + i] += s * 0.92;
  }
}

/** Add subtle 68ms wooden-studio early reflections to foley bus */
function applyStudioMicroRoom(L, R) {
  const taps = [
    { ms: 8.5, gL: 0.085, gR: 0.055 },
    { ms: 16.2, gL: 0.05, gR: 0.078 },
    { ms: 27.8, gL: 0.055, gR: 0.038 },
    { ms: 44.5, gL: 0.026, gR: 0.034 },
  ];
  const outL = new Float32Array(L);
  const outR = new Float32Array(R);
  for (const tap of taps) {
    const d = Math.floor((tap.ms / 1000) * SR);
    for (let i = d; i < TOTAL_SAMPLES; i++) {
      outL[i] += L[i - d] * tap.gL;
      outR[i] += R[i - d] * tap.gR;
    }
  }
  return { L: outL, R: outR };
}

/** Write 48 kHz 16-bit Stereo PCM WAV */
function writeWav16Stereo(filePath, L, R, sr) {
  const numSamples = L.length;
  const dataBytes = numSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM
  buf.writeUInt16LE(1, 20); // Linear PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const sL = Math.max(-1, Math.min(1, L[i]));
    const sR = Math.max(-1, Math.min(1, R[i]));
    buf.writeInt16LE(Math.round(sL * 32767), offset);
    buf.writeInt16LE(Math.round(sR * 32767), offset + 2);
    offset += 4;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buf);
}

// =========================================================================
// RENDER MASTER TRACK (19.20s @ 48 kHz Stereo)
// =========================================================================

const bedL = new Float32Array(TOTAL_SAMPLES);
const bedR = new Float32Array(TOTAL_SAMPLES);
const foleyL = new Float32Array(TOTAL_SAMPLES);
const foleyR = new Float32Array(TOTAL_SAMPLES);

const BEAT_SEC = 0.6; // 100 BPM exact

// 1. Subtle Warm Analog Vinyl Noise & Crackle Bed (Seoul café / wooden studio floor)
{
  const rand = createRng(0x00c0ffee);
  let pink0 = 0, pink1 = 0, pink2 = 0;
  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    const t = i / SR;
    const w = rand();
    pink0 = 0.996 * pink0 + w * 0.04;
    pink1 = 0.97 * pink1 + w * 0.06;
    pink2 = 0.88 * pink2 + w * 0.05;
    const hiss = (pink0 + pink1 + pink2) * 0.0085;
    // Rare tiny dusty analog micro-crackle
    const crack = Math.abs(w) > 0.99935 ? (w > 0 ? 1 : -1) * 0.028 : 0;
    const fadeIn = Math.min(1, t / 0.65);
    const fadeOut = Math.min(1, Math.max(0, (DURATION - t) / 1.1));
    bedL[i] += (hiss + crack) * fadeIn * fadeOut;
    bedR[i] += (hiss * 0.94 - crack * 0.4) * fadeIn * fadeOut;
  }
}

// 2. Warm Lo-Fi Jazz/Neo-Soul Rhodes Progression (8 bars @ 100 BPM = 19.20s)
//    Bar 1: Fmaj9 | Bar 2: Em7(9) | Bar 3: Dm9 | Bar 4: Cmaj9
//    Bar 5: Fmaj9 | Bar 6: Em7(9) | Bar 7: Dm9 | Bar 8: Cmaj9 (warm final resolve)
const chords = [
  { bar: 0, dur: 2.35, notes: [53, 60, 64, 67, 69], bass: 41 }, // Fmaj9
  { bar: 1, dur: 2.35, notes: [52, 59, 62, 66, 67], bass: 40 }, // Em7(9)
  { bar: 2, dur: 2.35, notes: [50, 57, 60, 64, 69], bass: 38 }, // Dm9
  { bar: 3, dur: 2.35, notes: [48, 55, 59, 62, 64], bass: 36 }, // Cmaj9
  { bar: 4, dur: 2.35, notes: [53, 60, 64, 67, 72], bass: 41 }, // Fmaj9 (lifted top note for Act 3!)
  { bar: 5, dur: 2.35, notes: [52, 59, 62, 66, 71], bass: 40 }, // Em9
  { bar: 6, dur: 2.35, notes: [50, 57, 60, 64, 69], bass: 38 }, // Dm9
  { bar: 7, dur: 2.1, notes: [48, 55, 59, 62, 67], bass: 36 }, // Cmaj9 resolve
];

for (const c of chords) {
  const t = c.bar * 4 * BEAT_SEC;
  // Slightly gentler during Act 5 dispenser & Act 6 calm outro
  const chordVel = c.bar === 7 ? 0.145 : c.bar === 6 ? 0.15 : 0.185;
  addRhodesChord(bedL, bedR, t, c.dur, c.notes, chordVel);
  // Subtle syncopated 2nd ghost chord pulse on beat 3.5 for bars 1..5
  if (c.bar >= 1 && c.bar <= 5) {
    addRhodesChord(bedL, bedR, t + 2.5 * BEAT_SEC, 0.72, c.notes.slice(1), 0.085);
  }
  addWarmBass(bedL, bedR, t, 1.4, c.bass, c.bar === 7 ? 0.13 : 0.165);
  if (c.bar >= 1 && c.bar <= 5) {
    addWarmBass(bedL, bedR, t + 2.5 * BEAT_SEC, 0.75, c.bass + 7, 0.095);
  }
}

// 3. Understated Lo-Fi Felt Percussion Groove (enters gently Bar 2, pulls back cleanly for Bar 7-8)
for (let bar = 1; bar <= 6; bar++) {
  const tBar = bar * 4 * BEAT_SEC;
  const grooveScale = bar === 6 ? 0.55 : 1.0;

  // Soft felt kick on beats 1 and 3.5
  addFeltKick(bedL, bedR, tBar, 0.21 * grooveScale);
  if (bar <= 5) {
    addFeltKick(bedL, bedR, tBar + 2.5 * BEAT_SEC, 0.15 * grooveScale);
  }

  // Brushed snare on beats 2 and 4
  addBrushedSnare(bedL, bedR, tBar + 1 * BEAT_SEC, 0.072 * grooveScale);
  if (bar <= 5) {
    addBrushedSnare(bedL, bedR, tBar + 3 * BEAT_SEC, 0.076 * grooveScale);
  }

  // Light swung 8th shaker
  for (let step = 0; step < 8; step++) {
    const swing = step % 2 === 1 ? 0.022 : 0;
    addShakerTick(
      bedL,
      bedR,
      tBar + step * 0.5 * BEAT_SEC + swing,
      (step % 2 === 0 ? 0.024 : 0.015) * grooveScale,
    );
  }
}

// 4. Authentic KOMA Booth Physical-Modeling Foley Cues (exact frame sync!)
// Act 1 gentle paper-settle flick as sample strip drops in (f16)
addDetentClick(foleyL, foleyR, frameToSec(18), 0.0, 0.72);

// Act 2 wooden-studio countdown ticks (3 · 2 · 1)
addCountdownTick(foleyL, foleyR, frameToSec(144), 0.94);
addCountdownTick(foleyL, foleyR, frameToSec(180), 1.0);
addCountdownTick(foleyL, foleyR, frameToSec(216), 1.12);

// Act 2 four beat-locked mechanical SLR shutter clicks ("k-t-CHIK!")
const snapFrames = [252, 288, 324, 360];
snapFrames.forEach((f, idx) => {
  const shutter = buildMechanicalShutterStereo(SR, idx + 1);
  mixStereo(foleyL, foleyR, shutter, frameToSec(f), 0.88, (idx % 2 === 0 ? -0.06 : 0.06));
});

// Act 3 crisp mechanical detent clicks on every collector photocard flip
const themeFlipFrames = [468, 504, 540, 576, 612, 648];
themeFlipFrames.forEach((f, idx) => {
  addDetentClick(
    foleyL,
    foleyR,
    frameToSec(f),
    idx % 2 === 0 ? -0.14 : 0.14,
    0.92 + idx * 0.035,
  );
});

// Act 4 Duo Booth stereo pair of mechanical SLR snaps (YOU left, FRIEND right)
mixStereo(foleyL, foleyR, buildMechanicalShutterStereo(SR, 10), frameToSec(756), 0.82, -0.32);
mixStereo(foleyL, foleyR, buildMechanicalShutterStereo(SR, 11), frameToSec(761), 0.82, 0.32);

// Act 5 authentic mechanical print dispenser whir + velvet slide + drop release
addDispenserSequence(foleyL, foleyR, frameToSec(842), frameToSec(954));

// Act 6 final calm soft mechanical detent as QR & live URL lock into place
addDetentClick(foleyL, foleyR, frameToSec(1052), 0.0, 0.82);

// Add KOMA Booth's subtle wooden-studio early reflections to foley bus
const foleyRoom = applyStudioMicroRoom(foleyL, foleyR);

// 5. Sidechain-duck the music bed subtly around shutter & dispenser transients + Master Mix
const duckEnv = new Float32Array(TOTAL_SAMPLES).fill(1.0);
const applyDuck = (centerSec, depth, attackSec, releaseSec) => {
  const s0 = Math.max(0, Math.floor((centerSec - attackSec) * SR));
  const sPeak = Math.floor(centerSec * SR);
  const s1 = Math.min(TOTAL_SAMPLES - 1, Math.floor((centerSec + releaseSec) * SR));
  for (let i = s0; i <= s1; i++) {
    let k = 0;
    if (i < sPeak) {
      k = (i - s0) / Math.max(1, sPeak - s0);
    } else {
      k = Math.exp(-(i - sPeak) / (releaseSec * 0.35 * SR));
    }
    duckEnv[i] = Math.min(duckEnv[i], 1 - depth * k);
  }
};

for (const f of [...snapFrames, 756]) {
  applyDuck(frameToSec(f), 0.34, 0.012, 0.24);
}
// Gentle bed dip while dispenser feeds strip so mechanical motor & paper slide shine
for (let i = Math.floor(frameToSec(842) * SR); i < Math.floor(frameToSec(960) * SR); i++) {
  duckEnv[i] = Math.min(duckEnv[i], 0.72);
}

const masterL = new Float32Array(TOTAL_SAMPLES);
const masterR = new Float32Array(TOTAL_SAMPLES);

// Warm single-pole gentle high-shelf tame on music bed for analog cohesion
let bedLpL = 0;
let bedLpR = 0;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const t = i / SR;
  const masterFadeOut = t > DURATION - 0.55 ? Math.max(0, (DURATION - t) / 0.55) : 1;
  const masterFadeIn = Math.min(1, t / 0.08);

  bedLpL = bedLpL * 0.28 + bedL[i] * 0.72;
  bedLpR = bedLpR * 0.28 + bedR[i] * 0.72;

  const mixL = (bedLpL * duckEnv[i] * 1.48 + foleyRoom.L[i] * 1.18) * masterFadeIn * masterFadeOut;
  const mixR = (bedLpR * duckEnv[i] * 1.48 + foleyRoom.R[i] * 1.18) * masterFadeIn * masterFadeOut;

  // Soft analog tape saturation + true-peak ceiling (-1.0 dBTP ~ 0.89)
  masterL[i] = Math.tanh(mixL * 1.45) * 0.89;
  masterR[i] = Math.tanh(mixR * 1.45) * 0.89;
}

writeWav16Stereo(OUT_WAV, masterL, masterR, SR);
console.log(
  `[KOMA Audio Master] Wrote ${OUT_WAV} (${DURATION.toFixed(2)}s, ${SR} Hz Stereo 16-bit PCM)`,
);
