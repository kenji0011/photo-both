import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KioskEntrance, type BoothLaunchPreset } from './components/KioskEntrance';
import { NewYearIntroOverlay } from './components/NewYearIntroOverlay';
import { StartupPrinterLoader } from './components/StartupPrinterLoader';
import { StudioHeader } from './components/StudioHeader';

const BoothModeModal = lazy(() =>
  import('./components/BoothModeModal').then((m) => ({ default: m.BoothModeModal })),
);
const CardStudio = lazy(() =>
  import('./components/CardStudio').then((m) => ({ default: m.CardStudio })),
);
const CaptureBooth = lazy(() =>
  import('./components/CaptureBooth').then((m) => ({ default: m.CaptureBooth })),
);
const DuoBoothModal = lazy(() =>
  import('./components/DuoBoothModal').then((m) => ({ default: m.DuoBoothModal })),
);
const InfoPageView = lazy(() =>
  import('./components/InfoPageView').then((m) => ({ default: m.InfoPageView })),
);
const PrintDispenser = lazy(() =>
  import('./components/PrintDispenser').then((m) => ({ default: m.PrintDispenser })),
);
import { useDuoSession } from './hooks/useDuoSession';
import { useStudioHints } from './hooks/useStudioHints';
import { parseRoomCodeFromUrl } from './lib/duoProtocol';
import { normalizeDuoPlacement } from './lib/duoPlacement';
import { getInfoPageHash, parseInfoPageHash } from './lib/infoPageRoutes';
import { LAYOUTS } from './lib/layouts';
import { STUDIO_LIGHT_MODES, type StudioLightMode } from './lib/studioLight';
import type {
  AppState,
  CapturedShot,
  CustomizationOptions,
  DuoPlacementId,
  DuoSyncConfig,
  FilterId,
  InfoPageId,
  LayoutId,
  PaperFinishId,
  TimerMode,
} from './types/booth';

const DEFAULT_CUSTOMIZATION: CustomizationOptions = {
  finish: 'seoul-white',
  filter: 'raw',
  applyFilterToAll: false,
  caption: '',
  showDateStamp: true,
  dateStyle: 'quartz',
  showFrameNumbers: true,
  filmGrain: false,
  lightDust: false,
  stamps: [],
  stickers: [],
};

function revokeShotsDeferred(shots: (CapturedShot | null)[]): void {
  const urls = shots
    .map((shot) => shot?.stillUrl)
    .filter((url): url is string => Boolean(url));
  if (urls.length === 0) return;
  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    }, 0);
  } else {
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}

