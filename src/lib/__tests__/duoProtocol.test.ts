import { describe, expect, it } from 'vitest';
import {
  DUO_MAX_BURST_COUNT,
  DUO_MAX_CHUNKS_PER_PART,
  DUO_MAX_CHUNK_BYTES,
  ROOM_CODE_LENGTH,
  ShotChunkReassembler,
  buildInviteUrl,
  chunkBlob,
  formatRoomCode,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  parseRoomCodeFromUrl,
  roomCodeToPeerId,
  sanitizeDuoFilterId,
  sanitizeDuoImageMime,
  sanitizeDuoSyncConfig,
} from '../duoProtocol';

describe('duoProtocol room codes & URLs', () => {
  it('generates valid 6-character unambiguous room codes', () => {
    for (let i = 0; i < 20; i++) {
      const code = generateRoomCode();
      expect(code).toHaveLength(ROOM_CODE_LENGTH);
      expect(isValidRoomCode(code)).toBe(true);
      expect(code).not.toMatch(/[01OIL]/);
    }
  });

  it('normalizes, formats, and maps room codes to deterministic peer IDs', () => {
    expect(normalizeRoomCode(' 7x4-k9m ')).toBe('7X4K9M');
    expect(formatRoomCode('7x4k9m')).toBe('7X4-K9M');
    expect(roomCodeToPeerId('7X4-K9M')).toBe('koma-duo-7x4k9m');
    expect(isValidRoomCode('7X4-K9M')).toBe(true);
    expect(isValidRoomCode('000OOO')).toBe(false);
    expect(isValidRoomCode('ABC')).toBe(false);
  });

  it('builds and parses shareable invite URLs cleanly', () => {
    const url = buildInviteUrl('7X4-K9M', 'https://koma-booth.vercel.app/', '/');
    expect(url).toBe('https://koma-booth.vercel.app/?room=7X4K9M');
    expect(parseRoomCodeFromUrl('?room=7x4-k9m')).toBe('7X4K9M');
    expect(parseRoomCodeFromUrl('?room=bad')).toBeNull();
    expect(parseRoomCodeFromUrl('')).toBeNull();
  });
});

