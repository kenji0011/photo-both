export type StudioHintStage = 'select-card' | 'capture' | 'dispenser';

export type StudioHintId =
  | 'card-select'
  | 'card-cam-preview'
  | 'shoot-film-live'
  | 'shoot-tools'
  | 'shoot-retake-reorder'
  | 'print-stickers'
  | 'print-mixed-film'
  | 'print-export';

export interface StudioHintDefinition {
  id: StudioHintId;
  stage: StudioHintStage;
  title: string;
  body: string;
  /** Optional touch-screen phrasing tailored for mobile devices */
  touchBody?: string;
}

export interface StudioHintPersistedState {
  seen: Partial<Record<StudioHintId, true>>;
  allDismissed: boolean;
}

export const STUDIO_HINTS_STORAGE_KEY = 'koma-booth:hints:v1';

export const STUDIO_HINTS: Record<StudioHintId, StudioHintDefinition> = {
  'card-select': {
    id: 'card-select',
    stage: 'select-card',
    title: 'Pick your photocard',
    body: 'Browse Collector Themes, Studio Classics, and 5 layout cuts with live preview.',
  },
  'card-cam-preview': {
    id: 'card-cam-preview',
    stage: 'select-card',
    title: 'Live card preview',
    body: 'Use the corner buttons to mirror, flip, or pause your camera inside the frame.',
  },
  'shoot-film-live': {
    id: 'shoot-film-live',
    stage: 'capture',
    title: 'Per-shot film & Live',
    body: 'Each snap keeps its own film stock. Keep Live on for animated GIF & 9:16 Story exports.',
  },
  'shoot-tools': {
    id: 'shoot-tools',
    stage: 'capture',
    title: 'More ways to shoot',
    body: 'Try live Face Filters, Upload gallery photos, or click Duo to shoot live with a friend.',
    touchBody:
      'Try live Face Filters, Upload gallery photos, or tap Duo to shoot live with a friend.',
  },
  'shoot-retake-reorder': {
    id: 'shoot-retake-reorder',
    stage: 'capture',
    title: 'Retake or reorder',
    body: 'Hover any frame to Retake just that shot, or drag frames to swap their order.',
    touchBody:
      'Tap any captured frame to Retake just that shot, or tap Move to swap frame order.',
  },
  'print-stickers': {
    id: 'print-stickers',
    stage: 'dispenser',
    title: 'Stickers & stamps',
    body: 'Drag or click any sticker onto your strip, then drag corners to resize or rotate.',
    touchBody:
      'Hold & drag (or tap) any sticker onto your strip, then drag handles to resize or rotate.',
  },
  'print-mixed-film': {
    id: 'print-mixed-film',
    stage: 'dispenser',
    title: 'Per-shot film kept',
    body: 'Your strip kept each shot’s film stock. Pick a look to unify all frames, or keep As shot.',
  },
  'print-export': {
    id: 'print-export',
    stage: 'dispenser',
    title: 'Save, print & motion',
    body: 'Download crisp PNG, print directly, or save a looping Live GIF & 9:16 Story. Scroll strip to zoom.',
    touchBody:
      'Save crisp PNG, print directly, or export a looping Live GIF & 9:16 Story. Pinch strip to zoom.',
  },
};

export const ALL_STUDIO_HINT_IDS: StudioHintId[] = Object.keys(
  STUDIO_HINTS,
) as StudioHintId[];

export function createEmptyHintState(): StudioHintPersistedState {
  return { seen: {}, allDismissed: false };
}

export function loadHintState(
  storage?: Pick<Storage, 'getItem'> | null,
): StudioHintPersistedState {
  try {
    const store =
      storage ??
      (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return createEmptyHintState();

    const raw = store.getItem(STUDIO_HINTS_STORAGE_KEY);
    if (!raw) return createEmptyHintState();

    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyHintState();
    }

    const record = parsed as Record<string, unknown>;
    const seen: Partial<Record<StudioHintId, true>> = {};
    if (record.seen && typeof record.seen === 'object') {
      const seenObj = record.seen as Record<string, unknown>;
      for (const id of ALL_STUDIO_HINT_IDS) {
        if (seenObj[id] === true) {
          seen[id] = true;
        }
      }
    }

    return {
      seen,
      allDismissed: record.allDismissed === true,
    };
  } catch {
    return createEmptyHintState();
  }
}

export function saveHintState(
  state: StudioHintPersistedState,
  storage?: Pick<Storage, 'setItem'> | null,
): void {
  try {
    const store =
      storage ??
      (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return;
    store.setItem(STUDIO_HINTS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode security errors
  }
}

/**
 * Pure priority resolver: returns the first eligible unseen hint from `candidates`,
 * or `null` if hints are globally silenced or this stage is currently resting after a manual dismiss.
 */
export function resolveActiveHint(
  candidates: readonly StudioHintId[],
  state: StudioHintPersistedState,
  isStageResting = false,
): StudioHintDefinition | null {
  if (state.allDismissed || isStageResting) return null;
  for (const id of candidates) {
    if (!state.seen[id]) {
      return STUDIO_HINTS[id];
    }
  }
  return null;
}

export function countRemainingHints(state: StudioHintPersistedState): number {
  if (state.allDismissed) return 0;
  let remaining = 0;
  for (const id of ALL_STUDIO_HINT_IDS) {
    if (!state.seen[id]) remaining++;
  }
  return remaining;
}
