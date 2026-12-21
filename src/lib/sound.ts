import type { LayoutId } from '../types/booth';

interface AcousticEngine {
  ctx: AudioContext;
  out: GainNode;
  whiteNoise: AudioBuffer;
  pinkNoise: AudioBuffer;
  brownNoise: AudioBuffer;
  shutterBuffer: AudioBuffer;
}

let audioCtx: AudioContext | null = null;
let engine: AcousticEngine | null = null;
let activeDispenserBus: GainNode | null = null;
let unlockRegistered = false;

/** Subtle organic variation so consecutive mechanical clicks never sound robotic */
function jitter(base: number, spread = 0.04): number {
  return base * (1 + (Math.random() * 2 - 1) * spread);
}

/**
 * Generates pre-cached 2-second seamless organic noise buffers:
 * - white: crisp high-frequency metallic/curtain transients
 * - pink (Paul Kellet 7-pole filter): natural paper, cloth, wood, and camera mechanics
 * - brown: warm velvet cardstock friction & damped studio chassis body
 */
function buildNoiseBuffers(ctx: AudioContext): {
  whiteNoise: AudioBuffer;
  pinkNoise: AudioBuffer;
  brownNoise: AudioBuffer;
} {
  const length = Math.max(4096, Math.floor(ctx.sampleRate * 2));
  const whiteNoise = ctx.createBuffer(1, length, ctx.sampleRate);
  const pinkNoise = ctx.createBuffer(1, length, ctx.sampleRate);
  const brownNoise = ctx.createBuffer(1, length, ctx.sampleRate);

  const wData = whiteNoise.getChannelData(0);
  const pData = pinkNoise.getChannelData(0);
  const bData = brownNoise.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let lastBrown = 0;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    wData[i] = white;

    // Paul Kellet precision pink noise filter
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
    pData[i] = Math.max(-1, Math.min(1, pink));

    // Leaky integrated brown noise (velvet paper / rubber-roller body)
    lastBrown = (lastBrown + 0.028 * white) / 1.028;
    bData[i] = Math.max(-1, Math.min(1, lastBrown * 3.1));
  }

  return { whiteNoise, pinkNoise, brownNoise };
}

/**
 * Sample-accurate 44.1kHz/48kHz physical-modeling 35mm mechanical SLR shutter recording
 * ("k-t-CHIK!"): synthesizes sub-millisecond titanium/brass contact transients and
 * tightly damped magnesium camera-chassis modal resonances directly into a cached
 * stereo AudioBuffer so every photo sounds crisp, metallic, and genuinely real
 * (zero static-noise puff or synthetic synth chirp).
 */
