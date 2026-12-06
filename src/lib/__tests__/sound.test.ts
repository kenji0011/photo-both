import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LAYOUT_ORDER } from '../layouts';
import {
  playCountdownTick,
  playDispenserFeed,
  playShutterClick,
  playStickerPop,
  playToggleClick,
} from '../sound';

function createMockAudioParam(initial = 0) {
  return {
    value: initial,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
}

function installMockAudioContext() {
  const oscTypes: OscillatorType[] = [];
  let createdSources = 0;
  let createdConvolvers = 0;

  class MockAudioContext {
    sampleRate = 44100;
    currentTime = 1.0;
    state: AudioContextState = 'running';
    destination = {};
    resume = vi.fn().mockResolvedValue(undefined);

    createGain() {
      return {
        context: this,
        gain: createMockAudioParam(1),
        connect: vi.fn(),
      };
    }

    createBiquadFilter() {
      return {
        type: 'lowpass' as BiquadFilterType,
        frequency: createMockAudioParam(1000),
        Q: createMockAudioParam(1),
        gain: createMockAudioParam(0),
        connect: vi.fn(),
      };
    }

    createDynamicsCompressor() {
      return {
        threshold: createMockAudioParam(-12),
        knee: createMockAudioParam(14),
        ratio: createMockAudioParam(3.5),
        attack: createMockAudioParam(0.003),
        release: createMockAudioParam(0.09),
        connect: vi.fn(),
      };
    }

    createConvolver() {
      createdConvolvers++;
      return {
        buffer: null as AudioBuffer | null,
        connect: vi.fn(),
      };
    }

    createBuffer(channels: number, length: number, sampleRate: number) {
      const channelData = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        duration: length / sampleRate,
        getChannelData: (ch: number) => channelData[ch],
      } as unknown as AudioBuffer;
    }

    createBufferSource() {
      createdSources++;
      return {
        buffer: null as AudioBuffer | null,
        loop: false,
        playbackRate: createMockAudioParam(1),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
    }

    createOscillator() {
      let type: OscillatorType = 'sine';
      return {
        get type() {
          return type;
        },
        set type(next: OscillatorType) {
          type = next;
          oscTypes.push(next);
        },
        frequency: createMockAudioParam(440),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
    }
  }

  vi.stubGlobal('window', {
    AudioContext: MockAudioContext,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });

  return {
    getOscTypes: () => oscTypes,
    getCreatedSources: () => createdSources,
    getCreatedConvolvers: () => createdConvolvers,
  };
}

describe('analog foley sound engine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('produces no audio work when muted', () => {
    const spy = installMockAudioContext();
    playToggleClick(true);
    playToggleClick(true, true);
    playStickerPop(true);
    playCountdownTick(true, false);
    playCountdownTick(true, true);
    playShutterClick(true);
    playDispenserFeed(true, 'strip-4');

    expect(spy.getCreatedSources()).toBe(0);
    expect(spy.getOscTypes()).toHaveLength(0);
  });

  it('synthesizes every analog foley cue cleanly with studio room ambience and zero sawtooth buzz', () => {
    const spy = installMockAudioContext();

    expect(() => {
      playToggleClick(false);
      playToggleClick(false, true);
      playStickerPop(false);
      playCountdownTick(false, false);
      playCountdownTick(false, true);
      playShutterClick(false);
      for (const layoutId of LAYOUT_ORDER) {
        playDispenserFeed(false, layoutId);
      }
    }).not.toThrow();

    expect(spy.getCreatedConvolvers()).toBe(1);
    expect(spy.getCreatedSources()).toBeGreaterThan(20);
    // Ensure we never regress back to buzzing raw sawtooth oscillators
    expect(spy.getOscTypes()).not.toContain('sawtooth');
  });
});
