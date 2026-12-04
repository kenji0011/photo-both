import { describe, expect, it } from 'vitest';
import { BURST_FRAME_COUNT, RingBuffer } from '../burstBuffer';

describe('RingBuffer', () => {
  it('retains only the latest N items in chronological FIFO order', () => {
    const buf = new RingBuffer<number>(BURST_FRAME_COUNT);
    for (let i = 1; i <= 25; i++) {
      buf.push(i);
    }

    expect(buf.size).toBe(BURST_FRAME_COUNT);
    expect(buf.snapshot()).toEqual([
      11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
    ]);
  });

  it('returns an isolated snapshot copy that does not mutate on later pushes or clear', () => {
    const buf = new RingBuffer<string>(4);
    buf.push('a');
    buf.push('b');
    const snap = buf.snapshot();

    buf.push('c');
    buf.clear();

    expect(snap).toEqual(['a', 'b']);
    expect(buf.size).toBe(0);
    expect(buf.snapshot()).toEqual([]);
  });

  it('throws if initialized with capacity < 1', () => {
    expect(() => new RingBuffer(0)).toThrow();
  });
});