function buildMechanicalShutterBuffer(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const duration = 0.135;
  const length = Math.max(2048, Math.floor(sr * duration));
  const buffer = ctx.createBuffer(2, length, sr);

  // Deterministic PRNG so the sculpted mechanical impulse stays consistent & crisp
  let seed = 0x51a7c0de;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 4294967296) * 2 - 1;
  };

  interface ModalMode {
    freq: number;
    tau: number;
    amp: number;
    phase: number;
  }

  const addMechanicalImpact = (
    mono: Float32Array,
    tStart: number,
    opts: {
      clickAmp: number;
      clickTau: number;
      noiseAmp: number;
      noiseTau: number;
      hpAlpha: number;
      modes: ModalMode[];
    },
  ) => {
    const startIdx = Math.floor(tStart * sr);
    const maxSamples = Math.min(length - startIdx, Math.floor(0.06 * sr));
    if (maxSamples <= 0) return;

    let prevRaw = 0;
    let hpState = 0;

    for (let i = 0; i < maxSamples; i++) {
      const dt = i / sr;
      // Sub-millisecond damped metal-on-metal contact pulse (crisp 1.5–4kHz attack, zero Nyquist aliasing)
      const spike =
        opts.clickAmp *
        Math.exp(-dt / opts.clickTau) *
        Math.sin(2 * Math.PI * 1900 * dt + 0.35);

      // Tightly high-passed mechanical blade friction micro-burst (never static-y)
      const raw = rand();
      hpState = opts.hpAlpha * (hpState + raw - prevRaw);
      prevRaw = raw;
      const friction = hpState * opts.noiseAmp * Math.exp(-dt / opts.noiseTau);

      // Inharmonic steel/titanium/magnesium chassis modes (fast 2ms–14ms damping)
      let modalSum = 0;
      for (let m = 0; m < opts.modes.length; m++) {
        const mode = opts.modes[m];
        if (dt > mode.tau * 5.5) continue;
        modalSum +=
          mode.amp *
          Math.exp(-dt / mode.tau) *
          Math.sin(2 * Math.PI * mode.freq * dt + mode.phase);
      }

      mono[startIdx + i] += spike + friction + modalSum;
    }
  };

  const mono = new Float32Array(length);

  // 1. Release pin & damped mirror-up lift (t = 0ms) — "k-"
  addMechanicalImpact(mono, 0.0, {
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

  // 2. First titanium shutter blade latch opening (t = 12ms) — "-t-"
  addMechanicalImpact(mono, 0.012, {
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

  // 3. Second curtain slam & mirror-return seat (t = 42ms) — "-CHIK!" (signature peak)
  addMechanicalImpact(mono, 0.042, {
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

  // 4. Tiny damped mirror-foam rebound micro-tick (t = 76ms)
  addMechanicalImpact(mono, 0.076, {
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

  // Soft warm analog saturation + peak normalize + subtle micro-stereo width (0.35ms Haas)
  let maxAbs = 0.001;
  for (let i = 0; i < length; i++) {
    mono[i] = Math.tanh(mono[i] * 1.12);
    const a = Math.abs(mono[i]);
    if (a > maxAbs) maxAbs = a;
  }

  const norm = 0.9 / maxAbs;
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const stereoOffset = Math.max(1, Math.round(sr * 0.00032));
  const fadeOutSamples = Math.floor(sr * 0.015);

  for (let i = 0; i < length; i++) {
    const tailFade =
      i > length - fadeOutSamples ? (length - i) / fadeOutSamples : 1;
    const sampleL = mono[i] * norm * tailFade;
    const sampleR =
      (i >= stereoOffset ? mono[i - stereoOffset] : 0) * norm * tailFade;
    left[i] = sampleL;
    right[i] = sampleR * 0.96 + sampleL * 0.04;
  }

  return buffer;
}

/**
 * Generates a natural 68ms small wooden-studio early-reflection impulse response.
 * Mixing ~14% of this dry-warm micro-room turns sterile synthesis into tangible
 * physical objects sitting on a real desk.
 */
function buildStudioRoomImpulse(ctx: AudioContext): AudioBuffer {
  const duration = 0.068;
  const length = Math.max(512, Math.floor(ctx.sampleRate * duration));
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Fast natural early-reflection decay with damped high frequencies
      const env = Math.pow(1 - t, 3.4);
      const raw = (Math.random() * 2 - 1) * env;
      // One-pole low-pass warmth (~3.8kHz wooden room absorption)
      lp = lp * 0.58 + raw * 0.42;
      // Slight pre-delay (~4ms) so direct transient stays razor-clear
      data[i] = t < 0.06 ? 0 : lp * 0.42;
    }
  }

  return impulse;
}

function ensureAcousticEngine(ctx: AudioContext): AcousticEngine {
  if (engine && engine.ctx === ctx) {
    return engine;
  }

  const out = ctx.createGain();
  // Strong, clean studio bus gain so delicate physical foley projects clearly on mobile speakers
  out.gain.setValueAtTime(1.35, ctx.currentTime);

  // Subtle acoustic shaping: cut sub-70Hz rumble, gently lift 2.1kHz mobile presence, tame ultra-high fizz
  const rumbleCut = ctx.createBiquadFilter();
  rumbleCut.type = 'highpass';
  rumbleCut.frequency.setValueAtTime(70, ctx.currentTime);
  rumbleCut.Q.setValueAtTime(0.7, ctx.currentTime);

  const presencePeak = ctx.createBiquadFilter();
  presencePeak.type = 'peaking';
  presencePeak.frequency.setValueAtTime(2100, ctx.currentTime);
  presencePeak.Q.setValueAtTime(0.85, ctx.currentTime);
  presencePeak.gain.setValueAtTime(2.5, ctx.currentTime);

  const silkShelf = ctx.createBiquadFilter();
  silkShelf.type = 'highshelf';
  silkShelf.frequency.setValueAtTime(7400, ctx.currentTime);
  silkShelf.gain.setValueAtTime(-1.5, ctx.currentTime);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-4, ctx.currentTime);
  compressor.knee.setValueAtTime(8, ctx.currentTime);
  compressor.ratio.setValueAtTime(6, ctx.currentTime);
  compressor.attack.setValueAtTime(0.002, ctx.currentTime);
  compressor.release.setValueAtTime(0.075, ctx.currentTime);

  // Dry direct acoustic path
  out.connect(rumbleCut);
  rumbleCut.connect(presencePeak);
  presencePeak.connect(silkShelf);
  silkShelf.connect(compressor);

  // Parallel warm studio tabletop early-reflection send (~16% wet)
  try {
    if (typeof ctx.createConvolver === 'function') {
      const convolver = ctx.createConvolver();
      convolver.buffer = buildStudioRoomImpulse(ctx);
      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.18, ctx.currentTime);
      silkShelf.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(compressor);
    }
  } catch {
    // Gracefully stay dry if environment restricts ConvolverNode
  }

  compressor.connect(ctx.destination);

  const { whiteNoise, pinkNoise, brownNoise } = buildNoiseBuffers(ctx);
  const shutterBuffer = buildMechanicalShutterBuffer(ctx);
  engine = { ctx, out, whiteNoise, pinkNoise, brownNoise, shutterBuffer };
  return engine;
}

function registerMobileAudioUnlock(): void {
  if (unlockRegistered || typeof window === 'undefined') return;
  unlockRegistered = true;

  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (ctx && ctx.state === 'running') {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    }
  };

  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchstart', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

registerMobileAudioUnlock();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function getEngine(): AcousticEngine | null {
  const ctx = getAudioContext();
  if (!ctx) return null;
  return ensureAcousticEngine(ctx);
}

/** Plays a shaped filtered noise micro-burst from a cached organic buffer */
function triggerNoiseBurst(
  ctx: AudioContext,
  dest: AudioNode,
  buffer: AudioBuffer,
  opts: {
    start: number;
    dur: number;
    attack?: number;
    peak: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
  },
): void {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType;
  filter.frequency.setValueAtTime(opts.freqStart, opts.start);
  if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, opts.freqEnd),
      opts.start + opts.dur,
    );
  }
  if (opts.q !== undefined) {
    filter.Q.setValueAtTime(opts.q, opts.start);
  }

  const gain = ctx.createGain();
  const attack = Math.min(opts.attack ?? 0.002, opts.dur * 0.4);
  gain.gain.setValueAtTime(0.0001, opts.start);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, opts.peak), opts.start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  const randomOffset = Math.random() * Math.max(0.1, buffer.duration - 0.15);
  src.start(opts.start, randomOffset);
  src.stop(opts.start + opts.dur + 0.02);
}