export function App() {
  const [initialInviteCode] = useState<string | null>(() =>
    typeof window !== 'undefined'
      ? parseRoomCodeFromUrl(window.location.search)
      : null,
  );
  // Play the startup photocard printer once per session on fresh loads, skipping direct Duo invite links
  const [showStartupLoader, setShowStartupLoader] = useState<boolean>(() => {
    if (initialInviteCode) return false;
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem('koma-booth-booted') !== '1';
    } catch {
      return true;
    }
  });
  // Play the New Year 2027 new-cards showcase once ever per browser on the landing page
  const [showNewYearIntro, setShowNewYearIntro] = useState<boolean>(() => {
    if (initialInviteCode) return false;
    if (typeof window === 'undefined') return false;
    if (parseInfoPageHash(window.location.hash)) return false;
    try {
      return window.localStorage.getItem('koma-booth-ny2027-seen') !== '1';
    } catch {
      return false;
    }
  });
  const handleDismissNewYearIntro = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('koma-booth-ny2027-seen', '1');
      } catch {
        // Ignore storage restrictions
      }
    }
    setShowNewYearIntro(false);
  }, []);

  const handleStartupComplete = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem('koma-booth-booted', '1');
      } catch {
        // Ignore storage restrictions
      }
    }
    setShowStartupLoader(false);
  }, []);
  const [appState, setAppState] = useState<AppState>('entrance');
  const [duoModalOpen, setDuoModalOpen] = useState<boolean>(() =>
    Boolean(initialInviteCode),
  );
  // Solo / Duo chooser shown when entering the booth, and the required Duo pairing gate
  const [modeChooserOpen, setModeChooserOpen] = useState(false);
  const [duoGateActive, setDuoGateActive] = useState<boolean>(() =>
    Boolean(initialInviteCode),
  );
  const [duoPlacementRaw, setDuoPlacementRaw] =
    useState<DuoPlacementId>('alternate');
  const [activeInfoPage, setActiveInfoPage] = useState<InfoPageId | null>(() =>
    typeof window !== 'undefined' && !initialInviteCode
      ? parseInfoPageHash(window.location.hash)
      : null,
  );
  const [layoutId, setLayoutId] = useState<LayoutId>('strip-4');
  const [shots, setShots] = useState<(CapturedShot | null)[]>(() =>
    Array.from({ length: LAYOUTS['strip-4'].slotCount }, () => null),
  );
  const [options, setOptions] = useState<CustomizationOptions>(
    DEFAULT_CUSTOMIZATION,
  );
  const [muted, setMuted] = useState(false);
  const [studioLightMode, setStudioLightMode] =
    useState<StudioLightMode>('studio');
  const [studioBusy, setStudioBusy] = useState(false);
  const [duoTimerMode, setDuoTimerMode] = useState<TimerMode>(3);
  const [duoLiveBurst, setDuoLiveBurst] = useState(true);
  const [remoteCountdown, setRemoteCountdown] = useState<{
    slotIndex: number;
    secondsLeft: number | null;
    totalSlots: number;
  } | null>(null);
  const [remoteFlashTick, setRemoteFlashTick] = useState(0);
  const activeHintStage =
    appState === 'entrance' ? undefined : appState;
  const studioHints = useStudioHints(activeHintStage);

  const shotsRef = useRef(shots);
  shotsRef.current = shots;
  const layoutIdRef = useRef(layoutId);
  layoutIdRef.current = layoutId;
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const appStateRef = useRef(appState);
  appStateRef.current = appState;
  const duoTimerRef = useRef(duoTimerMode);
  duoTimerRef.current = duoTimerMode;
  const duoLiveRef = useRef(duoLiveBurst);
  duoLiveRef.current = duoLiveBurst;
  const duoPlacement = normalizeDuoPlacement(layoutId, duoPlacementRaw);
  const duoPlacementRef = useRef(duoPlacement);
  duoPlacementRef.current = duoPlacement;

  useEffect(() => {
    setStudioBusy(false);
  }, [appState]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseInfoPageHash(window.location.hash);
      setActiveInfoPage(parsed);
      if (parsed) {
        setAppState('entrance');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const clearInfoHashIfPresent = useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      parseInfoPageHash(window.location.hash)
    ) {
      window.history.pushState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
    }
  }, []);

  const handleOpenInfoPage = useCallback((page: InfoPageId) => {
    setAppState('entrance');
    setActiveInfoPage(page);
    if (typeof window !== 'undefined') {
      const targetHash = getInfoPageHash(page);
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  }, []);

  const handleCloseInfoPage = useCallback(() => {
    setActiveInfoPage(null);
    clearInfoHashIfPresent();
    setAppState('entrance');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [clearInfoHashIfPresent]);

  useEffect(() => {
    return () => {
      revokeShotsDeferred(shotsRef.current);
    };
  }, []);

  const canAccessPrint = useMemo(() => {
    const needed = LAYOUTS[layoutId].slotCount;
    return shots.slice(0, needed).filter(Boolean).length >= needed;
  }, [layoutId, shots]);

  const handleLayoutChange = useCallback((nextLayoutId: LayoutId) => {
    const nextSlotCount = LAYOUTS[nextLayoutId].slotCount;
    const overflow = shotsRef.current.slice(nextSlotCount);
    setLayoutId(nextLayoutId);
    setShots((prev) =>
      Array.from({ length: nextSlotCount }, (_, i) => prev[i] ?? null),
    );
    revokeShotsDeferred(overflow);
  }, []);

  const handleFinishChange = useCallback((finish: PaperFinishId) => {
    setOptions((prev) => ({ ...prev, finish }));
  }, []);

  const handleFilterChange = useCallback((filter: FilterId) => {
    // Switching film during Shoot applies to upcoming captures while keeping already-taken shots intact
    setOptions((prev) => ({ ...prev, filter, applyFilterToAll: false }));
  }, []);

  const handleSetSlotShot = useCallback(
    (index: number, shot: CapturedShot | null) => {
      const existing = shotsRef.current[index] ?? null;
      setShots((prev) => {
        const next = [...prev];
        next[index] = shot;
        return next;
      });
      if (existing?.stillUrl && existing.stillUrl !== shot?.stillUrl) {
        revokeShotsDeferred([existing]);
      }
    },
    [],
  );

  const handleSwapSlots = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setShots((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length
      ) {
        return prev;
      }
      const next = [...prev];
      const temp = next[fromIndex];
      next[fromIndex] = next[toIndex];
      next[toIndex] = temp;
      return next;
    });
  }, []);

  const handleClearAllShots = useCallback(() => {
    const previous = shotsRef.current;
    setShots(Array.from({ length: LAYOUTS[layoutId].slotCount }, () => null));
    revokeShotsDeferred(previous);
  }, [layoutId]);

  const handleApplyRemoteConfig = useCallback((config: DuoSyncConfig) => {
    if (config.layoutId !== layoutIdRef.current) {
      const nextSlotCount = LAYOUTS[config.layoutId].slotCount;
      const overflow = shotsRef.current.slice(nextSlotCount);
      setLayoutId(config.layoutId);
      setShots((prev) =>
        Array.from({ length: nextSlotCount }, (_, i) => prev[i] ?? null),
      );
      revokeShotsDeferred(overflow);
    }
    setOptions((prev) => ({
      ...prev,
      finish: config.finishId,
      filter: config.filterId,
    }));
    setDuoTimerMode(config.timerMode);
    setDuoLiveBurst(config.liveBurstEnabled);
    if (config.placement) {
      setDuoPlacementRaw(config.placement);
    }
    if (config.step === 'capture' && appStateRef.current === 'select-card') {
      setAppState('capture');
    }
  }, []);

  const duo = useDuoSession({
    getHostSyncConfig: () => ({
      layoutId: layoutIdRef.current,
      finishId: optionsRef.current.finish,
      filterId: optionsRef.current.filter,
      timerMode: duoTimerRef.current,
      liveBurstEnabled: duoLiveRef.current,
      splitMode: 'side-by-side',
      swapSides: false,
      placement: duoPlacementRef.current,
      step: appStateRef.current,
    }),
    onRemoteConfig: handleApplyRemoteConfig,
    onRemoteCountdown: (slotIndex, secondsLeft, totalSlots) => {
      if (secondsLeft === null) {
        setRemoteCountdown(null);
      } else {
        setRemoteCountdown({ slotIndex, secondsLeft, totalSlots });
      }
    },
    onRemoteFlash: () => {
      setRemoteCountdown(null);
      setRemoteFlashTick((n) => n + 1);
    },
    onRemoteShot: ({ slotIndex, shot }) => {
      handleSetSlotShot(slotIndex, shot);
    },
    onRemoteSwapSlots: (fromIndex, toIndex) => {
      handleSwapSlots(fromIndex, toIndex);
    },
    onRemoteClearShots: () => {
      setRemoteCountdown(null);
      const previous = shotsRef.current;
      setShots(
        Array.from({ length: LAYOUTS[layoutIdRef.current].slotCount }, () => null),
      );
      revokeShotsDeferred(previous);
    },
    onRemoteEnterPrint: () => {
      setRemoteCountdown(null);
      setAppState('dispenser');
    },
  });

  // Clean ?room= param from the address bar once handled so refreshing doesn't re-open stale invites
  useEffect(() => {
    if (!initialInviteCode || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }, [initialInviteCode]);

  // Whenever Host updates Card/Layout/Filter/Step while connected, sync to Guest
  const {
    role: duoRole,
    isConnected: duoIsConnected,
    sendConfig: duoSendConfig,
    splitMode: duoSplitMode,
    swapSides: duoSwapSides,
  } = duo;

  useEffect(() => {
    if (duoRole !== 'host' || !duoIsConnected) return;
    duoSendConfig({
      layoutId,
      finishId: options.finish,
      filterId: options.filter,
      timerMode: duoTimerMode,
      liveBurstEnabled: duoLiveBurst,
      splitMode: duoSplitMode,
      swapSides: duoSwapSides,
      placement: duoPlacement,
      step: appState,
    });
  }, [
    appState,
    duoIsConnected,
    duoLiveBurst,
    duoPlacement,
    duoRole,
    duoSendConfig,
    duoSplitMode,
    duoSwapSides,
    duoTimerMode,
    layoutId,
    options.filter,
    options.finish,
  ]);

  // Once connected: close pairing sheet and, if this was the entry gate, step into the booth
  useEffect(() => {
    if (!duoIsConnected) return;
    setDuoModalOpen(false);
    if (duoGateActive) {
      setDuoGateActive(false);
      setActiveInfoPage(null);
      setAppState(duoRole === 'guest' ? 'capture' : 'select-card');
    }
  }, [duoGateActive, duoIsConnected, duoRole]);

  const handleEnterBooth = useCallback(
    (preset?: BoothLaunchPreset) => {
      if (preset && (preset.finish || preset.filter)) {
        setOptions((prev) => ({
          ...prev,
          ...(preset.finish ? { finish: preset.finish } : {}),
          ...(preset.filter
            ? { filter: preset.filter, applyFilterToAll: false }
            : {}),
        }));
      }
      setActiveInfoPage(null);
      clearInfoHashIfPresent();
      if (duoIsConnected) {
        setAppState(duoRole === 'guest' ? 'capture' : 'select-card');
        return;
      }
      setModeChooserOpen(true);
    },
    [clearInfoHashIfPresent, duoIsConnected, duoRole],
  );

  const handleChooseSolo = useCallback(() => {
    setModeChooserOpen(false);
    setDuoGateActive(false);
    if (duo.role !== 'solo') {
      duo.leaveRoom();
    }
    setAppState('select-card');
  }, [duo]);

  const handleChooseDuo = useCallback(() => {
    setModeChooserOpen(false);
    setDuoGateActive(true);
    setDuoModalOpen(true);
  }, []);

  const handleDuoGateBack = useCallback(() => {
    if (!duo.isConnected && duo.role !== 'solo') {
      duo.leaveRoom();
    }
    setDuoModalOpen(false);
    setDuoGateActive(false);
    setModeChooserOpen(true);
  }, [duo]);

  const handleChangeOptions = useCallback(
    (patch: Partial<CustomizationOptions>) => {
      setOptions((prev) => ({ ...prev, ...patch }));
    },
    [],
  );

  const resetSessionState = useCallback(() => {
    const previous = shotsRef.current;
    setShots(Array.from({ length: LAYOUTS['strip-4'].slotCount }, () => null));
    revokeShotsDeferred(previous);
    setLayoutId('strip-4');
    setOptions(DEFAULT_CUSTOMIZATION);
  }, []);

  const handleStartNewSession = useCallback(() => {
    resetSessionState();
    if (duo.role === 'host' && duo.isConnected) {
      duo.sendClearShots();
    }
    setAppState(duo.role === 'guest' && duo.isConnected ? 'capture' : 'select-card');
  }, [duo, resetSessionState]);

  const handleGoHomeFromDispenser = useCallback(() => {
    if (duo.role !== 'solo') {
      duo.leaveRoom();
    }
    resetSessionState();
    setAppState('entrance');
  }, [duo, resetSessionState]);

  const handleToggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  const handleOpenDuoFromStudio = useCallback(() => {
    studioHints.markSeen('shoot-tools');
    setDuoModalOpen(true);
  }, [studioHints]);

  const handleSelectStudioStep = useCallback(
    (step: 'select-card' | 'capture' | 'dispenser') => {
      if (step === 'dispenser' && !canAccessPrint) return;
      if (step === 'select-card' && duo.role === 'guest' && duo.isConnected) {
        return;
      }
      setAppState(step);
    },
    [canAccessPrint, duo.isConnected, duo.role],
  );

  const handleHeaderGoHome = useCallback(() => {
    if (appState === 'dispenser') {
      handleGoHomeFromDispenser();
    } else {
      setAppState('entrance');
    }
  }, [appState, handleGoHomeFromDispenser]);

  const handleStartShooting = useCallback(() => {
    setAppState('capture');
  }, []);

  const handleSwapSlotsWithSync = useCallback(
    (fromIndex: number, toIndex: number) => {
      handleSwapSlots(fromIndex, toIndex);
      if (duo.isConnected) {
        duo.sendSwapSlots(fromIndex, toIndex);
      }
    },
    [duo, handleSwapSlots],
  );

  const handleClearAllWithSync = useCallback(() => {
    handleClearAllShots();
    if (duo.role === 'host' && duo.isConnected) {
      duo.sendClearShots();
    }
  }, [duo, handleClearAllShots]);

  const handleProceedToDispenser = useCallback(() => {
    if (duo.role === 'host' && duo.isConnected) {
      duo.sendEnterPrint();
    }
    setAppState('dispenser');
  }, [duo]);

  const handleCloseModeChooser = useCallback(() => {
    setModeChooserOpen(false);
  }, []);

  const handleEnterBoothWhileWaiting = useCallback(() => {
    setDuoGateActive(false);
    setDuoModalOpen(false);
    setActiveInfoPage(null);
    setAppState('select-card');
  }, []);

  const handleCloseDuoModal = useCallback(() => {
    if (duoGateActive) {
      handleDuoGateBack();
      return;
    }
    setDuoModalOpen(false);
  }, [duoGateActive, handleDuoGateBack]);

  return (
    <>
      <div aria-hidden="true" className="paper-grain-overlay" />

      {showStartupLoader && (
        <StartupPrinterLoader onComplete={handleStartupComplete} />
      )}

      {!showStartupLoader &&
        showNewYearIntro &&
        appState === 'entrance' &&
        !activeInfoPage && (
          <NewYearIntroOverlay
            onDismiss={handleDismissNewYearIntro}
            onTryNewYear={handleEnterBooth}
          />
        )}

      {appState === 'entrance' ? (
        activeInfoPage ? (
          <div key="info-reader" className="animate-page-fade">
            <Suspense
              fallback={
                <div className="flex min-h-[100svh] items-center justify-center bg-[#F4F1EA] font-mono text-xs uppercase tracking-[0.16em] text-[#57534C]">
                  Loading…
                </div>
              }
            >
              <InfoPageView
                pageId={activeInfoPage}
                onSelectPage={handleOpenInfoPage}
                onGoHome={handleCloseInfoPage}
                onEnterBooth={handleEnterBooth}
                onReplayHints={studioHints.resetAll}
              />
            </Suspense>
          </div>
        ) : (
          <div key="entrance" className="animate-page-fade">
            <KioskEntrance
              onEnter={handleEnterBooth}
              onEnterDuo={handleChooseDuo}
              onOpenInfoPage={handleOpenInfoPage}
            />
          </div>
        )
      ) : (
        (() => {
          const activeHeaderLightMode: StudioLightMode =
            appState === 'capture' ? studioLightMode : 'studio';
          const activeLightTokens = STUDIO_LIGHT_MODES[activeHeaderLightMode];
          return (
            <div
              className={`relative flex h-[100dvh] w-full flex-col overflow-hidden transition-[background-color,color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                activeLightTokens.isDark ? 'text-[#F4F1EA]' : 'text-[#181715]'
              }`}
              style={{ backgroundColor: activeLightTokens.stageBg }}
            >
              <StudioHeader
                activeStep={appState}
                lightMode={activeHeaderLightMode}
                canAccessPrint={canAccessPrint && !studioBusy}
                disabled={studioBusy}
                muted={muted}
                duoStatus={duo.status}
                onOpenDuo={handleOpenDuoFromStudio}
                onReplayHints={studioHints.resetAll}
                onToggleMute={handleToggleMute}
                onGoHome={handleHeaderGoHome}
                onSelectStep={handleSelectStudioStep}
              />

              <div
                key={appState}
                className="animate-studio-stage flex min-h-0 flex-1 flex-col"
              >
                <Suspense
                  fallback={
                    <div className="flex flex-1 items-center justify-center bg-[#EAE5DA]/60 font-mono text-xs uppercase tracking-[0.16em] text-[#57534C]">
                      Opening studio…
                    </div>
                  }
                >
                  {appState === 'select-card' && (
                    <CardStudio
                      layoutId={layoutId}
                      onLayoutChange={handleLayoutChange}
                      finishId={options.finish}
                      onFinishChange={handleFinishChange}
                      filterId={options.filter}
                      muted={muted}
                      hints={studioHints}
                      onStartShooting={handleStartShooting}
                    />
                  )}

                  {appState === 'capture' && (
                    <CaptureBooth
                      layoutId={layoutId}
                      finishId={options.finish}
                      filterId={options.filter}
                      onFilterChange={handleFilterChange}
                      lightMode={studioLightMode}
                      onLightModeChange={setStudioLightMode}
                      shots={shots}
                      onSetSlotShot={handleSetSlotShot}
                      onSwapSlots={handleSwapSlotsWithSync}
                      onClearAllShots={handleClearAllWithSync}
                      muted={muted}
                      onBusyChange={setStudioBusy}
                      onProceedToDispenser={handleProceedToDispenser}
                      duo={duo}
                      remoteCountdown={remoteCountdown}
                      remoteFlashTick={remoteFlashTick}
                      onOpenDuoModal={handleOpenDuoFromStudio}
                      onTimerModeSync={setDuoTimerMode}
                      onLiveBurstSync={setDuoLiveBurst}
                      duoPlacement={duoPlacement}
                      onDuoPlacementChange={setDuoPlacementRaw}
                      hints={studioHints}
                    />
                  )}

                  {appState === 'dispenser' && (
                    <PrintDispenser
                      layoutId={layoutId}
                      shots={shots}
                      options={options}
                      onChangeOptions={handleChangeOptions}
                      onSwapSlots={handleSwapSlotsWithSync}
                      muted={muted}
                      onBusyChange={setStudioBusy}
                      onStartNewSession={handleStartNewSession}
                      hints={studioHints}
                    />
                  )}
                </Suspense>
              </div>
            </div>
          );
        })()
      )}

      {modeChooserOpen && (
        <Suspense fallback={null}>
          <BoothModeModal
            open={modeChooserOpen}
            muted={muted}
            onClose={handleCloseModeChooser}
            onChooseSolo={handleChooseSolo}
            onChooseDuo={handleChooseDuo}
          />
        </Suspense>
      )}

      {duoModalOpen && (
        <Suspense fallback={null}>
          <DuoBoothModal
            open={duoModalOpen}
            initialJoinCode={initialInviteCode}
            duo={duo}
            appState={appState}
            muted={muted}
            gateMode={duoGateActive}
            onGateBack={handleDuoGateBack}
            onEnterBoothWhileWaiting={handleEnterBoothWhileWaiting}
            onClose={handleCloseDuoModal}
            onEnterCapture={handleStartShooting}
          />
        </Suspense>
      )}
    </>
  );
}

export default App;
