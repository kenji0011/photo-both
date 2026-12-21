import { ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useIsDesktop } from '../hooks/useMediaQuery';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import type { StudioHintsController } from '../hooks/useStudioHints';
import {
  canNativeShareFiles,
  exportAnimatedGif,
  exportHighResPng,
  exportStoryVideo,
  getSupportedVideoMimeType,
  hasLiveBurstFrames,
  shareFileNative,
  triggerBlobDownload,
  type DecodedPreviewStore,
  type ExportProgress,
} from '../lib/animatedExporter';
import { loadImageFromBlob, type DecodedImage } from '../lib/burstBuffer';
import { FILM_FILTERS } from '../lib/filters';
import { PAPER_FINISHES } from '../lib/finishes';
import { clearFrameFilterCache } from '../lib/frameFilterCache';
import { LAYOUTS, getEffectiveLayout } from '../lib/layouts';
import { playStickerPop, playToggleClick } from '../lib/sound';
import { preloadStickers } from '../lib/stickers';
import type {
  CapturedShot,
  CustomizationOptions,
  FilterId,
  LayoutId,
  PaperFinishId,
  PlacedSticker,
  StickerCategoryId,
  StickerId,
} from '../types/booth';
import { HoverTip } from './HoverTip';
import { SlidingPill, SlidingTabUnderline } from './SlidingIndicator';
import { StickerSvg } from './StickerSvg';
import { StudioHintPill } from './StudioHintPill';
import { ExportPanel } from './dispenser/ExportPanel';
import { FinishingDesk } from './dispenser/FinishingDesk';
import { PrintStage } from './dispenser/PrintStage';
import { StickerDesk } from './dispenser/StickerDesk';
import { FilmPicker, PaperSwatches } from './dispenser/SwapPanel';

interface PrintDispenserProps {
  layoutId: LayoutId;
  shots: (CapturedShot | null)[];
  options: CustomizationOptions;
  onChangeOptions: (patch: Partial<CustomizationOptions>) => void;
  onSwapSlots?: (fromIndex: number, toIndex: number) => void;
  muted: boolean;
  onBusyChange: (busy: boolean) => void;
  onStartNewSession: () => void;
  hints?: StudioHintsController;
}

type MobileDeskTab = 'stickers' | 'detail' | 'swap' | 'save';

interface LibraryDragState {
  stickerId: StickerId;
  pointerType: string;
  clientX: number;
  clientY: number;
  isOverCard: boolean;
}

interface PendingLibraryDrag {
  stickerId: StickerId;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  lifted: boolean;
  cancelled: boolean;
  holdTimer: number | null;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function PrintDispenser({
  layoutId,
  shots,
  options,
  onChangeOptions,
  onSwapSlots,
  muted,
  onBusyChange,
  onStartNewSession,
  hints,
}: PrintDispenserProps) {
  const isDesktop = useIsDesktop();
  const layout = LAYOUTS[layoutId];
  const geom = useMemo(
    () => getEffectiveLayout(layoutId, options.finish),
    [layoutId, options.finish],
  );
  const liveAvailable = useMemo(() => hasLiveBurstFrames(shots), [shots]);
  const videoCodec = useMemo(() => getSupportedVideoMimeType(), []);
  const nativeShareAvailable = useMemo(() => canNativeShareFiles(), []);

  const cardSurfaceRef = useRef<HTMLDivElement | null>(null);
  const decodedRef = useRef<DecodedPreviewStore | null>(null);

  const [isDispensing, setIsDispensing] = useState(true);
  const [stickerCategory, setStickerCategory] =
    useState<StickerCategoryId>('all');
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(
    null,
  );
  const [libraryDrag, setLibraryDrag] = useState<LibraryDragState | null>(null);
  const pendingLibraryDragRef = useRef<PendingLibraryDrag | null>(null);

  const [mobileTab, setMobileTab] = useState<MobileDeskTab>('stickers');
  const [openSwapDrawer, setOpenSwapDrawer] = useState<'none' | 'card' | 'film'>(
    'none',
  );
  const [mobileSwapKind, setMobileSwapKind] = useState<'card' | 'film'>('card');

  const mobileTabBarRef = useRef<HTMLDivElement | null>(null);
  const mobileSwapTrackRef = useRef<HTMLDivElement | null>(null);
  const mobileTabRect = useSlidingIndicator(mobileTabBarRef, mobileTab);
  const mobileSwapRect = useSlidingIndicator(
    mobileSwapTrackRef,
    mobileSwapKind,
    `${mobileTab}-${options.finish}-${options.filter}`,
  );

  const [isReadyToRender, setIsReadyToRender] = useState(false);
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);

