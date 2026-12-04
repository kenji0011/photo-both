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

/**
 * Realistic stepped kiosk thermal-printer paper-feed audio synced to the 2.0s
 * staged dispenser ejection animation: 3 rhythmic stepper motor whirrs + crisp paper cut snick!
 */
export function playDispenserFeed(muted: boolean): void {
  if (muted) return;
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  const baseNow = ctx.currentTime;

  // 3 rhythmic mechanical stepper-motor paper feed bursts
  const pulses = [
    { offset: 0.05, dur: 0.42, freq: 196 },
    { offset: 0.62, dur: 0.42, freq: 202 },
    { offset: 1.18, dur: 0.44, freq: 192 },
  ];

  for (const p of pulses) {
    const start = baseNow + p.offset;

    // Paper-feed friction noise
    const bufLen = Math.floor(ctx.sampleRate * p.dur);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const t = i / bufLen;
      const env = Math.sin(Math.PI * t);
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, start);
    filter.Q.setValueAtTime(0.85, start);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.32, start);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);
    noise.start(start);

    // Mechanical stepper motor hum (clear mid-range harmonics audible on phones)
    const hum = ctx.createOscillator();
    const humGain = ctx.createGain();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(p.freq, start);
    hum.frequency.linearRampToValueAtTime(p.freq - 14, start + p.dur);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(680, start);

    humGain.gain.setValueAtTime(0.0001, start);
    humGain.gain.linearRampToValueAtTime(0.16, start + 0.04);
    humGain.gain.setValueAtTime(0.14, start + p.dur - 0.05);
    humGain.gain.exponentialRampToValueAtTime(0.0001, start + p.dur);

    hum.connect(lowpass);
    lowpass.connect(humGain);
    humGain.connect(out);
    hum.start(start);
    hum.stop(start + p.dur + 0.02);
  }

  // Final crisp thermal-cutter paper release "snick" at 1.72s
  const cutTime = baseNow + 1.72;
  const cutDur = 0.065;
  const cutBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * cutDur), ctx.sampleRate);
  const cutData = cutBuf.getChannelData(0);
  for (let i = 0; i < cutData.length; i++) {
    cutData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (cutData.length * 0.25));
  }
  const cutNoise = ctx.createBufferSource();
  cutNoise.buffer = cutBuf;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(1500, cutTime);

  const cutGain = ctx.createGain();
  cutGain.gain.setValueAtTime(0.6, cutTime);
  cutGain.gain.exponentialRampToValueAtTime(0.001, cutTime + cutDur);

  cutNoise.connect(hp);
  hp.connect(cutGain);
  cutGain.connect(out);
  cutNoise.start(cutTime);

  // Subtle cutter latch metallic snick
  const latchOsc = ctx.createOscillator();
  const latchGain = ctx.createGain();
  latchOsc.type = 'triangle';
  latchOsc.frequency.setValueAtTime(1450, cutTime);
  latchOsc.frequency.exponentialRampToValueAtTime(520, cutTime + 0.032);

  latchGain.gain.setValueAtTime(0.0001, cutTime);
  latchGain.gain.linearRampToValueAtTime(0.28, cutTime + 0.002);
  latchGain.gain.exponentialRampToValueAtTime(0.0001, cutTime + 0.04);

  latchOsc.connect(latchGain);
  latchGain.connect(out);
  latchOsc.start(cutTime);
  latchOsc.stop(cutTime + 0.045);
}
