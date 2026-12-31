import type {
  AppState,
  CapturedShot,
  DuoPlacementId,
  DuoSplitMode,
  DuoSyncConfig,
  FilterId,
  LayoutId,
  PaperFinishId,
  TimerMode,
} from '../types/booth';
import { FILM_FILTERS } from './filters';
import { PAPER_FINISHES } from './finishes';
import { LAYOUTS } from './layouts';

// Unambiguous uppercase alphanumeric alphabet (excludes 0/O, 1/I/L)
const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;
export const DUO_PEER_PREFIX = 'koma-duo-';
// 48 KB stays comfortably beneath cross-browser WebRTC SCTP message caps (64-256 KB)
export const DUO_CHUNK_SIZE = 48 * 1024;

// Defensive upper bounds to protect connected peers against malformed/abusive P2P payloads
export const DUO_MAX_SLOT_INDEX = 12;
export const DUO_MAX_BURST_COUNT = 30;
export const DUO_MAX_CHUNKS_PER_PART = 250; // 250 × 48 KB = 12 MB ceiling per image
export const DUO_MAX_CHUNK_BYTES = 128 * 1024;
export const DUO_MAX_ACTIVE_TRANSFERS = 12;

const ALLOWED_DUO_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export function sanitizeDuoImageMime(raw?: string): string {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (ALLOWED_DUO_IMAGE_MIMES.has(clean)) {
      return clean;
    }
  }
  return 'image/jpeg';
}

const ALLOWED_TIMER_MODES = new Set<TimerMode>([0, 3, 5, 10]);
const ALLOWED_SPLIT_MODES = new Set<DuoSplitMode>([
  'side-by-side',
  'top-bottom',
]);
const ALLOWED_PLACEMENTS = new Set<DuoPlacementId>([
  'alternate',
  'halves',
  'columns',
  'rows',
  'checker',
  'single',
  'together',
]);
const ALLOWED_STEPS = new Set<AppState>([
  'entrance',
  'select-card',
  'capture',
  'dispenser',
]);

/**
 * Validates an untrusted `SYNC_CONFIG` payload received over WebRTC against
 * whitelisted layouts, finishes, filters, timer modes, and placements.
 */
export function sanitizeDuoSyncConfig(raw: unknown): DuoSyncConfig | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const candidate = raw as Record<string, unknown>;

  if (
    typeof candidate.layoutId !== 'string' ||
    !Object.prototype.hasOwnProperty.call(LAYOUTS, candidate.layoutId)
  ) {
    return null;
  }
  if (
    typeof candidate.finishId !== 'string' ||
    !Object.prototype.hasOwnProperty.call(PAPER_FINISHES, candidate.finishId)
  ) {
    return null;
  }
  const filterId = sanitizeDuoFilterId(candidate.filterId);
  if (!filterId) return null;

  const timerMode = candidate.timerMode as TimerMode;
  if (!ALLOWED_TIMER_MODES.has(timerMode)) return null;

  const splitMode = candidate.splitMode as DuoSplitMode;
  if (!ALLOWED_SPLIT_MODES.has(splitMode)) return null;

  const step = candidate.step as AppState;
  if (!ALLOWED_STEPS.has(step)) return null;

  const placement: DuoPlacementId =
    typeof candidate.placement === 'string' &&
    ALLOWED_PLACEMENTS.has(candidate.placement as DuoPlacementId)
      ? (candidate.placement as DuoPlacementId)
      : 'alternate';

  return {
    layoutId: candidate.layoutId as LayoutId,
    finishId: candidate.finishId as PaperFinishId,
    filterId,
    timerMode,
    liveBurstEnabled: Boolean(candidate.liveBurstEnabled),
    splitMode,
    swapSides: Boolean(candidate.swapSides),
    placement,
    step,
  };
}

export function sanitizeDuoFilterId(raw: unknown): FilterId | undefined {
  if (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(FILM_FILTERS, raw)
  ) {
    return raw as FilterId;
  }
  return undefined;
}

export function generateRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    out += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function isValidRoomCode(raw: string): boolean {
  const clean = normalizeRoomCode(raw);
  if (clean.length !== ROOM_CODE_LENGTH) return false;
  for (let i = 0; i < clean.length; i++) {
    if (!ROOM_ALPHABET.includes(clean[i])) return false;
  }
  return true;
}

