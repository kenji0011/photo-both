import type { LayoutId } from '../types/booth';

let audioCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;
let unlockRegistered = false;

function ensureMasterBus(ctx: AudioContext): GainNode {
  if (masterBus && masterBus.context === ctx) {
    return masterBus;
  }

  // Soft studio dynamics compressor prevents any clipping while keeping
  // short mechanical transients punchy and clearly audible on phone speakers.
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(1.15, ctx.currentTime);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-8, ctx.currentTime);
  compressor.knee.setValueAtTime(12, ctx.currentTime);
  compressor.ratio.setValueAtTime(6, ctx.currentTime);
  compressor.attack.setValueAtTime(0.002, ctx.currentTime);
  compressor.release.setValueAtTime(0.08, ctx.currentTime);

  bus.connect(compressor);
  compressor.connect(ctx.destination);
  masterBus = bus;
  return bus;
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

function getOutput(): { ctx: AudioContext; out: AudioNode } | null {
  const ctx = getAudioContext();
  if (!ctx) return null;
  return { ctx, out: ensureMasterBus(ctx) };
}

/** Crisp tactile camera-dial click for buttons, options, and switches */
export function playToggleClick(muted: boolean, accent = false): void {
  if (muted) return;
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  const now = ctx.currentTime;

  // Warm mechanical body detent
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(accent ? 1120 : 860, now);
  osc.frequency.exponentialRampToValueAtTime(accent ? 420 : 320, now + 0.032);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(accent ? 0.36 : 0.28, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.042);

  // Subtle high-mid click transient so tiny phone speakers project the tactile snap
  const snapOsc = ctx.createOscillator();
  const snapGain = ctx.createGain();
  snapOsc.type = 'sine';
  snapOsc.frequency.setValueAtTime(accent ? 2400 : 1950, now);
  snapOsc.frequency.exponentialRampToValueAtTime(900, now + 0.012);

  snapGain.gain.setValueAtTime(0.0001, now);
  snapGain.gain.linearRampToValueAtTime(accent ? 0.18 : 0.14, now + 0.0015);
  snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

  snapOsc.connect(snapGain);
  snapGain.connect(out);
  snapOsc.start(now);
  snapOsc.stop(now + 0.02);
}

/** Tactile matte-paper pop when placing or dropping a sticker */
export function playStickerPop(muted: boolean): void {
  if (muted) return;
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(380, now);
  osc.frequency.exponentialRampToValueAtTime(840, now + 0.05);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.45, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.082);
}

/** Clear analog studio timer tick during countdown */
export function playCountdownTick(muted: boolean, isUrgent = false): void {
  if (muted) return;
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(isUrgent ? 1320 : 940, now);
  osc.frequency.exponentialRampToValueAtTime(isUrgent ? 720 : 520, now + 0.055);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(isUrgent ? 0.58 : 0.48, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.082);
}

/** Crisp tactile 35mm mechanical SLR shutter click */
export function playShutterClick(muted: boolean): void {
  if (muted) return;
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  const now = ctx.currentTime;

  // 1. Shutter curtain noise transient
  const duration = 0.085;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.exp(-i / (bufferSize * 0.2));
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(2100, now);
  bandpass.Q.setValueAtTime(0.85, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.88, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  noise.connect(bandpass);
  bandpass.connect(noiseGain);
  noiseGain.connect(out);
  noise.start(now);

  // 2. Mechanical mirror thud (mid-bass harmonics tuned for both phones & desktop)
  const thudOsc = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thudOsc.type = 'triangle';
  thudOsc.frequency.setValueAtTime(260, now);
  thudOsc.frequency.exponentialRampToValueAtTime(92, now + 0.068);

  thudGain.gain.setValueAtTime(0.62, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

  thudOsc.connect(thudGain);
  thudGain.connect(out);
  thudOsc.start(now);
  thudOsc.stop(now + 0.082);

  // 3. Return-curtain second-stage mechanical click ("ka-chik")
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = 'triangle';
  clickOsc.frequency.setValueAtTime(1900, now + 0.042);
  clickOsc.frequency.exponentialRampToValueAtTime(760, now + 0.068);

  clickGain.gain.setValueAtTime(0.0001, now + 0.04);
  clickGain.gain.linearRampToValueAtTime(0.28, now + 0.043);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

  clickOsc.connect(clickGain);
  clickGain.connect(out);
  clickOsc.start(now + 0.04);
  clickOsc.stop(now + 0.078);
}

function scheduleStepperPulse(
  ctx: AudioContext,
  out: AudioNode,
  start: number,
  dur: number,
  freq: number,
  noiseCenterHz: number,
  noiseGainPeak: number,
  motorGainPeak: number,
): void {
  const bufLen = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) {
    const t = i / bufLen;
    ch[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t);
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(noiseCenterHz, start);
  filter.Q.setValueAtTime(0.85, start);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(noiseGainPeak, start);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(out);
  noise.start(start);

  const hum = ctx.createOscillator();
  const humGain = ctx.createGain();
  hum.type = 'sawtooth';
  hum.frequency.setValueAtTime(freq, start);
  hum.frequency.linearRampToValueAtTime(freq - 14, start + dur);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(Math.max(480, freq * 3.4), start);

  humGain.gain.setValueAtTime(0.0001, start);
  humGain.gain.linearRampToValueAtTime(motorGainPeak, start + Math.min(0.04, dur * 0.2));
  humGain.gain.setValueAtTime(motorGainPeak * 0.88, start + Math.max(0.05, dur - 0.05));
  humGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  hum.connect(lowpass);
  lowpass.connect(humGain);
  humGain.connect(out);
  hum.start(start);
  hum.stop(start + dur + 0.02);
}

function scheduleCutterRelease(
  ctx: AudioContext,
  out: AudioNode,
  cutTime: number,
  sharp = true,
): void {
  const cutDur = sharp ? 0.065 : 0.05;
  const cutBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * cutDur), ctx.sampleRate);
  const cutData = cutBuf.getChannelData(0);
  for (let i = 0; i < cutData.length; i++) {
    cutData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (cutData.length * 0.25));
  }
  const cutNoise = ctx.createBufferSource();
  cutNoise.buffer = cutBuf;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(sharp ? 1500 : 1000, cutTime);

  const cutGain = ctx.createGain();
  cutGain.gain.setValueAtTime(sharp ? 0.6 : 0.36, cutTime);
  cutGain.gain.exponentialRampToValueAtTime(0.001, cutTime + cutDur);

  cutNoise.connect(hp);
  hp.connect(cutGain);
  cutGain.connect(out);
  cutNoise.start(cutTime);

  const latchOsc = ctx.createOscillator();
  const latchGain = ctx.createGain();
  latchOsc.type = 'triangle';
  latchOsc.frequency.setValueAtTime(sharp ? 1450 : 960, cutTime);
  latchOsc.frequency.exponentialRampToValueAtTime(sharp ? 520 : 380, cutTime + 0.032);

  latchGain.gain.setValueAtTime(0.0001, cutTime);
  latchGain.gain.linearRampToValueAtTime(sharp ? 0.28 : 0.22, cutTime + 0.002);
  latchGain.gain.exponentialRampToValueAtTime(0.0001, cutTime + 0.04);

  latchOsc.connect(latchGain);
  latchGain.connect(out);
  latchOsc.start(cutTime);
  latchOsc.stop(cutTime + 0.045);
}