/** Plays a brief, naturally damped resonant body knock (pure sine, zero harsh buzz) */
function triggerBodyKnock(
  ctx: AudioContext,
  dest: AudioNode,
  opts: {
    start: number;
    dur: number;
    freqStart: number;
    freqEnd: number;
    peak: number;
    attack?: number;
  },
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(opts.freqStart, opts.start);
  osc.frequency.exponentialRampToValueAtTime(
    Math.max(35, opts.freqEnd),
    opts.start + opts.dur * 0.85,
  );

  const attack = Math.min(opts.attack ?? 0.0015, opts.dur * 0.35);
  gain.gain.setValueAtTime(0.0001, opts.start);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, opts.peak), opts.start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.dur);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(opts.start);
  osc.stop(opts.start + opts.dur + 0.015);
}

/**
 * Tactile machined aperture-ring detent (replaces piercing UI beeps).
 * Regular: crisp micro-damped stainless ball-detent click ("tk").
 * Accent (cards/themes/modes): detent + soft cotton-rag cardstock slide brush.
 */
export function playToggleClick(muted: boolean, accent = false): void {
  if (muted) return;
  const eng = getEngine();
  if (!eng) return;
  const { ctx, out, pinkNoise, whiteNoise } = eng;
  const now = ctx.currentTime;

  // 1. Crisp dry machined detent transient (projects cleanly on tiny mobile speakers, zero beep)
  triggerNoiseBurst(ctx, out, whiteNoise, {
    start: now,
    dur: accent ? 0.013 : 0.01,
    attack: 0.0008,
    peak: accent ? 0.72 : 0.56,
    filterType: 'bandpass',
    freqStart: jitter(accent ? 2850 : 2450, 0.05),
    freqEnd: jitter(accent ? 1650 : 1450, 0.05),
    q: 1.65,
  });

  // 2. Warm damped anodized-body knock tuned into phone-speaker range (580–280Hz)
  triggerBodyKnock(ctx, out, {
    start: now,
    dur: accent ? 0.022 : 0.016,
    freqStart: jitter(accent ? 640 : 540, 0.04),
    freqEnd: jitter(accent ? 290 : 250, 0.04),
    peak: accent ? 0.42 : 0.32,
    attack: 0.001,
  });

  // 3. For card/finish switches, add a tactile matte cardstock slide brush
  if (accent) {
    triggerNoiseBurst(ctx, out, pinkNoise, {
      start: now + 0.007,
      dur: 0.036,
      attack: 0.005,
      peak: 0.34,
      filterType: 'bandpass',
      freqStart: jitter(1850, 0.06),
      freqEnd: jitter(1250, 0.06),
      q: 1.0,
    });
  }
}