  const [activeExport, setActiveExport] = useState<
    'png' | 'print' | 'gif' | 'video' | null
  >(null);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(
    null,
  );
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const optionsRef = useRef(options);
  optionsRef.current = options;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    onBusyChange(activeExport !== null);
  }, [activeExport, onBusyChange]);

  // Clear bounded filter cache when leaving PrintDispenser
  useEffect(() => {
    return () => {
      clearFrameFilterCache();
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) setFontsLoadedTick((n) => n + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  // Decode all captured stills & burst frames once for both preview AND export reuse
  useEffect(() => {
    let cancelled = false;
    setIsReadyToRender(false);
    clearFrameFilterCache();

    async function decodeAll() {
      const stills: (DecodedImage | null)[] = [];
      const bursts: DecodedImage[][] = [];
      let maxBurstLen = 0;

      try {
        for (let i = 0; i < layout.slotCount; i++) {
          const shot = shots[i] ?? null;
          if (!shot) {
            stills.push(null);
            bursts.push([]);
            continue;
          }
          const decodedStill = await loadImageFromBlob(shot.stillBlob);
          if (cancelled) {
            decodedStill.cleanup();
            throw new Error('cancelled');
          }
          stills.push(decodedStill);

          const decodedBurst: DecodedImage[] = [];
          for (const b of shot.burstBlobs) {
            try {
              const db = await loadImageFromBlob(b);
              if (cancelled) {
                db.cleanup();
                throw new Error('cancelled');
              }
              decodedBurst.push(db);
            } catch (err) {
              if (
                cancelled ||
                (err instanceof Error && err.message === 'cancelled')
              ) {
                throw err;
              }
            }
          }
          bursts.push(decodedBurst);
          if (decodedBurst.length > maxBurstLen) {
            maxBurstLen = decodedBurst.length;
          }
        }

        if (cancelled) return;

        if (decodedRef.current) {
          decodedRef.current.stills.forEach((s) => s?.cleanup());
          decodedRef.current.bursts.forEach((arr) =>
            arr.forEach((d) => d.cleanup()),
          );
        }

        const maxSteps = Math.max(1, maxBurstLen + 1);
        decodedRef.current = { stills, bursts, maxSteps };
        setIsReadyToRender(true);
      } catch {
        stills.forEach((s) => s?.cleanup());
        bursts.forEach((arr) => arr.forEach((d) => d.cleanup()));
      }
    }

    void decodeAll();

    return () => {
      cancelled = true;
      if (decodedRef.current) {
        decodedRef.current.stills.forEach((s) => s?.cleanup());
        decodedRef.current.bursts.forEach((arr) =>
          arr.forEach((d) => d.cleanup()),
        );
        decodedRef.current = null;
      }
    };
  }, [layout.slotCount, shots]);

  /* ---------------- STICKER PLACEMENT & LIBRARY DRAG-AND-DROP ---------------- */

  const addStickerAt = useCallback(
    (stickerId: StickerId, x: number, y: number) => {
      const id = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextSticker: PlacedSticker = {
        id,
        stickerId,
        x: clamp(x, 0.06, 0.94),
        y: clamp(y, 0.04, 0.96),
        scale: 1,
        rotation: Math.round((Math.random() - 0.5) * 14),
      };
      onChangeOptions({
        stickers: [...optionsRef.current.stickers, nextSticker],
      });
      setSelectedStickerId(id);
      hints?.markSeen('print-stickers');
      playStickerPop(mutedRef.current);
      void preloadStickers([stickerId]);
    },
    [hints, onChangeOptions],
  );

  const updateSticker = useCallback(
    (id: string, patch: Partial<PlacedSticker>) => {
      onChangeOptions({
        stickers: optionsRef.current.stickers.map((s) =>
          s.id === id ? { ...s, ...patch } : s,
        ),
      });
    },
    [onChangeOptions],
  );

  const removeSticker = useCallback(
    (id: string) => {
      playToggleClick(mutedRef.current);
      onChangeOptions({
        stickers: optionsRef.current.stickers.filter((s) => s.id !== id),
      });
      setSelectedStickerId((curr) => (curr === id ? null : curr));
    },
    [onChangeOptions],
  );

  const clearAllStickers = useCallback(() => {
    onChangeOptions({ stickers: [] });
    setSelectedStickerId(null);
  }, [onChangeOptions]);

  const getGhostPoint = useCallback(
    (clientX: number, clientY: number, pointerType: string) => ({
      x: clientX,
      y: pointerType === 'mouse' ? clientY : clientY - 38,
    }),
    [],
  );

  const checkOverCard = useCallback((x: number, y: number): boolean => {
    const cardEl = cardSurfaceRef.current;
    if (!cardEl) return false;
    const rect = cardEl.getBoundingClientRect();
    const nx = (x - rect.left) / rect.width;
    const ny = (y - rect.top) / rect.height;
    return nx >= -0.06 && nx <= 1.06 && ny >= -0.06 && ny <= 1.06;
  }, []);

  useEffect(() => {
    if (!libraryDrag) return;
    const preventScroll = (ev: TouchEvent) => {
      ev.preventDefault();
    };
    window.addEventListener('touchmove', preventScroll, { passive: false });
    return () => {
      window.removeEventListener('touchmove', preventScroll);
    };
  }, [libraryDrag]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const pending = pendingLibraryDragRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;

      pending.clientX = e.clientX;
      pending.clientY = e.clientY;

      if (!pending.lifted) {
        const dist = Math.hypot(
          e.clientX - pending.startX,
          e.clientY - pending.startY,
        );

        if (pending.pointerType === 'mouse') {
          if (dist > 6) {
            if (pending.holdTimer !== null) {
              window.clearTimeout(pending.holdTimer);
              pending.holdTimer = null;
            }
            pending.lifted = true;
            playToggleClick(mutedRef.current, true);
            const pt = getGhostPoint(e.clientX, e.clientY, pending.pointerType);
            setLibraryDrag({
              stickerId: pending.stickerId,
              pointerType: pending.pointerType,
              clientX: pt.x,
              clientY: pt.y,
              isOverCard: checkOverCard(pt.x, pt.y),
            });
          }
        } else if (dist > 9) {
          if (pending.holdTimer !== null) {
            window.clearTimeout(pending.holdTimer);
            pending.holdTimer = null;
          }
          pending.cancelled = true;
          pendingLibraryDragRef.current = null;
        }
        return;
      }

      const pt = getGhostPoint(e.clientX, e.clientY, pending.pointerType);
      setLibraryDrag({
        stickerId: pending.stickerId,
        pointerType: pending.pointerType,
        clientX: pt.x,
        clientY: pt.y,
        isOverCard: checkOverCard(pt.x, pt.y),
      });
    };

    const finishGesture = (e: PointerEvent) => {
      const pending = pendingLibraryDragRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;

      if (pending.holdTimer !== null) {
        window.clearTimeout(pending.holdTimer);
        pending.holdTimer = null;
      }
      pendingLibraryDragRef.current = null;

      if (pending.lifted) {
        setLibraryDrag(null);
        if (e.type === 'pointerup') {
          const cardEl = cardSurfaceRef.current;
          const pt = getGhostPoint(e.clientX, e.clientY, pending.pointerType);
          if (cardEl) {
            const rect = cardEl.getBoundingClientRect();
            const nx = (pt.x - rect.left) / rect.width;
            const ny = (pt.y - rect.top) / rect.height;
            if (nx >= -0.06 && nx <= 1.06 && ny >= -0.06 && ny <= 1.06) {
              addStickerAt(pending.stickerId, nx, ny);
            }
          }
        }
        return;
      }

      if (!pending.cancelled && e.type === 'pointerup') {
        const count = optionsRef.current.stickers.length;
        const defaultX = 0.25 + ((count * 23) % 52) / 100;
        const defaultY = 0.16 + ((count * 17) % 62) / 100;
        addStickerAt(pending.stickerId, defaultX, defaultY);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finishGesture);
    window.addEventListener('pointercancel', finishGesture);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finishGesture);
      window.removeEventListener('pointercancel', finishGesture);
      const active = pendingLibraryDragRef.current;
      if (active?.holdTimer !== null && active?.holdTimer !== undefined) {
        window.clearTimeout(active.holdTimer);
      }
    };
  }, [addStickerAt, checkOverCard, getGhostPoint]);

  const handleLibraryStickerPointerDown = useCallback(
    (e: React.PointerEvent, stickerId: StickerId) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const prev = pendingLibraryDragRef.current;
      if (prev?.holdTimer !== null && prev?.holdTimer !== undefined) {
        window.clearTimeout(prev.holdTimer);
      }

      const pointerType = e.pointerType;
      const holdDelayMs = pointerType === 'mouse' ? 180 : 220;

      const pending: PendingLibraryDrag = {
        stickerId,
        pointerId: e.pointerId,
        pointerType,
        startX: e.clientX,
        startY: e.clientY,
        clientX: e.clientX,
        clientY: e.clientY,
        lifted: false,
        cancelled: false,
        holdTimer: null,
      };

      pending.holdTimer = window.setTimeout(() => {
        if (pendingLibraryDragRef.current !== pending || pending.cancelled) return;
        pending.holdTimer = null;
        pending.lifted = true;
        playToggleClick(mutedRef.current, true);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(12);
          } catch {
            // Ignore unsupported haptic environments
          }
        }
        const pt = getGhostPoint(
          pending.clientX,
          pending.clientY,
          pending.pointerType,
        );
        setLibraryDrag({
          stickerId: pending.stickerId,
          pointerType: pending.pointerType,
          clientX: pt.x,
          clientY: pt.y,
          isOverCard: checkOverCard(pt.x, pt.y),
        });
      }, holdDelayMs);

      pendingLibraryDragRef.current = pending;
    },
    [checkOverCard, getGhostPoint],
  );

  /* ---------------- EXPORTS (REUSING PRE-DECODED BITMAPS!) ---------------- */

  const makeFilenameBase = useCallback(() => {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      '0',
    )}${String(now.getDate()).padStart(2, '0')}`;
    return `koma-booth-${layoutId}-${stamp}`;
  }, [layoutId]);

  const handleDownloadPng = useCallback(async () => {
    if (activeExport) return;
    hints?.markSeen('print-export');
    playToggleClick(mutedRef.current, true);
    setActiveExport('png');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Rendering PNG', percent: 55 });

    try {
      const blob = await exportHighResPng(
        shots,
        layoutId,
        optionsRef.current,
        decodedRef.current,
      );
      triggerBlobDownload(blob, `${makeFilenameBase()}.png`);
      setExportNotice('Saved high-resolution PNG.');
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to export PNG.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  }, [activeExport, hints, layoutId, makeFilenameBase, shots]);

  const handleSharePng = useCallback(async () => {
    if (activeExport) return;
    hints?.markSeen('print-export');
    playToggleClick(mutedRef.current, true);
    setActiveExport('png');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Preparing Share', percent: 60 });

    try {
      const blob = await exportHighResPng(
        shots,
        layoutId,
        optionsRef.current,
        decodedRef.current,
      );
      const shared = await shareFileNative(
        blob,
        `${makeFilenameBase()}.png`,
        'KOMA BOOTH Print',
      );
      if (!shared) {
        triggerBlobDownload(blob, `${makeFilenameBase()}.png`);
        setExportNotice('Saved PNG to device.');
      }
    } catch (err) {
      const domErr = err as DOMException | undefined;
      if (domErr?.name !== 'AbortError') {
        setExportError('Share unavailable—use Download PNG instead.');
      }
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  }, [activeExport, hints, layoutId, makeFilenameBase, shots]);

  const handlePrintCard = useCallback(async () => {
    if (activeExport) return;
    hints?.markSeen('print-export');
    playToggleClick(mutedRef.current, true);
    setActiveExport('print');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Preparing Print Sheet', percent: 60 });

    try {
      const blob = await exportHighResPng(
        shots,
        layoutId,
        optionsRef.current,
        decodedRef.current,
      );
      const imageUrl = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        const iframe = document.createElement('iframe');
        iframe.setAttribute('aria-hidden', 'true');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);

        const cleanup = () => {
          window.setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
            URL.revokeObjectURL(imageUrl);
          }, 1200);
        };

        const doc = iframe.contentDocument;
        const win = iframe.contentWindow;
        if (!doc || !win) {
          cleanup();
          reject(new Error('Browser blocked print preview.'));
          return;
        }

        doc.open();
        doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>KOMA Booth Print</title>
    <style>
      @page { margin: 8mm; }
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      img {
        display: block;
        max-width: 100%;
        max-height: 96vh;
        width: auto;
        height: auto;
        object-fit: contain;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    </style>
  </head>
  <body>
    <img id="koma-print-img" alt="KOMA Booth Photocard" />
  </body>
</html>`);
        doc.close();

        const img = doc.getElementById('koma-print-img') as HTMLImageElement | null;
        if (!img) {
          cleanup();
          reject(new Error('Unable to prepare print image.'));
          return;
        }

        img.onload = () => {
          win.addEventListener('afterprint', cleanup, { once: true });
          try {
            win.focus();
            win.print();
            window.setTimeout(cleanup, 60_000);
            resolve();
          } catch (err) {
            cleanup();
            reject(err);
          }
        };
        img.onerror = () => {
          cleanup();
          reject(new Error('Could not load print sheet.'));
        };
        img.src = imageUrl;
      });

      setExportNotice('Sent photocard to your printer dialog.');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Unable to open print dialog—use Download PNG instead.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  }, [activeExport, hints, layoutId, shots]);

  const handleDownloadGif = useCallback(async () => {
    if (activeExport || !liveAvailable) return;
    hints?.markSeen('print-export');
    playToggleClick(mutedRef.current, true);
    setActiveExport('gif');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Developing GIF', percent: 6 });

    try {
      const blob = await exportAnimatedGif(
        shots,
        layoutId,
        optionsRef.current,
        (progress) => setExportProgress(progress),
        decodedRef.current,
      );
      triggerBlobDownload(blob, `${makeFilenameBase()}-live.gif`);
      setExportNotice('Saved animated Live Burst GIF.');
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to encode GIF.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  }, [activeExport, hints, layoutId, liveAvailable, makeFilenameBase, shots]);

  const handleDownloadStoryVideo = useCallback(async () => {
    if (activeExport || !liveAvailable || !videoCodec) return;
    hints?.markSeen('print-export');
    playToggleClick(mutedRef.current, true);
    setActiveExport('video');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Recording Story', percent: 6 });

    try {
      const result = await exportStoryVideo(
        shots,
        layoutId,
        optionsRef.current,
        (progress) => setExportProgress(progress),
        decodedRef.current,
      );
      triggerBlobDownload(
        result.blob,
        `${makeFilenameBase()}-story.${result.extension}`,
      );
      setExportNotice(`Saved 9:16 Story Video (.${result.extension}).`);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Failed to record video. Try Animated GIF.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  }, [
    activeExport,
    hints,
    layoutId,
    liveAvailable,
    makeFilenameBase,
    shots,
    videoCodec,
  ]);

  const selectedSticker = useMemo(
    () => options.stickers.find((s) => s.id === selectedStickerId) ?? null,
    [options.stickers, selectedStickerId],
  );

  const distinctShotFilters = useMemo(() => {
    const seen = new Set<FilterId>();
    for (let i = 0; i < layout.slotCount; i++) {
      const shot = shots[i];
      if (shot) {
        seen.add(shot.filterId ?? options.filter);
      }
    }
    return Array.from(seen);
  }, [layout.slotCount, options.filter, shots]);

  const hasMixedShotFilters = distinctShotFilters.length > 1;
  const firstShotFilter = distinctShotFilters[0] ?? options.filter;
  const activeFilmLabel = options.applyFilterToAll
    ? FILM_FILTERS[options.filter].label
    : hasMixedShotFilters
      ? 'Mixed'
      : FILM_FILTERS[firstShotFilter].label;

  const handleSelectFinish = useCallback(
    (finish: PaperFinishId) => {
      onChangeOptions({ finish });
    },
    [onChangeOptions],
  );

  const handleSelectFilter = useCallback(
    (filter: FilterId, applyAll: boolean) => {
      hints?.markSeen('print-mixed-film');
      onChangeOptions({ filter, applyFilterToAll: applyAll });
    },
    [hints, onChangeOptions],
  );

  const activeMobilePrintHint =
    !isDesktop && !isDispensing && !libraryDrag && hints
      ? hints.getActiveHint(
          'dispenser',
          mobileTab === 'save'
            ? ['print-export']
            : mobileTab === 'swap'
              ? [
                  ...(hasMixedShotFilters
                    ? (['print-mixed-film'] as const)
                    : []),
                  'print-stickers',
                ]
              : [
                  ...(hasMixedShotFilters
                    ? (['print-mixed-film'] as const)
                    : []),
                  'print-stickers',
                  'print-export',
                ],
        )
      : null;

  const activeDesktopPrintHint =
    isDesktop && !isDispensing && !libraryDrag && hints
      ? hints.getActiveHint('dispenser', [
          ...(hasMixedShotFilters ? (['print-mixed-film'] as const) : []),
          'print-stickers',
          'print-export',
        ])
      : null;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Isolated 60fps Interactive Preview & Dispenser Stage */}
        <PrintStage
          layoutId={layoutId}
          shots={shots}
          finish={options.finish}
          filter={options.filter}
          applyFilterToAll={Boolean(options.applyFilterToAll)}
          caption={options.caption}
          showDateStamp={options.showDateStamp}
          dateStyle={options.dateStyle}
          showFrameNumbers={options.showFrameNumbers}
          filmGrain={options.filmGrain}
          lightDust={options.lightDust}
          stamps={options.stamps}
          stickers={options.stickers}
          selectedStickerId={selectedStickerId}
          onSelectSticker={setSelectedStickerId}
          onUpdateSticker={updateSticker}
          onRemoveSticker={removeSticker}
          libraryDragActive={Boolean(libraryDrag)}
          libraryDragOverCard={Boolean(libraryDrag?.isOverCard)}
          decodedRef={decodedRef}
          isReadyToRender={isReadyToRender}
          liveAvailable={liveAvailable}
          fontsLoadedTick={fontsLoadedTick}
          muted={muted}
          cardSurfaceRef={cardSurfaceRef}
          onDispensingChange={setIsDispensing}
        />

        {/* Mount ONLY the active viewport's Print Desk (halves DOM & observers) */}
        {isDesktop ? (
          <aside className="flex w-[440px] flex-shrink-0 flex-col border-l border-[#181715]/12 bg-[#F4F1EA] lg:min-h-0 xl:w-[480px]">
            {activeDesktopPrintHint && hints && (
              <StudioHintPill
                hint={activeDesktopPrintHint}
                isTouchDevice={hints.isTouchDevice}
                tone="paper"
                variant="bar"
                showHideAll={hints.hasSeenAny}
                muted={muted}
                onDismiss={hints.dismiss}
                onDismissAll={hints.dismissAll}
              />
            )}
            <div
              className="flex-1 space-y-5 overflow-y-auto px-6 pt-5 pb-7 koma-scroll"
              style={{
                maskImage:
                  'linear-gradient(180deg, black 0%, black 95%, transparent 100%)',
                WebkitMaskImage:
                  'linear-gradient(180deg, black 0%, black 95%, transparent 100%)',
              }}
            >
              {/* Compact 1-Click Collapsible Swap Bar */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <HoverTip text="Switch your photocard theme or download another styled version">
                    <button
                      type="button"
                      onClick={() => {
                        playToggleClick(muted);
                        setOpenSwapDrawer((curr) =>
                          curr === 'card' ? 'none' : 'card',
                        );
                      }}
                      className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                        openSwapDrawer === 'card'
                          ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                          : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/50'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-current/30"
                        style={{
                          backgroundColor: PAPER_FINISHES[options.finish].paperHex,
                        }}
                      />
                      <span>Card: {PAPER_FINISHES[options.finish].shortLabel}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          openSwapDrawer === 'card' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </HoverTip>

                  <HoverTip text="Swap film stock filter non-destructively before exporting">
                    <button
                      type="button"
                      onClick={() => {
                        playToggleClick(muted);
                        setOpenSwapDrawer((curr) =>
                          curr === 'film' ? 'none' : 'film',
                        );
                      }}
                      className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                        openSwapDrawer === 'film'
                          ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                          : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/50'
                      }`}
                    >
                      <span>Film: {activeFilmLabel}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          openSwapDrawer === 'film' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </HoverTip>
                </div>

                <div
                  aria-hidden={openSwapDrawer !== 'card'}
                  className={`drawer-collapse ${openSwapDrawer === 'card' ? 'is-open' : ''}`}
                >
                  <div className="drawer-collapse-inner">
                    <div className="mt-3 rounded-2xl border border-[#181715]/10 bg-[#EAE5DA]/55 p-3.5">
                      <PaperSwatches
                        finish={options.finish}
                        muted={muted}
                        onSelectFinish={handleSelectFinish}
                      />
                    </div>
                  </div>
                </div>

                <div
                  aria-hidden={openSwapDrawer !== 'film'}
                  className={`drawer-collapse ${openSwapDrawer === 'film' ? 'is-open' : ''}`}
                >
                  <div className="drawer-collapse-inner">
                    <div className="mt-3 rounded-2xl border border-[#181715]/10 bg-[#EAE5DA]/55 p-3.5">
                      <FilmPicker
                        filter={options.filter}
                        applyFilterToAll={Boolean(options.applyFilterToAll)}
                        hasMixedShotFilters={hasMixedShotFilters}
                        firstShotFilter={firstShotFilter}
                        muted={muted}
                        onSelectFilter={handleSelectFilter}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#181715]/10 pt-4">
                <StickerDesk
                  variant="desktop"
                  stickerCategory={stickerCategory}
                  onSelectCategory={setStickerCategory}
                  stickerCount={options.stickers.length}
                  selectedSticker={selectedSticker}
                  liftedStickerId={libraryDrag?.stickerId ?? null}
                  muted={muted}
                  onLibraryPointerDown={handleLibraryStickerPointerDown}
                  onClearAll={clearAllStickers}
                  onUpdateSticker={updateSticker}
                  onRemoveSticker={removeSticker}
                />
              </div>

              <div className="border-t border-[#181715]/10 pt-4">
                <h2 className="mb-2.5 text-[13px] font-medium text-[#181715]">
                  Caption &amp; finishing
                </h2>
                <FinishingDesk
                  layoutId={layoutId}
                  shots={shots}
                  caption={options.caption}
                  showDateStamp={options.showDateStamp}
                  dateStyle={options.dateStyle}
                  showFrameNumbers={options.showFrameNumbers}
                  filmGrain={options.filmGrain}
                  lightDust={options.lightDust}
                  stamps={options.stamps}
                  filter={options.filter}
                  applyFilterToAll={Boolean(options.applyFilterToAll)}
                  muted={muted}
                  onChangeOptions={onChangeOptions}
                  onSwapSlots={onSwapSlots}
                />
              </div>
            </div>

            <div className="border-t border-[#181715]/12 bg-[#EAE5DA] px-6 py-4">
              <ExportPanel
                layoutId={layoutId}
                finish={options.finish}
                canvasWidth={geom.canvasWidth}
                canvasHeight={geom.canvasHeight}
                liveAvailable={liveAvailable}
                hasVideoCodec={Boolean(videoCodec)}
                nativeShareAvailable={nativeShareAvailable}
                activeExport={activeExport}
                exportProgress={exportProgress}
                exportNotice={exportNotice}
                exportError={exportError}
                muted={muted}
                onDownloadPng={() => void handleDownloadPng()}
                onPrintCard={() => void handlePrintCard()}
                onSharePng={() => void handleSharePng()}
                onDownloadGif={() => void handleDownloadGif()}
                onDownloadStoryVideo={() => void handleDownloadStoryVideo()}
                onStartNewSession={onStartNewSession}
              />
            </div>
          </aside>
        ) : (
          <section className="flex flex-shrink-0 flex-col border-t border-[#181715]/10 bg-[#F4F1EA]">
            {activeMobilePrintHint && hints && (
              <StudioHintPill
                hint={activeMobilePrintHint}
                isTouchDevice={hints.isTouchDevice}
                tone="paper"
                variant="bar"
                showHideAll={hints.hasSeenAny}
                muted={muted}
                onDismiss={hints.dismiss}
                onDismissAll={hints.dismissAll}
              />
            )}
            <div
              ref={mobileTabBarRef}
              className="relative grid grid-cols-4 border-b border-[#D6D0C4]"
            >
              <SlidingTabUnderline rect={mobileTabRect} />
              {(
                [
                  { id: 'stickers', label: 'Stickers' },
                  { id: 'detail', label: 'Details' },
                  { id: 'swap', label: 'Swap' },
                  { id: 'save', label: 'Save' },
                ] as const
              ).map((tab) => {
                const active = mobileTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-pill-key={tab.id}
                    onClick={() => {
                      playToggleClick(muted);
                      setMobileTab(tab.id);
                      hints?.clearStageRest('dispenser');
                    }}
                    className={`min-h-[44px] text-xs font-medium transition-colors duration-200 cursor-pointer ${
                      active ? 'text-[#181715]' : 'text-[#57534C]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="h-[224px] overflow-y-auto px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] koma-scroll">
              <div key={mobileTab} className="animate-panel-swap">
                {mobileTab === 'stickers' && (
                  <StickerDesk
                    variant="mobile"
                    stickerCategory={stickerCategory}
                    onSelectCategory={setStickerCategory}
                    stickerCount={options.stickers.length}
                    selectedSticker={selectedSticker}
                    liftedStickerId={libraryDrag?.stickerId ?? null}
                    muted={muted}
                    onLibraryPointerDown={handleLibraryStickerPointerDown}
                    onClearAll={clearAllStickers}
                    onUpdateSticker={updateSticker}
                    onRemoveSticker={removeSticker}
                  />
                )}
                {mobileTab === 'detail' && (
                  <FinishingDesk
                    layoutId={layoutId}
                    shots={shots}
                    caption={options.caption}
                    showDateStamp={options.showDateStamp}
                    dateStyle={options.dateStyle}
                    showFrameNumbers={options.showFrameNumbers}
                    filmGrain={options.filmGrain}
                    lightDust={options.lightDust}
                    stamps={options.stamps}
                    filter={options.filter}
                    applyFilterToAll={Boolean(options.applyFilterToAll)}
                    muted={muted}
                    onChangeOptions={onChangeOptions}
                    onSwapSlots={onSwapSlots}
                  />
                )}
                {mobileTab === 'swap' && (
                  <div className="space-y-3">
                    <div
                      ref={mobileSwapTrackRef}
                      className="relative inline-flex items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-0.5"
                    >
                      <SlidingPill
                        rect={mobileSwapRect}
                        className="bg-[#181715]"
                      />
                      <button
                        type="button"
                        data-pill-key="card"
                        onClick={() => {
                          playToggleClick(muted);
                          setMobileSwapKind('card');
                        }}
                        className={`relative z-10 min-h-[30px] rounded-full px-3.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                          mobileSwapKind === 'card'
                            ? 'text-[#F4F1EA]'
                            : 'text-[#57534C] hover:text-[#181715]'
                        }`}
                      >
                        Card · {PAPER_FINISHES[options.finish].shortLabel}
                      </button>
                      <button
                        type="button"
                        data-pill-key="film"
                        onClick={() => {
                          playToggleClick(muted);
                          setMobileSwapKind('film');
                        }}
                        className={`relative z-10 min-h-[30px] rounded-full px-3.5 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                          mobileSwapKind === 'film'
                            ? 'text-[#F4F1EA]'
                            : 'text-[#57534C] hover:text-[#181715]'
                        }`}
                      >
                        Film · {FILM_FILTERS[options.filter].label}
                      </button>
                    </div>
                    <div key={mobileSwapKind} className="animate-panel-swap">
                      {mobileSwapKind === 'card' ? (
                        <PaperSwatches
                          finish={options.finish}
                          muted={muted}
                          onSelectFinish={handleSelectFinish}
                        />
                      ) : (
                        <FilmPicker
                          filter={options.filter}
                          applyFilterToAll={Boolean(options.applyFilterToAll)}
                          hasMixedShotFilters={hasMixedShotFilters}
                          firstShotFilter={firstShotFilter}
                          muted={muted}
                          onSelectFilter={handleSelectFilter}
                        />
                      )}
                    </div>
                  </div>
                )}
                {mobileTab === 'save' && (
                  <ExportPanel
                    layoutId={layoutId}
                    finish={options.finish}
                    canvasWidth={geom.canvasWidth}
                    canvasHeight={geom.canvasHeight}
                    liveAvailable={liveAvailable}
                    hasVideoCodec={Boolean(videoCodec)}
                    nativeShareAvailable={nativeShareAvailable}
                    activeExport={activeExport}
                    exportProgress={exportProgress}
                    exportNotice={exportNotice}
                    exportError={exportError}
                    muted={muted}
                    onDownloadPng={() => void handleDownloadPng()}
                    onPrintCard={() => void handlePrintCard()}
                    onSharePng={() => void handleSharePng()}
                    onDownloadGif={() => void handleDownloadGif()}
                    onDownloadStoryVideo={() => void handleDownloadStoryVideo()}
                    onStartNewSession={onStartNewSession}
                  />
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Floating Portal Drag Ghost when holding & dragging a sticker out of the library */}
      {libraryDrag &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[80] -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${libraryDrag.clientX}px`,
              top: `${libraryDrag.clientY}px`,
            }}
          >
            <div
              className={`animate-sticker-pop flex h-16 w-16 items-center justify-center rounded-full transition-transform duration-150 ${
                libraryDrag.isOverCard ? 'scale-110' : 'scale-95 opacity-85'
              }`}
              style={{
                filter: 'drop-shadow(0 8px 16px rgba(22, 21, 19, 0.32))',
              }}
            >
              <StickerSvg stickerId={libraryDrag.stickerId} className="h-14 w-14" />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