/**
 * Layout-specific analog dispenser sound profiles synced to each format's
 * mechanical ejection choreography:
 * - strip-4: 4 rhythmic thermal-stepper feeds + crisp guillotine cut
 * - strip-3: 3 brisk arcade chute pulls + crisp metal cut
 * - grid-2x3: 2 deep heavy studio lab roller pulls + soft sheet release
 * - grid-2x2: 2 smooth dye-sub pass glides + soft tabletop click
 * - polaroid: iconic continuous high-whirr instant-camera film ejection + roller snap
 */
export function playDispenserFeed(
  muted: boolean,
  layoutId: LayoutId = 'strip-4',
): void {
  if (muted) return;
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  const baseNow = ctx.currentTime;

  if (layoutId === 'polaroid') {
    // Classic swift continuous SX-70 / Instant 600 motorized film ejection whirr
    scheduleStepperPulse(ctx, out, baseNow + 0.03, 0.84, 315, 1650, 0.3, 0.2);
    scheduleCutterRelease(ctx, out, baseNow + 0.88, true);
    return;
  }

  if (layoutId === 'strip-3') {
    const pulses = [
      { offset: 0.04, dur: 0.36, freq: 215 },
      { offset: 0.52, dur: 0.38, freq: 222 },
      { offset: 1.02, dur: 0.38, freq: 210 },
    ];
    for (const p of pulses) {
      scheduleStepperPulse(ctx, out, baseNow + p.offset, p.dur, p.freq, 1250, 0.32, 0.16);
    }
    scheduleCutterRelease(ctx, out, baseNow + 1.44, true);
    return;
  }

  if (layoutId === 'grid-2x3') {
    // Heavy pro-lab contact-sheet twin rollers
    scheduleStepperPulse(ctx, out, baseNow + 0.05, 0.72, 152, 920, 0.34, 0.19);
    scheduleStepperPulse(ctx, out, baseNow + 0.92, 0.78, 146, 880, 0.34, 0.19);
    scheduleCutterRelease(ctx, out, baseNow + 1.74, false);
    return;
  }

  if (layoutId === 'grid-2x2') {
    // Smooth tabletop dye-sub 2-pass glide
    scheduleStepperPulse(ctx, out, baseNow + 0.05, 0.52, 236, 1320, 0.26, 0.14);
    scheduleStepperPulse(ctx, out, baseNow + 0.76, 0.74, 248, 1380, 0.28, 0.15);
    scheduleCutterRelease(ctx, out, baseNow + 1.54, false);
    return;
  }

  // Default: Classic 4-Cut Kiosk Thermal Strip (4 distinct frame steps + guillotine cut)
  const pulses = [
    { offset: 0.04, dur: 0.34, freq: 196 },
    { offset: 0.48, dur: 0.34, freq: 202 },
    { offset: 0.94, dur: 0.36, freq: 194 },
    { offset: 1.42, dur: 0.36, freq: 198 },
  ];
  for (const p of pulses) {
    scheduleStepperPulse(ctx, out, baseNow + p.offset, p.dur, p.freq, 1150, 0.32, 0.16);
  }
  scheduleCutterRelease(ctx, out, baseNow + 1.84, true);
}