/**
 * Soft matte-vinyl sticker placement sound: subtle adhesive kiss + warm fingertip
 * tap on thick archival cardstock (zero cartoonish upward synth bloop).
 */
export function playStickerPop(muted: boolean): void {
  if (muted) return;
  const eng = getEngine();
  if (!eng) return;
  const { ctx, out, whiteNoise } = eng;
  const now = ctx.currentTime;

  // 1. Matte vinyl adhesive crispness
  triggerNoiseBurst(ctx, out, whiteNoise, {
    start: now,
    dur: 0.02,
    attack: 0.0012,
    peak: 0.44,
    filterType: 'bandpass',
    freqStart: jitter(3200, 0.06),
    freqEnd: jitter(1850, 0.06),
    q: 1.25,
  });

  // 2. Warm fingertip cardstock pat (audible on phone speakers while staying physical)
  triggerBodyKnock(ctx, out, {
    start: now + 0.003,
    dur: 0.038,
    freqStart: jitter(340, 0.05),
    freqEnd: jitter(165, 0.05),
    peak: 0.48,
    attack: 0.002,
  });

  // 3. Gentle papery adhesive settle lift
  triggerBodyKnock(ctx, out, {
    start: now + 0.011,
    dur: 0.026,
    freqStart: jitter(720, 0.04),
    freqEnd: jitter(920, 0.04),
    peak: 0.22,
    attack: 0.003,
  });
}

/**
 * Vintage mechanical self-timer escapement / warm wooden studio metronome tick.
 * Calm, natural, and clearly audible across a room on phone speakers without shrill beeps.
 * On the final second (`isUrgent`), adds a crisp brass shutter-ready catch click.
 */