describe('duoProtocol chunking & ShotChunkReassembler', () => {
  it('round-trips a multi-chunk still and multiple burst frames accurately', async () => {
    const stillBytes = new Uint8Array(120_000);
    for (let i = 0; i < stillBytes.length; i++) stillBytes[i] = i % 251;
    const stillBlob = new Blob([stillBytes], { type: 'image/jpeg' });

    const burstA = new Blob([new Uint8Array([1, 2, 3, 4, 5])], {
      type: 'image/jpeg',
    });
    const burstB = new Blob([new Uint8Array([9, 8, 7, 6, 5, 4])], {
      type: 'image/jpeg',
    });

    const reassembler = new ShotChunkReassembler();
    const startProgress = reassembler.start({
      type: 'SHOT_START',
      transferId: 'tx-1',
      slotIndex: 2,
      shotId: 'shot-2',
      capturedAt: 1700000000000,
      burstCount: 2,
    });
    expect(startProgress).toEqual({
      slotIndex: 2,
      completedParts: 0,
      totalParts: 3,
    });

    const stillChunks = await chunkBlob(stillBlob, 48 * 1024);
    expect(stillChunks.length).toBe(3);

    let lastResult = null;
    for (let i = 0; i < stillChunks.length; i++) {
      lastResult = reassembler.pushChunk({
        type: 'SHOT_PART_CHUNK',
        transferId: 'tx-1',
        partKind: 'still',
        partIndex: 0,
        mimeType: 'image/jpeg',
        chunkIndex: i,
        totalChunks: stillChunks.length,
        data: stillChunks[i],
      });
    }
    expect(lastResult?.completed).toBeNull();
    expect(lastResult?.progress.completedParts).toBe(1);

    const burstAChunks = await chunkBlob(burstA, 48 * 1024);
    reassembler.pushChunk({
      type: 'SHOT_PART_CHUNK',
      transferId: 'tx-1',
      partKind: 'burst',
      partIndex: 0,
      mimeType: 'image/jpeg',
      chunkIndex: 0,
      totalChunks: burstAChunks.length,
      data: burstAChunks[0],
    });

    const burstBChunks = await chunkBlob(burstB, 48 * 1024);
    const finalRes = reassembler.pushChunk({
      type: 'SHOT_PART_CHUNK',
      transferId: 'tx-1',
      partKind: 'burst',
      partIndex: 1,
      mimeType: 'image/jpeg',
      chunkIndex: 0,
      totalChunks: burstBChunks.length,
      data: burstBChunks[0],
    });

    expect(finalRes?.completed).not.toBeNull();
    expect(finalRes?.completed?.slotIndex).toBe(2);
    expect(finalRes?.completed?.shot.id).toBe('shot-2');
    expect(finalRes?.completed?.shot.burstBlobs).toHaveLength(2);

    const rebuiltStill = new Uint8Array(
      await finalRes!.completed!.shot.stillBlob.arrayBuffer(),
    );
    expect(rebuiltStill.length).toBe(stillBytes.length);
    expect(rebuiltStill[0]).toBe(stillBytes[0]);
    expect(rebuiltStill[stillBytes.length - 1]).toBe(
      stillBytes[stillBytes.length - 1],
    );

    const rebuiltBurstB = new Uint8Array(
      await finalRes!.completed!.shot.burstBlobs[1].arrayBuffer(),
    );
    expect(Array.from(rebuiltBurstB)).toEqual([9, 8, 7, 6, 5, 4]);
  });

  it('preserves per-shot filterId and evicts stale in-flight transfers for the same slot on retake', () => {
    const reassembler = new ShotChunkReassembler();

    // Start an initial transfer for slot 1 (partially received)
    reassembler.start({
      type: 'SHOT_START',
      transferId: 'tx-old',
      slotIndex: 1,
      shotId: 'shot-old',
      capturedAt: 1700000001000,
      burstCount: 0,
      filterId: 'raw',
    });

    // Retake starts a newer transfer for the same slot 1 with a different filter
    reassembler.start({
      type: 'SHOT_START',
      transferId: 'tx-retake',
      slotIndex: 1,
      shotId: 'shot-retake',
      capturedAt: 1700000002000,
      burstCount: 0,
      filterId: 'ilford-bw',
    });

    // Late chunk from the superseded transfer is cleanly ignored
    const staleResult = reassembler.pushChunk({
      type: 'SHOT_PART_CHUNK',
      transferId: 'tx-old',
      partKind: 'still',
      partIndex: 0,
      mimeType: 'image/jpeg',
      chunkIndex: 0,
      totalChunks: 1,
      data: new Uint8Array([1, 2, 3]),
    });
    expect(staleResult).toBeNull();

    // Retake chunk completes cleanly with its captured per-shot filterId
    const retakeResult = reassembler.pushChunk({
      type: 'SHOT_PART_CHUNK',
      transferId: 'tx-retake',
      partKind: 'still',
      partIndex: 0,
      mimeType: 'image/jpeg',
      chunkIndex: 0,
      totalChunks: 1,
      data: new Uint8Array([7, 8, 9]),
    });
    expect(retakeResult?.completed?.slotIndex).toBe(1);
    expect(retakeResult?.completed?.shot.id).toBe('shot-retake');
    expect(retakeResult?.completed?.shot.filterId).toBe('ilford-bw');
  });

  it('rejects abusive chunk/burst bounds and sanitizes untrusted MIME types & filter IDs', () => {
    const reassembler = new ShotChunkReassembler();

    // Rejects out-of-range burstCount or slotIndex (OOM / index abuse defense)
    expect(
      reassembler.start({
        type: 'SHOT_START',
        transferId: 'tx-oom',
        slotIndex: 0,
        shotId: 'shot-oom',
        capturedAt: Date.now(),
        burstCount: DUO_MAX_BURST_COUNT + 500,
      }),
    ).toBeNull();

    expect(
      reassembler.start({
        type: 'SHOT_START',
        transferId: 'tx-bad-slot',
        slotIndex: -1,
        shotId: 'shot-bad',
        capturedAt: Date.now(),
        burstCount: 0,
      }),
    ).toBeNull();

    // Valid start with prototype-polluting / unknown filterId strips filterId cleanly
    expect(sanitizeDuoFilterId('__proto__')).toBeUndefined();
    expect(sanitizeDuoFilterId('evil-filter')).toBeUndefined();
    expect(sanitizeDuoFilterId('kodak-gold')).toBe('kodak-gold');

    // Untrusted MIME types fall back strictly to image/jpeg (blocks text/html & SVG blobs)
    expect(sanitizeDuoImageMime('text/html')).toBe('image/jpeg');
    expect(sanitizeDuoImageMime('image/svg+xml')).toBe('image/jpeg');
    expect(sanitizeDuoImageMime('image/webp')).toBe('image/webp');

    const started = reassembler.start({
      type: 'SHOT_START',
      transferId: 'tx-safe',
      slotIndex: 0,
      shotId: 'shot-safe',
      capturedAt: Date.now(),
      burstCount: 0,
      filterId: '__proto__' as never,
    });
    expect(started).not.toBeNull();

    // Rejects abusive totalChunks & oversized chunk payloads
    expect(
      reassembler.pushChunk({
        type: 'SHOT_PART_CHUNK',
        transferId: 'tx-safe',
        partKind: 'still',
        partIndex: 0,
        mimeType: 'text/html',
        chunkIndex: 0,
        totalChunks: DUO_MAX_CHUNKS_PER_PART + 1,
        data: new Uint8Array([1, 2, 3]),
      }),
    ).toBeNull();

    expect(
      reassembler.pushChunk({
        type: 'SHOT_PART_CHUNK',
        transferId: 'tx-safe',
        partKind: 'still',
        partIndex: 0,
        mimeType: 'image/jpeg',
        chunkIndex: 0,
        totalChunks: 1,
        data: new Uint8Array(DUO_MAX_CHUNK_BYTES + 1),
      }),
    ).toBeNull();

    // Legitimate chunk with spoofed HTML MIME reassembles safely as image/jpeg with no invalid filterId
    const res = reassembler.pushChunk({
      type: 'SHOT_PART_CHUNK',
      transferId: 'tx-safe',
      partKind: 'still',
      partIndex: 0,
      mimeType: 'text/html',
      chunkIndex: 0,
      totalChunks: 1,
      data: new Uint8Array([255, 216, 255]),
    });
    expect(res?.completed?.shot.stillBlob.type).toBe('image/jpeg');
    expect(res?.completed?.shot.filterId).toBeUndefined();
  });

  it('validates untrusted SYNC_CONFIG payloads and rejects prototype pollution', () => {
    expect(sanitizeDuoSyncConfig(null)).toBeNull();
    expect(
      sanitizeDuoSyncConfig({
        layoutId: '__proto__',
        finishId: 'seoul-white',
        filterId: 'raw',
        timerMode: 3,
        liveBurstEnabled: true,
        splitMode: 'side-by-side',
        swapSides: false,
        step: 'capture',
      }),
    ).toBeNull();

    expect(
      sanitizeDuoSyncConfig({
        layoutId: 'strip-4',
        finishId: 'seoul-white',
        filterId: 'kodak-gold',
        timerMode: 5,
        liveBurstEnabled: true,
        splitMode: 'side-by-side',
        swapSides: true,
        placement: 'alternate',
        step: 'capture',
      }),
    ).toEqual({
      layoutId: 'strip-4',
      finishId: 'seoul-white',
      filterId: 'kodak-gold',
      timerMode: 5,
      liveBurstEnabled: true,
      splitMode: 'side-by-side',
      swapSides: true,
      placement: 'alternate',
      step: 'capture',
    });
  });
});
