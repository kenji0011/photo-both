import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaptureBooth } from './components/CaptureBooth';
import { CardStudio } from './components/CardStudio';
import { KioskEntrance } from './components/KioskEntrance';
import { PrintDispenser } from './components/PrintDispenser';
import { LAYOUTS } from './lib/layouts';
import type {
  AppState,
  CapturedShot,
  CustomizationOptions,
  FilterId,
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
  const [layoutId, setLayoutId] = useState<LayoutId>('strip-4');
  const [shots, setShots] = useState<(CapturedShot | null)[]>(() =>
    Array.from({ length: LAYOUTS['strip-4'].slotCount }, () => null),
  );
  const [options, setOptions] = useState<CustomizationOptions>(
    DEFAULT_CUSTOMIZATION,
  );
  const [muted, setMuted] = useState(false);

  const shotsRef = useRef(shots);
  shotsRef.current = shots;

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

  const handleStartNewSession = useCallback(() => {
    setShots((prev) => {
      revokeShots(prev);
      return Array.from({ length: LAYOUTS['strip-4'].slotCount }, () => null);
    });
    setLayoutId('strip-4');
    setOptions(DEFAULT_CUSTOMIZATION);
    setAppState('entrance');
  }, []);

  return (
    <>
      <div aria-hidden="true" className="paper-grain-overlay" />

      {appState === 'entrance' && (
        <KioskEntrance
          onEnter={() => setAppState('select-card')}
          onEnterWithFinish={(finish) => {
            setOptions((prev) => ({ ...prev, finish }));
            setAppState('select-card');
          }}
        />
      )}

      {appState === 'select-card' && (
        <CardStudio
          layoutId={layoutId}
          onLayoutChange={handleLayoutChange}
          finishId={options.finish}
          onFinishChange={handleFinishChange}
          filterId={options.filter}
          onFilterChange={handleFilterChange}
          canAccessPrint={canAccessPrint}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onGoHome={() => setAppState('entrance')}
          onStartShooting={() => setAppState('capture')}
          onGoToPrint={() => setAppState('dispenser')}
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
          onToggleMute={() => setMuted((m) => !m)}
          onGoHome={() => setAppState('entrance')}
          onBackToCard={() => setAppState('select-card')}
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
          onToggleMute={() => setMuted((m) => !m)}
          onBackToCard={() => setAppState('select-card')}
          onBackToBooth={() => setAppState('capture')}
          onStartNewSession={handleStartNewSession}
        />
      )}
    </>
  );
}

export default App;
