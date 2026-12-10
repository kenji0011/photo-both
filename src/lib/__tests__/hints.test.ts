import { describe, expect, it } from 'vitest';
import {
  ALL_STUDIO_HINT_IDS,
  STUDIO_HINTS,
  STUDIO_HINTS_STORAGE_KEY,
  countRemainingHints,
  createEmptyHintState,
  loadHintState,
  resolveActiveHint,
  saveHintState,
  type StudioHintPersistedState,
} from '../hints';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

describe('studio first-timer hints registry & state', () => {
  it('defines concise, non-empty copy across all three studio stages', () => {
    expect(ALL_STUDIO_HINT_IDS.length).toBe(8);
    const stages = new Set<string>();

    for (const id of ALL_STUDIO_HINT_IDS) {
      const def = STUDIO_HINTS[id];
      expect(def.id).toBe(id);
      expect(def.title.trim().length).toBeGreaterThan(2);
      expect(def.body.trim().length).toBeGreaterThan(10);
      if (def.touchBody !== undefined) {
        expect(def.touchBody.trim().length).toBeGreaterThan(10);
      }
      stages.add(def.stage);
    }

    expect(stages).toEqual(new Set(['select-card', 'capture', 'dispenser']));
  });

  it('resolves at most one highest-priority unseen hint and honors resting/silenced states', () => {
    const fresh = createEmptyHintState();

    expect(
      resolveActiveHint(['shoot-film-live', 'shoot-tools'], fresh)?.id,
    ).toBe('shoot-film-live');

    // Once first candidate is seen, falls through cleanly to next candidate
    const afterFilm: StudioHintPersistedState = {
      seen: { 'shoot-film-live': true },
      allDismissed: false,
    };
    expect(
      resolveActiveHint(['shoot-film-live', 'shoot-tools'], afterFilm)?.id,
    ).toBe('shoot-tools');

    // Resting stage suppresses the next hint until next contextual trigger
    expect(
      resolveActiveHint(['shoot-film-live', 'shoot-tools'], afterFilm, true),
    ).toBeNull();

    // Global dismissal silences every candidate
    const silenced: StudioHintPersistedState = {
      seen: {},
      allDismissed: true,
    };
    expect(
      resolveActiveHint(['card-select', 'shoot-film-live'], silenced),
    ).toBeNull();
    expect(countRemainingHints(silenced)).toBe(0);
  });

  it('persists and reloads valid hint state while filtering unknown keys', () => {
    const store = createMemoryStorage();
    const state: StudioHintPersistedState = {
      seen: { 'card-select': true, 'print-stickers': true },
      allDismissed: false,
    };

    saveHintState(state, store);
    const loaded = loadHintState(store);
    expect(loaded).toEqual(state);
    expect(countRemainingHints(loaded)).toBe(ALL_STUDIO_HINT_IDS.length - 2);

    // Unknown/legacy keys are ignored cleanly
    const messyStore = createMemoryStorage({
      [STUDIO_HINTS_STORAGE_KEY]: JSON.stringify({
        seen: { 'card-select': true, 'non-existent-hint': true },
        allDismissed: false,
      }),
    });
    expect(loadHintState(messyStore)).toEqual({
      seen: { 'card-select': true },
      allDismissed: false,
    });
  });

  it('falls back safely when storage contains corrupt JSON or throws', () => {
    const corrupt = createMemoryStorage({
      [STUDIO_HINTS_STORAGE_KEY]: '{not-valid-json',
    });
    expect(loadHintState(corrupt)).toEqual(createEmptyHintState());

    const throwingStore = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(loadHintState(throwingStore)).toEqual(createEmptyHintState());
    expect(() =>
      saveHintState(createEmptyHintState(), throwingStore),
    ).not.toThrow();
  });
});
