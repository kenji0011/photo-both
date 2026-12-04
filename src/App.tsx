import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaptureBooth } from './components/CaptureBooth';
import { CardStudio } from './components/CardStudio';
import { InfoPageView } from './components/InfoPageView';
import { KioskEntrance } from './components/KioskEntrance';
import { PrintDispenser } from './components/PrintDispenser';
import { StudioHeader } from './components/StudioHeader';
import { getInfoPageHash, parseInfoPageHash } from './lib/infoPages';
import { LAYOUTS } from './lib/layouts';
import type {
  AppState,
  CapturedShot,
  CustomizationOptions,
  FilterId,
  InfoPageId,
  LayoutId,
  PaperFinishId,
} from './types/booth';

const DEFAULT_CUSTOMIZATION: CustomizationOptions = {
  finish: 'seoul-white',
  filter: 'raw',
  caption: '',
  showDateStamp: true,
  dateStyle: 'quartz',
  showFrameNumbers: true,
  filmGrain: false,
  lightDust: false,
  stamps: [],
  stickers: [],
};

function revokeShots(shots: (CapturedShot | null)[]): void {
  shots.forEach((shot) => {
    if (shot?.stillUrl) {
      URL.revokeObjectURL(shot.stillUrl);
    }
  });
}

export function App() {
  const [appState, setAppState] = useState<AppState>('entrance');
  const [activeInfoPage, setActiveInfoPage] = useState<InfoPageId | null>(() =>
    typeof window !== 'undefined'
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
  const [studioBusy, setStudioBusy] = useState(false);

  const shotsRef = useRef(shots);
  shotsRef.current = shots;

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

  const handleEnterBooth = useCallback(() => {
    setActiveInfoPage(null);
    clearInfoHashIfPresent();
    setAppState('select-card');
  }, [clearInfoHashIfPresent]);

  useEffect(() => {
    return () => {
      revokeShots(shotsRef.current);
    };
  }, []);

  const canAccessPrint = useMemo(() => {
    const needed = LAYOUTS[layoutId].slotCount;
    return shots.slice(0, needed).filter(Boolean).length >= needed;
  }, [layoutId, shots]);

  const handleLayoutChange = useCallback((nextLayoutId: LayoutId) => {
    const nextSlotCount = LAYOUTS[nextLayoutId].slotCount;
    setLayoutId(nextLayoutId);
    setShots((prev) => {
      const overflow = prev.slice(nextSlotCount);
      revokeShots(overflow);
      return Array.from({ length: nextSlotCount }, (_, i) => prev[i] ?? null);
    });
  }, []);

  const handleFinishChange = useCallback((finish: PaperFinishId) => {
    setOptions((prev) => ({ ...prev, finish }));
  }, []);

  const handleFilterChange = useCallback((filter: FilterId) => {
    setOptions((prev) => ({ ...prev, filter }));
  }, []);

  const handleSetSlotShot = useCallback(
    (index: number, shot: CapturedShot | null) => {
      setShots((prev) => {
        const next = [...prev];
        const existing = next[index];
        if (existing?.stillUrl) {
          URL.revokeObjectURL(existing.stillUrl);
        }
        next[index] = shot;
        return next;
      });
    },
    [],
  );

  const handleClearAllShots = useCallback(() => {
    setShots((prev) => {
      revokeShots(prev);
      return Array.from({ length: LAYOUTS[layoutId].slotCount }, () => null);
    });
  }, [layoutId]);

  const handleChangeOptions = useCallback(
    (patch: Partial<CustomizationOptions>) => {
      setOptions((prev) => ({ ...prev, ...patch }));
    },
    [],
  );

  const resetSessionState = useCallback(() => {
    setShots((prev) => {
      revokeShots(prev);
      return Array.from({ length: LAYOUTS['strip-4'].slotCount }, () => null);
    });
    setLayoutId('strip-4');
    setOptions(DEFAULT_CUSTOMIZATION);
  }, []);

  const handleStartNewSession = useCallback(() => {
    resetSessionState();
    setAppState('select-card');
  }, [resetSessionState]);

  const handleGoHomeFromDispenser = useCallback(() => {
    resetSessionState();
    setAppState('entrance');
  }, [resetSessionState]);

  return (
    <>
      <div aria-hidden="true" className="paper-grain-overlay" />

      {appState === 'entrance' ? (
        activeInfoPage ? (
          <div key="info-reader" className="animate-view-enter">
            <InfoPageView
              pageId={activeInfoPage}
              onSelectPage={handleOpenInfoPage}
              onGoHome={handleCloseInfoPage}
              onEnterBooth={handleEnterBooth}
            />
          </div>
        ) : (
          <div key="entrance" className="animate-view-enter">
            <KioskEntrance
              onEnter={handleEnterBooth}
              onOpenInfoPage={handleOpenInfoPage}
            />
          </div>
        )
      ) : (
        <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F4F1EA] text-[#181715]">
          <StudioHeader
            activeStep={appState}
            canAccessPrint={canAccessPrint && !studioBusy}
            disabled={studioBusy}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onGoHome={
              appState === 'dispenser'
                ? handleGoHomeFromDispenser
                : () => setAppState('entrance')
            }
            onSelectStep={(step) => {
              if (step === 'dispenser' && !canAccessPrint) return;
              setAppState(step);
            }}
          />

          <div
            key={appState}
            className="animate-view-enter flex min-h-0 flex-1 flex-col"
          >
            {appState === 'select-card' && (
              <CardStudio
                layoutId={layoutId}
                onLayoutChange={handleLayoutChange}
                finishId={options.finish}
                onFinishChange={handleFinishChange}
                filterId={options.filter}
                muted={muted}
                onStartShooting={() => setAppState('capture')}
              />
            )}

            {appState === 'capture' && (
              <CaptureBooth
                layoutId={layoutId}
                finishId={options.finish}
                filterId={options.filter}
                onFilterChange={handleFilterChange}
                shots={shots}
                onSetSlotShot={handleSetSlotShot}
                onClearAllShots={handleClearAllShots}
                muted={muted}
                onBusyChange={setStudioBusy}
                onProceedToDispenser={() => setAppState('dispenser')}
              />
            )}

            {appState === 'dispenser' && (
              <PrintDispenser
                layoutId={layoutId}
                shots={shots}
                options={options}
                onChangeOptions={handleChangeOptions}
                muted={muted}
                onBusyChange={setStudioBusy}
                onStartNewSession={handleStartNewSession}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default App;