export function playCountdownTick(muted: boolean, isUrgent = false): void {
  if (muted) return;
  const eng = getEngine();
  if (!eng) return;
  const { ctx, out, whiteNoise } = eng;
  const now = ctx.currentTime;

  // 1. Dry mechanical pin-click strike
  triggerNoiseBurst(ctx, out, whiteNoise, {
    start: now,
    dur: 0.012,
    attack: 0.0008,
    peak: isUrgent ? 0.72 : 0.56,
    filterType: 'bandpass',
    freqStart: jitter(isUrgent ? 3100 : 2700, 0.03),
    q: 1.7,
  });

  // 2. Warm wooden/brass modal resonance (2 tightly damped partials, zero lingering beep)
  const fundamental = jitter(isUrgent ? 1160 : 920, 0.018);
  triggerBodyKnock(ctx, out, {
    start: now,
    dur: 0.042,
    freqStart: fundamental,
    freqEnd: fundamental * 0.94,
    peak: isUrgent ? 0.74 : 0.6,
    attack: 0.001,
  });
  triggerBodyKnock(ctx, out, {
    start: now,
    dur: 0.02,
    freqStart: fundamental * 2.38,
    freqEnd: fundamental * 2.24,
    peak: isUrgent ? 0.32 : 0.24,
    attack: 0.0008,
  });

  // 3. Warm wooden body thump (tuned cleanly for mobile + desktop)
  triggerBodyKnock(ctx, out, {
    start: now,
    dur: 0.028,
    freqStart: isUrgent ? 440 : 380,
    freqEnd: 205,
    peak: isUrgent ? 0.44 : 0.34,
    attack: 0.0012,
  });

  // 4. Final-second mechanical pre-release double-tick ("tock-tick" shutter cock)
  if (isUrgent) {
    const catchAt = now + 0.068;
    triggerNoiseBurst(ctx, out, whiteNoise, {
      start: catchAt,
      dur: 0.01,
      attack: 0.0008,
      peak: 0.52,
      filterType: 'bandpass',
      freqStart: jitter(3600, 0.04),
      q: 2.1,
    });
    triggerBodyKnock(ctx, out, {
      start: catchAt,
      dur: 0.022,
      freqStart: jitter(1480, 0.02),
      freqEnd: 1320,
      peak: 0.34,
      attack: 0.001,
    });
  }
}

/**
 * Crisp, realistic 35mm mechanical SLR shutter ("k-t-CHIK!"):
 * plays our pre-synthesized sample-accurate physical shutter impulse with subtle
 * playbackRate micro-variation so every photo feels like a real precision camera.
 */