export function formatRoomCode(raw: string): string {
  const clean = normalizeRoomCode(raw);
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)}-${clean.slice(3)}`;
}

export function roomCodeToPeerId(code: string): string {
  return `${DUO_PEER_PREFIX}${normalizeRoomCode(code).toLowerCase()}`;
}

export function parseRoomCodeFromUrl(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const candidate = params.get('room');
    if (!candidate) return null;
    const normalized = normalizeRoomCode(candidate);
    return isValidRoomCode(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

export function buildInviteUrl(
  code: string,
  origin: string,
  pathname = '/',
): string {
  const clean = normalizeRoomCode(code);
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${origin.replace(/\/$/, '')}${cleanPath}?room=${encodeURIComponent(clean)}`;
}

export type DuoMessage =
  | { type: 'SYNC_CONFIG'; config: DuoSyncConfig }
  | {
      type: 'COUNTDOWN_TICK';
      slotIndex: number;
      secondsLeft: number | null;
      totalSlots: number;
    }
  | { type: 'SHUTTER_FLASH'; slotIndex: number }
  | {
      type: 'SHOT_START';
      transferId: string;
      slotIndex: number;
      shotId: string;
      capturedAt: number;
      burstCount: number;
      filterId?: FilterId;
    }
  | {
      type: 'SHOT_PART_CHUNK';
      transferId: string;
      partKind: 'still' | 'burst';
      partIndex: number;
      mimeType: string;
      chunkIndex: number;
      totalChunks: number;
      data: ArrayBuffer | Uint8Array;
    }
  | { type: 'SWAP_SLOTS'; fromIndex: number; toIndex: number }
  | { type: 'CLEAR_SHOTS' }
  | { type: 'ENTER_PRINT' }
  | { type: 'LEAVE' }
  | { type: 'PING'; ts: number }
  | { type: 'PONG'; ts: number };

export function isDuoMessage(value: unknown): value is DuoMessage {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof (value as { type: unknown }).type === 'string'
  );
}

/**
 * Slices a Blob into fixed-size Uint8Array chunks suitable for reliable WebRTC DataChannels.
 */
export async function chunkBlob(
  blob: Blob,
  chunkSize = DUO_CHUNK_SIZE,
): Promise<Uint8Array[]> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength === 0) {
    return [new Uint8Array(0)];
  }
  const chunks: Uint8Array[] = [];
  for (let offset = 0; offset < bytes.byteLength; offset += chunkSize) {
    chunks.push(bytes.slice(offset, Math.min(bytes.byteLength, offset + chunkSize)));
  }
  return chunks;
}

function toUint8Array(data: ArrayBuffer | Uint8Array): Uint8Array {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) {
    const view = data as ArrayBufferView;
    return new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  }
  return new Uint8Array(0);
}

interface PendingPart {
  mimeType: string;
  totalChunks: number;
  receivedCount: number;
  chunks: (Uint8Array | null)[];
  completedBlob: Blob | null;
}

interface PendingTransfer {
  slotIndex: number;
  shotId: string;
  capturedAt: number;
  burstCount: number;
  filterId?: FilterId;
  stillPart: PendingPart | null;
  burstParts: (PendingPart | null)[];
  completedParts: number;
  totalParts: number;
}

export interface ReassembledShotEvent {
  slotIndex: number;
  shot: CapturedShot;
}

export interface TransferProgressInfo {
  slotIndex: number;
  completedParts: number;
  totalParts: number;
}

/**
 * Stateful reassembler for chunked Duo shots (still + rolling 1.5s burst frames)
 * arriving over a WebRTC DataChannel.
 */
export class ShotChunkReassembler {
  private readonly transfers = new Map<string, PendingTransfer>();

  start(msg: Extract<DuoMessage, { type: 'SHOT_START' }>): TransferProgressInfo | null {
    if (
      typeof msg.transferId !== 'string' ||
      msg.transferId.length === 0 ||
      msg.transferId.length > 128 ||
      typeof msg.shotId !== 'string' ||
      msg.shotId.length === 0 ||
      msg.shotId.length > 128 ||
      !Number.isInteger(msg.slotIndex) ||
      msg.slotIndex < 0 ||
      msg.slotIndex >= DUO_MAX_SLOT_INDEX ||
      !Number.isInteger(msg.burstCount) ||
      msg.burstCount < 0 ||
      msg.burstCount > DUO_MAX_BURST_COUNT
    ) {
      return null;
    }

    // Evict any earlier incomplete transfer for the same slot so a stale chunk
    // from before a retake can never finish late and overwrite the newer shot.
    for (const [existingId, existing] of this.transfers.entries()) {
      if (existing.slotIndex === msg.slotIndex) {
        this.transfers.delete(existingId);
      }
    }

    // Cap total concurrent in-flight transfers to bound memory use
    while (this.transfers.size >= DUO_MAX_ACTIVE_TRANSFERS) {
      const oldestKey = this.transfers.keys().next().value;
      if (oldestKey === undefined) break;
      this.transfers.delete(oldestKey);
    }

    const safeBurstCount = msg.burstCount;
    const totalParts = 1 + safeBurstCount;
    const safeFilterId = sanitizeDuoFilterId(msg.filterId);
    const safeCapturedAt =
      typeof msg.capturedAt === 'number' && Number.isFinite(msg.capturedAt)
        ? msg.capturedAt
        : Date.now();

    this.transfers.set(msg.transferId, {
      slotIndex: msg.slotIndex,
      shotId: msg.shotId,
      capturedAt: safeCapturedAt,
      burstCount: safeBurstCount,
      ...(safeFilterId ? { filterId: safeFilterId } : {}),
      stillPart: null,
      burstParts: Array.from({ length: safeBurstCount }, () => null),
      completedParts: 0,
      totalParts,
    });
    return {
      slotIndex: msg.slotIndex,
      completedParts: 0,
      totalParts,
    };
  }

