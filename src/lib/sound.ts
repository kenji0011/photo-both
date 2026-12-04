let audioCtx: AudioContext | null = null;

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

/** Crisp tactile camera-dial click for buttons, options, and switches */
export function playToggleClick(muted: boolean, accent = false): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(accent ? 980 : 720, now);
  osc.frequency.exponentialRampToValueAtTime(accent ? 360 : 280, now + 0.026);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

/** Soft tactile matte-paper pop when placing or dropping a sticker */
export function playStickerPop(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.045);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.08, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

/** Subtle analog timer tick during countdown */
export function playCountdownTick(muted: boolean, isUrgent = false): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(isUrgent ? 1120 : 840, now);
  osc.frequency.exponentialRampToValueAtTime(isUrgent ? 580 : 420, now + 0.045);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.08, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

/** Crisp tactile 35mm mechanical SLR shutter click */
export function playShutterClick(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Shutter curtain noise transient
  const duration = 0.075;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.exp(-i / (bufferSize * 0.18));
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(2400, now);
  bandpass.Q.setValueAtTime(1.1, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.24, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  noise.connect(bandpass);
  bandpass.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);

  // 2. Mechanical mirror thud
  const thudOsc = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thudOsc.type = 'sine';
  thudOsc.frequency.setValueAtTime(175, now);
  thudOsc.frequency.exponentialRampToValueAtTime(52, now + 0.065);

  thudGain.gain.setValueAtTime(0.18, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

  thudOsc.connect(thudGain);
  thudGain.connect(ctx.destination);
  thudOsc.start(now);
  thudOsc.stop(now + 0.075);

  // 3. Return-curtain micro click
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = 'square';
  clickOsc.frequency.setValueAtTime(1600, now + 0.042);
  clickOsc.frequency.exponentialRampToValueAtTime(600, now + 0.06);

  clickGain.gain.setValueAtTime(0.0001, now + 0.04);
  clickGain.gain.linearRampToValueAtTime(0.035, now + 0.043);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

  clickOsc.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickOsc.start(now + 0.04);
  clickOsc.stop(now + 0.07);
}

/**
 * Realistic stepped kiosk thermal-printer paper-feed audio synced to the 2.0s
 * staged dispenser ejection animation: 3 rhythmic stepper motor whirrs + crisp paper cut snick!
 */
export function playDispenserFeed(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const baseNow = ctx.currentTime;

  // 3 rhythmic mechanical stepper-motor paper feed bursts
  const pulses = [
    { offset: 0.05, dur: 0.42, freq: 148 },
    { offset: 0.62, dur: 0.42, freq: 152 },
    { offset: 1.18, dur: 0.44, freq: 146 },
  ];

  for (const p of pulses) {
    const start = baseNow + p.offset;

    // Soft paper friction noise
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
    filter.frequency.setValueAtTime(720, start);
    filter.Q.setValueAtTime(0.9, start);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.05, start);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(start);

    // Subtle mechanical stepper motor hum
    const hum = ctx.createOscillator();
    const humGain = ctx.createGain();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(p.freq, start);
    hum.frequency.linearRampToValueAtTime(p.freq - 10, start + p.dur);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(340, start);

    humGain.gain.setValueAtTime(0.0001, start);
    humGain.gain.linearRampToValueAtTime(0.022, start + 0.04);
    humGain.gain.setValueAtTime(0.02, start + p.dur - 0.05);
    humGain.gain.exponentialRampToValueAtTime(0.0001, start + p.dur);

    hum.connect(lowpass);
    lowpass.connect(humGain);
    humGain.connect(ctx.destination);
    hum.start(start);
    hum.stop(start + p.dur + 0.02);
  }

  // Final crisp thermal-cutter paper release "snick" at 1.72s
  const cutTime = baseNow + 1.72;
  const cutDur = 0.055;
  const cutBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * cutDur), ctx.sampleRate);
  const cutData = cutBuf.getChannelData(0);
  for (let i = 0; i < cutData.length; i++) {
    cutData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (cutData.length * 0.25));
  }
  const cutNoise = ctx.createBufferSource();
  cutNoise.buffer = cutBuf;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(1800, cutTime);

  const cutGain = ctx.createGain();
  cutGain.gain.setValueAtTime(0.11, cutTime);
  cutGain.gain.exponentialRampToValueAtTime(0.001, cutTime + cutDur);

  cutNoise.connect(hp);
  hp.connect(cutGain);
  cutGain.connect(ctx.destination);
  cutNoise.start(cutTime);
}