export function playShutterClick(muted: boolean): void {
  if (muted) return;
  const eng = getEngine();
  if (!eng) return;
  const { ctx, out, shutterBuffer } = eng;
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = shutterBuffer;
  if (src.playbackRate && typeof src.playbackRate.setValueAtTime === 'function') {
    src.playbackRate.setValueAtTime(jitter(1.0, 0.022), now);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(jitter(0.84, 0.03), now);

  src.connect(gain);
  gain.connect(out);
  src.start(now);
}

/**
 * Schedules a realistic rubber-roller paper feed pulse:
 * textured archival cardstock gliding through velvet rollers + hushed brushless
 * stepper hum (warm low-passed sine harmonics with gentle roller flutter — ZERO
 * harsh buzzing sawtooth oscillators!).
 */
function schedulePaperFeedPulse(
  eng: AcousticEngine,
  dest: AudioNode,
  opts: {
    start: number;
    dur: number;
    motorHz: number;
    paperCenterHz: number;
    paperPeak: number;
    motorPeak: number;
    flutterHz: number;
  },
): void {
  const { ctx, pinkNoise, brownNoise } = eng;
  const { start, dur, motorHz, paperCenterHz, paperPeak, motorPeak, flutterHz } = opts;

  // 1. Textured cardstock sliding through steel print slot (pink noise + soft LFO roller cadence)
  const paperSrc = ctx.createBufferSource();
  paperSrc.buffer = pinkNoise;
  paperSrc.loop = true;

  const paperFilter = ctx.createBiquadFilter();
  paperFilter.type = 'bandpass';
  paperFilter.frequency.setValueAtTime(jitter(paperCenterHz, 0.04), start);
  paperFilter.frequency.linearRampToValueAtTime(
    jitter(paperCenterHz * 0.92, 0.04),
    start + dur,
  );
  paperFilter.Q.setValueAtTime(0.88, start);

  // Separate roller-modulation stage BEFORE envelope gain so fade-out hits true zero
  const modGain = ctx.createGain();
  modGain.gain.setValueAtTime(1, start);

  const flutterOsc = ctx.createOscillator();
  const flutterDepth = ctx.createGain();
  flutterOsc.type = 'sine';
  flutterOsc.frequency.setValueAtTime(flutterHz, start);
  flutterDepth.gain.setValueAtTime(0.16, start);
  flutterOsc.connect(flutterDepth);
  flutterDepth.connect(modGain.gain);

  const paperGain = ctx.createGain();
  const fadeIn = Math.min(0.038, dur * 0.22);
  const fadeOut = Math.min(0.055, dur * 0.28);
  paperGain.gain.setValueAtTime(0.0001, start);
  paperGain.gain.linearRampToValueAtTime(paperPeak, start + fadeIn);
  paperGain.gain.setValueAtTime(paperPeak * 0.9, start + Math.max(fadeIn, dur - fadeOut));
  paperGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  paperSrc.connect(paperFilter);
  paperFilter.connect(modGain);
  modGain.connect(paperGain);
  paperGain.connect(dest);

  paperSrc.start(start, Math.random() * 1.2);
  paperSrc.stop(start + dur + 0.02);
  flutterOsc.start(start);
  flutterOsc.stop(start + dur + 0.02);

  // 2. Warm velvet low-end roller rumble (brown noise through tight lowpass)
  const rumbleSrc = ctx.createBufferSource();
  rumbleSrc.buffer = brownNoise;
  rumbleSrc.loop = true;

  const rumbleLp = ctx.createBiquadFilter();
  rumbleLp.type = 'lowpass';
  rumbleLp.frequency.setValueAtTime(280, start);

  const rumbleGain = ctx.createGain();
  rumbleGain.gain.setValueAtTime(0.0001, start);
  rumbleGain.gain.linearRampToValueAtTime(paperPeak * 0.65, start + fadeIn);
  rumbleGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  rumbleSrc.connect(rumbleLp);
  rumbleLp.connect(rumbleGain);
  rumbleGain.connect(dest);
  rumbleSrc.start(start, Math.random() * 1.2);
  rumbleSrc.stop(start + dur + 0.02);

  // 3. Hushed sealed brushless stepper resonance (two soft filtered sines, never sawtooth)
  const fundOsc = ctx.createOscillator();
  const harmOsc = ctx.createOscillator();
  fundOsc.type = 'sine';
  harmOsc.type = 'triangle';

  fundOsc.frequency.setValueAtTime(motorHz * 0.94, start);
  fundOsc.frequency.linearRampToValueAtTime(motorHz, start + Math.min(0.06, dur * 0.25));
  fundOsc.frequency.linearRampToValueAtTime(motorHz * 0.95, start + dur);

  harmOsc.frequency.setValueAtTime(motorHz * 2.01, start);
  harmOsc.frequency.linearRampToValueAtTime(motorHz * 1.94, start + dur);

  const motorLp = ctx.createBiquadFilter();
  motorLp.type = 'lowpass';
  motorLp.frequency.setValueAtTime(Math.max(680, motorHz * 3.4), start);
  motorLp.Q.setValueAtTime(0.85, start);

  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.42, start);

  const motorGain = ctx.createGain();
  motorGain.gain.setValueAtTime(0.0001, start);
  motorGain.gain.linearRampToValueAtTime(motorPeak, start + fadeIn);
  motorGain.gain.setValueAtTime(motorPeak * 0.85, start + Math.max(fadeIn, dur - fadeOut));
  motorGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  fundOsc.connect(motorLp);
  harmOsc.connect(harmGain);
  harmGain.connect(motorLp);
  motorLp.connect(motorGain);
  motorGain.connect(dest);

  fundOsc.start(start);
  harmOsc.start(start);
  fundOsc.stop(start + dur + 0.02);
  harmOsc.stop(start + dur + 0.02);

  // 4. Crisp mechanical roller engagement tick at pulse start
  triggerNoiseBurst(ctx, dest, eng.whiteNoise, {
    start,
    dur: 0.011,
    attack: 0.001,
    peak: 0.28,
    filterType: 'bandpass',
    freqStart: 2300,
    q: 1.8,
  });
}

