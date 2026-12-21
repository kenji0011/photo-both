import type { FilterId } from '../types/booth';

const MAX_CACHE_ENTRIES = 24;

interface CacheEntry {
  key: string;
  canvas: HTMLCanvasElement;
}

const sourceIds = new WeakMap<object, number>();
let nextSourceId = 1;
const lruEntries: CacheEntry[] = [];

function getSourceId(source: CanvasImageSource): number {
  const obj = source as unknown as object;
  let id = sourceIds.get(obj);
  if (id === undefined) {
    id = nextSourceId++;
    sourceIds.set(obj, id);
  }
  return id;
}

export interface FrameCacheKeyInput {
  source: CanvasImageSource;
  targetWidth: number;
  targetHeight: number;
  filterId: FilterId;
  filmGrain: boolean;
  lightDust: boolean;
  seedKey: number;
}

export function buildFrameFilterCacheKey(input: FrameCacheKeyInput): string {
  const sid = getSourceId(input.source);
  const grainFlag = input.filmGrain ? 1 : 0;
  const dustFlag = input.lightDust ? 1 : 0;
  return `${sid}|${input.targetWidth}x${input.targetHeight}|${input.filterId}|${grainFlag}|${dustFlag}|${input.seedKey}`;
}

function disposeCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Looks up a cached filtered slot canvas and promotes it to MRU on hit.
 */
export function getCachedFilteredFrame(key: string): HTMLCanvasElement | null {
  for (let i = lruEntries.length - 1; i >= 0; i--) {
    if (lruEntries[i].key === key) {
      const [entry] = lruEntries.splice(i, 1);
      lruEntries.push(entry);
      return entry.canvas;
    }
  }
  return null;
}

/**
 * Stores a rendered filtered slot canvas in the bounded LRU cache,
 * zeroing dimensions of any evicted canvas to release backing RAM immediately.
 */
export function setCachedFilteredFrame(
  key: string,
  canvas: HTMLCanvasElement,
): void {
  for (let i = 0; i < lruEntries.length; i++) {
    if (lruEntries[i].key === key) {
      const existing = lruEntries[i];
      if (existing.canvas !== canvas) {
        disposeCanvas(existing.canvas);
        existing.canvas = canvas;
      }
      lruEntries.splice(i, 1);
      lruEntries.push(existing);
      return;
    }
  }

  lruEntries.push({ key, canvas });

  while (lruEntries.length > MAX_CACHE_ENTRIES) {
    const oldest = lruEntries.shift();
    if (oldest) {
      disposeCanvas(oldest.canvas);
    }
  }
}

/**
 * Releases all cached filtered slot canvases and zeroes their backing buffers.
 */
export function clearFrameFilterCache(): void {
  while (lruEntries.length > 0) {
    const entry = lruEntries.pop();
    if (entry) {
      disposeCanvas(entry.canvas);
    }
  }
}

/** Test-only inspection helper */
export function getFrameFilterCacheSize(): number {
  return lruEntries.length;
}