  pushChunk(
    msg: Extract<DuoMessage, { type: 'SHOT_PART_CHUNK' }>,
  ): { progress: TransferProgressInfo; completed: ReassembledShotEvent | null } | null {
    const transfer = this.transfers.get(msg.transferId);
    if (!transfer) return null;

    if (
      !Number.isInteger(msg.totalChunks) ||
      msg.totalChunks < 1 ||
      msg.totalChunks > DUO_MAX_CHUNKS_PER_PART ||
      !Number.isInteger(msg.chunkIndex) ||
      msg.chunkIndex < 0 ||
      msg.chunkIndex >= msg.totalChunks
    ) {
      return null;
    }

    const chunkBytes = toUint8Array(msg.data);
    if (chunkBytes.byteLength > DUO_MAX_CHUNK_BYTES) {
      return null;
    }

    const totalChunks = msg.totalChunks;
    const safeMime = sanitizeDuoImageMime(msg.mimeType);

    let part: PendingPart | null = null;
    if (msg.partKind === 'still') {
      if (!transfer.stillPart) {
        transfer.stillPart = {
          mimeType: safeMime,
          totalChunks,
          receivedCount: 0,
          chunks: Array.from({ length: totalChunks }, () => null),
          completedBlob: null,
        };
      }
      part = transfer.stillPart;
    } else if (msg.partKind === 'burst') {
      if (
        !Number.isInteger(msg.partIndex) ||
        msg.partIndex < 0 ||
        msg.partIndex >= transfer.burstCount
      ) {
        return null;
      }
      if (!transfer.burstParts[msg.partIndex]) {
        transfer.burstParts[msg.partIndex] = {
          mimeType: safeMime,
          totalChunks,
          receivedCount: 0,
          chunks: Array.from({ length: totalChunks }, () => null),
          completedBlob: null,
        };
      }
      part = transfer.burstParts[msg.partIndex];
    } else {
      return null;
    }

    if (!part || msg.chunkIndex >= part.chunks.length) return null;

    if (part.chunks[msg.chunkIndex] === null) {
      part.chunks[msg.chunkIndex] = chunkBytes;
      part.receivedCount += 1;
    }

    if (part.completedBlob === null && part.receivedCount >= part.totalChunks) {
      const blobParts = part.chunks.map((chunk) => {
        const bytes = chunk ?? new Uint8Array(0);
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        return copy.buffer;
      });
      part.completedBlob = new Blob(blobParts, {
        type: part.mimeType || 'image/jpeg',
      });
      transfer.completedParts += 1;
    }

    const progress: TransferProgressInfo = {
      slotIndex: transfer.slotIndex,
      completedParts: transfer.completedParts,
      totalParts: transfer.totalParts,
    };

    const allBurstReady = transfer.burstParts.every(
      (p) => p !== null && p.completedBlob !== null,
    );
    if (transfer.stillPart?.completedBlob && allBurstReady) {
      const stillBlob = transfer.stillPart.completedBlob;
      const burstBlobs = transfer.burstParts
        .map((p) => p?.completedBlob)
        .filter((b): b is Blob => b !== null && b !== undefined);

      const shot: CapturedShot = {
        id: transfer.shotId,
        stillBlob,
        stillUrl:
          typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
            ? URL.createObjectURL(stillBlob)
            : '',
        burstBlobs,
        capturedAt: transfer.capturedAt,
        source: 'camera',
        ...(transfer.filterId ? { filterId: transfer.filterId } : {}),
      };

      const slotIndex = transfer.slotIndex;
      this.transfers.delete(msg.transferId);
      return {
        progress,
        completed: { slotIndex, shot },
      };
    }

    return { progress, completed: null };
  }

  clear(): void {
    this.transfers.clear();
  }
}