/**
 * Physical guillotine blade shear + cardstock settle into the steel pickup tray
 * (or soft roller sheet-release flap for studio sheets & Polaroid film).
 */
function schedulePaperRelease(
  eng: AcousticEngine,
  dest: AudioNode,
  cutTime: number,
  style: 'guillotine' | 'polaroid-flap' | 'sheet-glide',
): void {
  const { ctx, whiteNoise, pinkNoise } = eng;

  if (style === 'guillotine') {
    // Crisp steel blade slicing heavy matte stock ("shhk-tk")
    triggerNoiseBurst(ctx, dest, whiteNoise, {
      start: cutTime,
      dur: 0.052,
      attack: 0.0025,
      peak: 0.72,
      filterType: 'bandpass',
      freqStart: 3400,
      freqEnd: 1650,
      q: 1.05,
    });
    // Damped blade-stop body thud (tuned cleanly for phone speakers)
    triggerBodyKnock(ctx, dest, {
      start: cutTime + 0.024,
      dur: 0.036,
      freqStart: 320,
      freqEnd: 140,
      peak: 0.52,
      attack: 0.0015,
    });
    // Cardstock flutter landing in pickup tray
    triggerNoiseBurst(ctx, dest, pinkNoise, {
      start: cutTime + 0.068,
      dur: 0.048,
      attack: 0.007,
      peak: 0.36,
      filterType: 'bandpass',
      freqStart: 1550,
      freqEnd: 940,
      q: 0.95,
    });
    return;
  }

  if (style === 'polaroid-flap') {
    // Iconic instant-camera spring roller release & glossy film-shield flick
    triggerNoiseBurst(ctx, dest, whiteNoise, {
      start: cutTime,
      dur: 0.028,
      attack: 0.0012,
      peak: 0.66,
      filterType: 'bandpass',
      freqStart: 2950,
      freqEnd: 1450,
      q: 1.45,
    });
    triggerBodyKnock(ctx, dest, {
      start: cutTime + 0.004,
      dur: 0.032,
      freqStart: 420,
      freqEnd: 175,
      peak: 0.44,
      attack: 0.0015,
    });
    return;
  }

  // Soft studio contact-sheet / dye-sub roller release settle
  triggerNoiseBurst(ctx, dest, pinkNoise, {
    start: cutTime,
    dur: 0.058,
    attack: 0.007,
    peak: 0.44,
    filterType: 'bandpass',
    freqStart: 1750,
    freqEnd: 980,
    q: 0.95,
  });
  triggerBodyKnock(ctx, dest, {
    start: cutTime + 0.012,
    dur: 0.03,
    freqStart: 290,
    freqEnd: 135,
    peak: 0.36,
    attack: 0.002,
  });
}

/**
 * Layout-specific immersive analog dispenser foley synced to each format's
 * physical dispensing animation:
 * - strip-4: 4 calm thermal cardstock feeds + steel guillotine shear & tray drop
 * - strip-3: 3 brisk kiosk chute feeds + steel guillotine shear
 * - grid-2x3: 2 velvety heavy studio-lab twin-roller pulls + soft sheet settle
 * - grid-2x2: 2 smooth tabletop dye-sub passes + gentle tray release
 * - polaroid: iconic continuous SX-70 / 600 miniature roller ejection + film flap snap
 */
