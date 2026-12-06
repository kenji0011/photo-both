import type { LayoutId } from '../types/booth';

interface AcousticEngine {
  ctx: AudioContext;
  out: GainNode;
  whiteNoise: AudioBuffer;
  pinkNoise: AudioBuffer;
  brownNoise: AudioBuffer;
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
  out.gain.setValueAtTime(0.76, ctx.currentTime);

  // Subtle acoustic warmth: remove sub-55Hz rumble & tame harsh digital highs
  const rumbleCut = ctx.createBiquadFilter();
  rumbleCut.type = 'highpass';
  rumbleCut.frequency.setValueAtTime(55, ctx.currentTime);
  rumbleCut.Q.setValueAtTime(0.7, ctx.currentTime);

  const silkShelf = ctx.createBiquadFilter();
  silkShelf.type = 'highshelf';
  silkShelf.frequency.setValueAtTime(5800, ctx.currentTime);
  silkShelf.gain.setValueAtTime(-3.5, ctx.currentTime);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-12, ctx.currentTime);
  compressor.knee.setValueAtTime(14, ctx.currentTime);
  compressor.ratio.setValueAtTime(3.5, ctx.currentTime);
  compressor.attack.setValueAtTime(0.003, ctx.currentTime);
  compressor.release.setValueAtTime(0.09, ctx.currentTime);

  // Dry direct acoustic path
  out.connect(rumbleCut);
  rumbleCut.connect(silkShelf);
  silkShelf.connect(compressor);

  // Parallel warm studio tabletop early-reflection send (~15% wet)
  try {
    if (typeof ctx.createConvolver === 'function') {
      const convolver = ctx.createConvolver();
      convolver.buffer = buildStudioRoomImpulse(ctx);
      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.16, ctx.currentTime);
      silkShelf.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(compressor);
    }
  } catch {
    // Gracefully stay dry if environment restricts ConvolverNode
  }

  compressor.connect(ctx.destination);

  const { whiteNoise, pinkNoise, brownNoise } = buildNoiseBuffers(ctx);
  engine = { ctx, out, whiteNoise, pinkNoise, brownNoise };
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

  // 1. Crisp dry machined detent transient (5–7ms, zero melodic beep)
  triggerNoiseBurst(ctx, out, pinkNoise, {
    start: now,
    dur: accent ? 0.011 : 0.008,
    attack: 0.0008,
    peak: accent ? 0.24 : 0.17,
    filterType: 'bandpass',
    freqStart: jitter(accent ? 3100 : 2650, 0.05),
    freqEnd: jitter(accent ? 1900 : 1650, 0.05),
    q: 2.8,
  });

  // 2. Subtle damped anodized-body knock for physical fingertip weight
  triggerBodyKnock(ctx, out, {
    start: now,
    dur: accent ? 0.018 : 0.013,
    freqStart: jitter(accent ? 380 : 310, 0.04),
    freqEnd: jitter(accent ? 170 : 145, 0.04),
    peak: accent ? 0.13 : 0.09,
    attack: 0.001,
  });

  // 3. For card/finish switches, add a whisper-soft matte cardstock slide brush
  if (accent) {
    triggerNoiseBurst(ctx, out, whiteNoise, {
      start: now + 0.006,
      dur: 0.028,
      attack: 0.005,
      peak: 0.065,
      filterType: 'bandpass',
      freqStart: jitter(1750, 0.06),
      freqEnd: jitter(1250, 0.06),
      q: 1.2,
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
  const { ctx, out, pinkNoise } = eng;
  const now = ctx.currentTime;

  // 1. Matte vinyl adhesive micro-crispness
  triggerNoiseBurst(ctx, out, pinkNoise, {
    start: now,
    dur: 0.018,
    attack: 0.0015,
    peak: 0.15,
    filterType: 'bandpass',
    freqStart: jitter(3400, 0.06),
    freqEnd: jitter(2100, 0.06),
    q: 1.6,
  });

  // 2. Soft fingertip cardstock pat (warm, physical, muted)
  triggerBodyKnock(ctx, out, {
    start: now + 0.003,
    dur: 0.036,
    freqStart: jitter(210, 0.05),
    freqEnd: jitter(105, 0.05),
    peak: 0.19,
    attack: 0.0025,
  });

  // 3. Tiny gentle adhesive settle lift (whisper-quiet confirmation)
  triggerBodyKnock(ctx, out, {
    start: now + 0.012,
    dur: 0.024,
    freqStart: jitter(480, 0.04),
    freqEnd: jitter(610, 0.04),
    peak: 0.055,
    attack: 0.004,
  });
}

/**
 * Vintage mechanical self-timer escapement / warm wooden studio metronome tick.
 * Calm, natural, and clearly audible across a room without shrill microwave beeps.
 * On the final second (`isUrgent`), adds a subtle brass shutter-ready catch click.
 */
export function playCountdownTick(muted: boolean, isUrgent = false): void {
  if (muted) return;
  const eng = getEngine();
  if (!eng) return;
  const { ctx, out, pinkNoise } = eng;
  const now = ctx.currentTime;

  // 1. Dry mechanical pin-click attack
  triggerNoiseBurst(ctx, out, pinkNoise, {
    start: now,
    dur: 0.009,
    attack: 0.0008,
    peak: isUrgent ? 0.28 : 0.22,
    filterType: 'bandpass',
    freqStart: jitter(isUrgent ? 3500 : 3000, 0.03),
    q: 2.6,
  });

  // 2. Warm wooden/brass modal resonance (2 tightly damped partials, zero beep tail)
  const fundamental = jitter(isUrgent ? 1120 : 880, 0.018);
  triggerBodyKnock(ctx, out, {
    start: now,
    dur: 0.032,
    freqStart: fundamental,
    freqEnd: fundamental * 0.94,
    peak: isUrgent ? 0.22 : 0.17,
    attack: 0.001,
  });
  triggerBodyKnock(ctx, out, {
    start: now,
    dur: 0.014,
    freqStart: fundamental * 2.42,
    freqEnd: fundamental * 2.28,
    peak: isUrgent ? 0.08 : 0.055,
    attack: 0.0008,
  });

  // 3. Low damped wooden body thump
  triggerBodyKnock(ctx, out, {
    start: now,
    dur: 0.022,
    freqStart: isUrgent ? 290 : 240,
    freqEnd: 135,
    peak: isUrgent ? 0.16 : 0.12,
    attack: 0.0012,
  });

  // 4. Final-second mechanical pre-release double-tick ("tock-tick" shutter cock)
  if (isUrgent) {
    const catchAt = now + 0.068;
    triggerNoiseBurst(ctx, out, pinkNoise, {
      start: catchAt,
      dur: 0.008,
      attack: 0.0008,
      peak: 0.18,
      filterType: 'bandpass',
      freqStart: jitter(4100, 0.04),
      q: 3.1,
    });
    triggerBodyKnock(ctx, out, {
      start: catchAt,
      dur: 0.016,
      freqStart: jitter(1480, 0.02),
      freqEnd: 1320,
      peak: 0.09,
      attack: 0.001,
    });
  }
}

/**
 * Multi-stage physical 35mm mechanical SLR shutter ("ka-chik" + damped mirror box
 * + subtle film-advance micro-ratchet). Rich, tactile, authentic analog presence.
 */
export function playShutterClick(muted: boolean): void {
  if (muted) return;
  const eng = getEngine();
  if (!eng) return;
  const { ctx, out, whiteNoise, pinkNoise, brownNoise } = eng;
  const now = ctx.currentTime;

  // Stage 1 (0ms): Brass release pin + damped mirror-lift chassis thump
  triggerNoiseBurst(ctx, out, whiteNoise, {
    start: now,
    dur: 0.007,
    attack: 0.0006,
    peak: 0.34,
    filterType: 'bandpass',
    freqStart: jitter(3400, 0.04),
    q: 2.2,
  });
  triggerBodyKnock(ctx, out, {
    start: now + 0.002,
    dur: 0.042,
    freqStart: jitter(185, 0.04),
    freqEnd: 68,
    peak: 0.36,
    attack: 0.0018,
  });
  triggerNoiseBurst(ctx, out, brownNoise, {
    start: now + 0.001,
    dur: 0.036,
    attack: 0.002,
    peak: 0.42,
    filterType: 'lowpass',
    freqStart: 420,
    freqEnd: 180,
    q: 0.9,
  });

  // Stage 2 (10ms): First focal-plane silk/titanium curtain sweep across film gate
  triggerNoiseBurst(ctx, out, pinkNoise, {
    start: now + 0.01,
    dur: 0.032,
    attack: 0.0025,
    peak: 0.46,
    filterType: 'bandpass',
    freqStart: jitter(2850, 0.05),
    freqEnd: jitter(1650, 0.05),
    q: 1.05,
  });

  // Stage 3 (50ms): Second curtain closing snap + cushioned mirror return ("-chik")
  const snapAt = now + 0.05;
  triggerNoiseBurst(ctx, out, whiteNoise, {
    start: snapAt,
    dur: 0.022,
    attack: 0.001,
    peak: 0.36,
    filterType: 'bandpass',
    freqStart: jitter(2650, 0.05),
    freqEnd: jitter(1400, 0.05),
    q: 1.4,
  });
  triggerBodyKnock(ctx, out, {
    start: snapAt,
    dur: 0.016,
    freqStart: jitter(1420, 0.04),
    freqEnd: 980,
    peak: 0.11,
    attack: 0.001,
  });
  triggerBodyKnock(ctx, out, {
    start: snapAt + 0.003,
    dur: 0.034,
    freqStart: jitter(145, 0.04),
    freqEnd: 74,
    peak: 0.24,
    attack: 0.002,
  });

  // Stage 4 (132ms): Whisper-soft mechanical film-advance gear settle
  const windAt = now + 0.132;
  triggerNoiseBurst(ctx, out, pinkNoise, {
    start: windAt,
    dur: 0.068,
    attack: 0.014,
    peak: 0.075,
    filterType: 'bandpass',
    freqStart: 1350,
    freqEnd: 1850,
    q: 1.8,
  });
  triggerNoiseBurst(ctx, out, pinkNoise, {
    start: windAt + 0.018,
    dur: 0.007,
    attack: 0.0008,
    peak: 0.08,
    filterType: 'bandpass',
    freqStart: 2900,
    q: 3.0,
  });
  triggerNoiseBurst(ctx, out, pinkNoise, {
    start: windAt + 0.048,
    dur: 0.007,
    attack: 0.0008,
    peak: 0.07,
    filterType: 'bandpass',
    freqStart: 3150,
    q: 3.0,
  });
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
  paperFilter.Q.setValueAtTime(1.15, start);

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
  motorLp.frequency.setValueAtTime(Math.max(380, motorHz * 2.4), start);
  motorLp.Q.setValueAtTime(0.8, start);

  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.28, start);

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

  // 4. Tiny mechanical roller engagement & stop ticks at pulse boundaries
  triggerNoiseBurst(ctx, dest, pinkNoise, {
    start,
    dur: 0.009,
    attack: 0.001,
    peak: 0.085,
    filterType: 'bandpass',
    freqStart: 2200,
    q: 2.2,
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
      dur: 0.048,
      attack: 0.003,
      peak: 0.3,
      filterType: 'bandpass',
      freqStart: 3600,
      freqEnd: 1700,
      q: 1.2,
    });
    // Damped blade-stop body thud
    triggerBodyKnock(ctx, dest, {
      start: cutTime + 0.024,
      dur: 0.032,
      freqStart: 215,
      freqEnd: 88,
      peak: 0.22,
      attack: 0.0015,
    });
    // Subtle cardstock flutter landing in tray
    triggerNoiseBurst(ctx, dest, pinkNoise, {
      start: cutTime + 0.068,
      dur: 0.042,
      attack: 0.008,
      peak: 0.11,
      filterType: 'bandpass',
      freqStart: 1350,
      freqEnd: 880,
      q: 1.1,
    });
    return;
  }

  if (style === 'polaroid-flap') {
    // Iconic instant-camera spring roller release & glossy film-shield flick
    triggerNoiseBurst(ctx, dest, pinkNoise, {
      start: cutTime,
      dur: 0.026,
      attack: 0.0015,
      peak: 0.26,
      filterType: 'bandpass',
      freqStart: 2950,
      freqEnd: 1450,
      q: 1.8,
    });
    triggerBodyKnock(ctx, dest, {
      start: cutTime + 0.004,
      dur: 0.028,
      freqStart: 310,
      freqEnd: 120,
      peak: 0.18,
      attack: 0.0015,
    });
    return;
  }

  // Soft studio contact-sheet / dye-sub roller release settle
  triggerNoiseBurst(ctx, dest, pinkNoise, {
    start: cutTime,
    dur: 0.055,
    attack: 0.008,
    peak: 0.15,
    filterType: 'bandpass',
    freqStart: 1550,
    freqEnd: 920,
    q: 1.0,
  });
  triggerBodyKnock(ctx, dest, {
    start: cutTime + 0.012,
    dur: 0.026,
    freqStart: 175,
    freqEnd: 90,
    peak: 0.13,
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

  // Smoothly silence any previously playing dispenser sequence on rapid replays
  if (activeDispenserBus && activeDispenserBus.context === ctx) {
    try {
      activeDispenserBus.gain.cancelScheduledValues(baseNow);
      activeDispenserBus.gain.setValueAtTime(activeDispenserBus.gain.value, baseNow);
      activeDispenserBus.gain.linearRampToValueAtTime(0.0001, baseNow + 0.035);
    } catch {
      // Ignore already-disconnected bus
    }
  }

  const bus = ctx.createGain();
  bus.gain.setValueAtTime(1, baseNow);
  bus.connect(out);
  activeDispenserBus = bus;

  if (layoutId === 'polaroid') {
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.03,
      dur: 0.84,
      motorHz: 265,
      paperCenterHz: 1850,
      paperPeak: 0.24,
      motorPeak: 0.085,
      flutterHz: 29,
    });
    schedulePaperRelease(eng, bus, baseNow + 0.88, 'polaroid-flap');
    return;
  }

  if (layoutId === 'strip-3') {
    const pulses = [
      { offset: 0.04, dur: 0.36, motorHz: 192 },
      { offset: 0.52, dur: 0.38, motorHz: 198 },
      { offset: 1.02, dur: 0.38, motorHz: 188 },
    ];
    for (const p of pulses) {
      schedulePaperFeedPulse(eng, bus, {
        start: baseNow + p.offset,
        dur: p.dur,
        motorHz: p.motorHz,
        paperCenterHz: 1450,
        paperPeak: 0.25,
        motorPeak: 0.072,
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
      motorHz: 142,
      paperCenterHz: 1120,
      paperPeak: 0.26,
      motorPeak: 0.082,
      flutterHz: 16,
    });
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.92,
      dur: 0.78,
      motorHz: 138,
      paperCenterHz: 1080,
      paperPeak: 0.26,
      motorPeak: 0.082,
      flutterHz: 16,
    });
    schedulePaperRelease(eng, bus, baseNow + 1.74, 'sheet-glide');
    return;
  }

  if (layoutId === 'grid-2x2') {
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.05,
      dur: 0.52,
      motorHz: 210,
      paperCenterHz: 1520,
      paperPeak: 0.22,
      motorPeak: 0.064,
      flutterHz: 24,
    });
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + 0.76,
      dur: 0.74,
      motorHz: 218,
      paperCenterHz: 1580,
      paperPeak: 0.24,
      motorPeak: 0.068,
      flutterHz: 24,
    });
    schedulePaperRelease(eng, bus, baseNow + 1.54, 'sheet-glide');
    return;
  }

  // Default: Classic 4-Cut Kiosk Thermal Strip (4 smooth cardstock stepper feeds + steel guillotine cut)
  const pulses = [
    { offset: 0.04, dur: 0.34, motorHz: 178 },
    { offset: 0.48, dur: 0.34, motorHz: 184 },
    { offset: 0.94, dur: 0.36, motorHz: 176 },
    { offset: 1.42, dur: 0.36, motorHz: 181 },
  ];
  for (const p of pulses) {
    schedulePaperFeedPulse(eng, bus, {
      start: baseNow + p.offset,
      dur: p.dur,
      motorHz: p.motorHz,
      paperCenterHz: 1380,
      paperPeak: 0.25,
      motorPeak: 0.072,
      flutterHz: 20,
    });
  }
  schedulePaperRelease(eng, bus, baseNow + 1.84, 'guillotine');
}
