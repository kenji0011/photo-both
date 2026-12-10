import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ALL_STUDIO_HINT_IDS,
  STUDIO_HINTS,
  countRemainingHints,
  createEmptyHintState,
  loadHintState,
  resolveActiveHint,
  saveHintState,
  type StudioHintDefinition,
  type StudioHintId,
  type StudioHintPersistedState,
  type StudioHintStage,
} from '../lib/hints';

export interface StudioHintsController {
  isTouchDevice: boolean;
  allDismissed: boolean;
  hasSeenAny: boolean;
  remainingCount: number;
  /** Returns the single highest-priority visible hint for the current context, or null */
  getActiveHint: (
    stage: StudioHintStage,
    candidates: readonly StudioHintId[],
  ) => StudioHintDefinition | null;
  /** Silently completes a hint when the user discovers/uses that feature naturally */
  markSeen: (id: StudioHintId) => void;
  /** Explicitly dismisses the current hint and keeps that stage quiet until the next contextual change */
  dismiss: (id: StudioHintId) => void;
  /** Permanently silences all remaining first-timer hints (can be replayed anytime) */
  dismissAll: () => void;
  /** Clears all seen/dismissed flags so every first-timer hint can replay from scratch */
  resetAll: () => void;
  /** Wakes up a resting stage when the user switches views or unlocks a new contextual state */
  clearStageRest: (stage: StudioHintStage) => void;
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    window.matchMedia('(pointer: coarse)').matches &&
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

/**
 * Manages KOMA Booth's contextual first-timer whisper hints with localStorage persistence,
 * calm post-dismiss resting per stage, and behavior-driven auto-completion.
 */
export function useStudioHints(activeStage?: StudioHintStage): StudioHintsController {
  const [state, setState] = useState<StudioHintPersistedState>(() => loadHintState());
  const [restingStages, setRestingStages] = useState<
    Partial<Record<StudioHintStage, true>>
  >({});
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() =>
    detectTouchDevice(),
  );

  // Wake stage rest whenever the user transitions into a different studio stage
  useEffect(() => {
    if (!activeStage) return;
    setRestingStages((prev) => {
      if (!prev[activeStage]) return prev;
      const next = { ...prev };
      delete next[activeStage];
      return next;
    });
  }, [activeStage]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const onChange = () => setIsTouchDevice(detectTouchDevice());
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const updatePersisted = useCallback(
    (updater: (prev: StudioHintPersistedState) => StudioHintPersistedState) => {
      setState((prev) => {
        const next = updater(prev);
        if (next !== prev) {
          saveHintState(next);
        }
        return next;
      });
    },
    [],
  );

  const markSeen = useCallback(
    (id: StudioHintId) => {
      updatePersisted((prev) => {
        if (prev.seen[id]) return prev;
        return {
          ...prev,
          seen: { ...prev.seen, [id]: true },
        };
      });
    },
    [updatePersisted],
  );

  const dismiss = useCallback(
    (id: StudioHintId) => {
      const stage = STUDIO_HINTS[id].stage;
      setRestingStages((prev) => (prev[stage] ? prev : { ...prev, [stage]: true }));
      updatePersisted((prev) => {
        if (prev.seen[id]) return prev;
        return {
          ...prev,
          seen: { ...prev.seen, [id]: true },
        };
      });
    },
    [updatePersisted],
  );

  const dismissAll = useCallback(() => {
    setRestingStages({});
    updatePersisted((prev) =>
      prev.allDismissed ? prev : { ...prev, allDismissed: true },
    );
  }, [updatePersisted]);

  const resetAll = useCallback(() => {
    setRestingStages({});
    updatePersisted(() => createEmptyHintState());
  }, [updatePersisted]);

  const clearStageRest = useCallback((stage: StudioHintStage) => {
    setRestingStages((prev) => {
      if (!prev[stage]) return prev;
      const next = { ...prev };
      delete next[stage];
      return next;
    });
  }, []);

  const getActiveHint = useCallback(
    (
      stage: StudioHintStage,
      candidates: readonly StudioHintId[],
    ): StudioHintDefinition | null => {
      return resolveActiveHint(candidates, state, Boolean(restingStages[stage]));
    },
    [state, restingStages],
  );

  const hasSeenAny = useMemo(
    () => ALL_STUDIO_HINT_IDS.some((id) => Boolean(state.seen[id])),
    [state.seen],
  );

  const remainingCount = useMemo(() => countRemainingHints(state), [state]);

  return useMemo(
    () => ({
      isTouchDevice,
      allDismissed: state.allDismissed,
      hasSeenAny,
      remainingCount,
      getActiveHint,
      markSeen,
      dismiss,
      dismissAll,
      resetAll,
      clearStageRest,
    }),
    [
      isTouchDevice,
      state.allDismissed,
      hasSeenAny,
      remainingCount,
      getActiveHint,
      markSeen,
      dismiss,
      dismissAll,
      resetAll,
      clearStageRest,
    ],
  );
}