export function playDispenserFeed(
  muted: boolean,
  layoutId: LayoutId = 'strip-4',
): void {
  if (muted) return;
  const eng = getEngine();
  if (!eng) return;
  const { ctx, out } = eng;
  const baseNow = ctx.currentTime;

  // Smoothly silence and disconnect any previously playing dispenser sequence on rapid replays
  if (activeDispenserBus && activeDispenserBus.context === ctx) {
    const prevBus = activeDispenserBus;
    try {
      prevBus.gain.cancelScheduledValues(baseNow);
      prevBus.gain.setValueAtTime(prevBus.gain.value, baseNow);
      prevBus.gain.linearRampToValueAtTime(0.0001, baseNow + 0.035);
    } catch {
      // Ignore already-disconnected bus
    }
    if (typeof globalThis.setTimeout === 'function') {
      globalThis.setTimeout(() => {
        try {
          prevBus.disconnect();
        } catch {
          // Ignore
        }
      }, 65);
    }
  }

  const bus = ctx.createGain();
  bus.gain.setValueAtTime(1, baseNow);
  bus.connect(out);
  activeDispenserBus = bus;

  const busDurationMs =
    layoutId === 'polaroid'
      ? 1400
      : layoutId === 'strip-3'
        ? 1900
        : layoutId === 'grid-2x3'
          ? 2200
          : layoutId === 'grid-2x2'
            ? 2000
            : 2350;

  if (typeof globalThis.setTimeout === 'function') {
    globalThis.setTimeout(() => {
      try {
        bus.disconnect();
      } catch {
        // Ignore
      }
      if (activeDispenserBus === bus) {
        activeDispenserBus = null;
      }
    }, busDurationMs + 400);
  }

  if (layoutId === 'polaroid') {
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.03,
      dur: 0.84,
      motorHz: 280,
      paperCenterHz: 1950,
      paperPeak: 0.62,
      motorPeak: 0.24,
      flutterHz: 29,
    });
    schedulePaperRelease(eng, bus, baseNow + 0.88, 'polaroid-flap');
    return;
  }

  if (layoutId === 'strip-3') {
    const pulses = [
      { offset: 0.04, dur: 0.36, motorHz: 215 },
      { offset: 0.52, dur: 0.38, motorHz: 222 },
      { offset: 1.02, dur: 0.38, motorHz: 210 },
    ];
    for (const p of pulses) {
      schedulePaperFeedPulse(eng, bus, {
        start: baseNow + p.offset,
        dur: p.dur,
        motorHz: p.motorHz,
        paperCenterHz: 1620,
        paperPeak: 0.64,
        motorPeak: 0.22,
        flutterHz: 22,
      });
    }
    schedulePaperRelease(eng, bus, baseNow + 1.44, 'guillotine');
    return;
  }

  if (layoutId === 'grid-2x3') {
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.05,
      dur: 0.72,
      motorHz: 172,
      paperCenterHz: 1320,
      paperPeak: 0.66,
      motorPeak: 0.24,
      flutterHz: 16,
    });
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.92,
      dur: 0.78,
      motorHz: 166,
      paperCenterHz: 1280,
      paperPeak: 0.66,
      motorPeak: 0.24,
      flutterHz: 16,
    });
    schedulePaperRelease(eng, bus, baseNow + 1.74, 'sheet-glide');
    return;
  }

  if (layoutId === 'grid-2x2') {
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.05,
      dur: 0.52,
      motorHz: 230,
      paperCenterHz: 1680,
      paperPeak: 0.58,
      motorPeak: 0.2,
      flutterHz: 24,
    });
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.76,
      dur: 0.74,
      motorHz: 238,
      paperCenterHz: 1740,
      paperPeak: 0.62,
      motorPeak: 0.21,
      flutterHz: 24,
    });
    schedulePaperRelease(eng, bus, baseNow + 1.54, 'sheet-glide');
    return;
  }

  // Default: Classic 4-Cut Kiosk Thermal Strip (4 smooth cardstock stepper feeds + steel guillotine cut)
  const pulses = [
    { offset: 0.04, dur: 0.34, motorHz: 204 },
    { offset: 0.48, dur: 0.34, motorHz: 210 },
    { offset: 0.94, dur: 0.36, motorHz: 200 },
    { offset: 1.42, dur: 0.36, motorHz: 206 },
  ];
  for (const p of pulses) {
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + p.offset,
      dur: p.dur,
      motorHz: p.motorHz,
      paperCenterHz: 1580,
      paperPeak: 0.64,
      motorPeak: 0.22,
      flutterHz: 20,
    });
  }
  schedulePaperRelease(eng, bus, baseNow + 1.84, 'guillotine');
}
