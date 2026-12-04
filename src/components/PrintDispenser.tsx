import {
  ArrowLeft,
  Check,
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  canNativeShareFiles,
  exportAnimatedGif,
  exportHighResPng,
  exportStoryVideo,
  getSupportedVideoMimeType,
  hasLiveBurstFrames,
  shareFileNative,
  triggerBlobDownload,
  type ExportProgress,
} from '../lib/animatedExporter';
import {
  BURST_INTERVAL_MS,
  loadImageFromBlob,
  type DecodedImage,
} from '../lib/burstBuffer';
import { FILM_FILTERS, FILTER_ORDER } from '../lib/filters';
import { FINISH_ORDER, PAPER_FINISHES } from '../lib/finishes';
import { LAYOUTS } from '../lib/layouts';
import { playDispenserFeed } from '../lib/sound';
import { renderStripToCanvas, type StripFrameInput } from '../lib/stripRenderer';
import type {
  CapturedShot,
  CustomizationOptions,
  LayoutId,
  StampId,
} from '../types/booth';

interface PrintDispenserProps {
  layoutId: LayoutId;
  shots: (CapturedShot | null)[];
  options: CustomizationOptions;
  onChangeOptions: (patch: Partial<CustomizationOptions>) => void;
  muted: boolean;
  onToggleMute: () => void;
  onBackToBooth: () => void;
  onStartNewSession: () => void;
}

const STAMP_ITEMS: { id: StampId; label: string }[] = [
  { id: 'tape', label: 'MATTE TAPE' },
  { id: 'star', label: 'TINY STAR' },
  { id: 'heart', label: 'HEART' },
  { id: 'sparkle', label: 'SPARKLE' },
  { id: 'approved', label: 'APPROVED' },
];

interface DecodedPreviewStore {
  stills: (DecodedImage | null)[];
  bursts: DecodedImage[][];
  maxSteps: number;
}

export function PrintDispenser({
  layoutId,
  shots,
  options,
  onChangeOptions,
  muted,
  onToggleMute,
  onBackToBooth,
  onStartNewSession,
}: PrintDispenserProps) {
  const layout = LAYOUTS[layoutId];
  const liveAvailable = useMemo(() => hasLiveBurstFrames(shots), [shots]);
  const videoCodec = useMemo(() => getSupportedVideoMimeType(), []);
  const nativeShareAvailable = useMemo(() => canNativeShareFiles(), []);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const decodedRef = useRef<DecodedPreviewStore | null>(null);

  const [isReadyToRender, setIsReadyToRender] = useState(false);
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);
  const [playLive, setPlayLive] = useState(liveAvailable);
  const [playbackStep, setPlaybackStep] = useState(0);

  const [activeExport, setActiveExport] = useState<'png' | 'gif' | 'video' | null>(
    null,
  );
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Play soft analog paper-feed sound on entering State 3
  useEffect(() => {
    playDispenserFeed(muted);
    // Intentionally run once on dispenser entrance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-render once Google Fonts finish loading so Canvas text uses Instrument Serif & IBM Plex Mono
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

  // Decode all captured stills + live bursts once for fast real-time Canvas preview
  useEffect(() => {
    let cancelled = false;
    setIsReadyToRender(false);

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
            const db = await loadImageFromBlob(b);
            if (cancelled) {
              db.cleanup();
              throw new Error('cancelled');
            }
            decodedBurst.push(db);
          }
          bursts.push(decodedBurst);
          if (decodedBurst.length > maxBurstLen) {
            maxBurstLen = decodedBurst.length;
          }
        }

        if (cancelled) return;

        // Release any previous decoded bitmaps
        if (decodedRef.current) {
          decodedRef.current.stills.forEach((s) => s?.cleanup());
          decodedRef.current.bursts.forEach((arr) =>
            arr.forEach((d) => d.cleanup()),
          );
        }

        const maxSteps = Math.max(1, maxBurstLen + 1);
        decodedRef.current = { stills, bursts, maxSteps };
        setPlaybackStep(maxSteps - 1);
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

  // Synchronized Live Burst playback timer on the printed strip preview
  useEffect(() => {
    if (!isReadyToRender || !liveAvailable || !playLive) return;
    const store = decodedRef.current;
    if (!store || store.maxSteps <= 1) return;

    const isFinalPose = playbackStep >= store.maxSteps - 1;
    const delay = isFinalPose ? 700 : BURST_INTERVAL_MS;

    const timerId = window.setTimeout(() => {
      setPlaybackStep((prev) => (prev + 1) % store.maxSteps);
    }, delay);

    return () => window.clearTimeout(timerId);
  }, [isReadyToRender, liveAvailable, playLive, playbackStep]);

  // Render preview canvas whenever options, fonts, or playback step change
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const store = decodedRef.current;
    if (!canvas || !store || !isReadyToRender) return;

    const isStillMode = !liveAvailable || !playLive;
    const effectiveStep = isStillMode ? store.maxSteps - 1 : playbackStep;
    const isFinalPose = effectiveStep >= store.maxSteps - 1;

    const frames: (StripFrameInput | null)[] = [];
    for (let i = 0; i < layout.slotCount; i++) {
      const shot = shots[i] ?? null;
      const still = store.stills[i];
      if (!shot || !still) {
        frames.push(null);
        continue;
      }

      const burst = store.bursts[i];
      if (isFinalPose || burst.length === 0) {
        frames.push({
          source: still.source,
          width: still.width,
          height: still.height,
          capturedAt: shot.capturedAt,
        });
      } else {
        const mappedIdx = Math.min(
          burst.length - 1,
          Math.floor((effectiveStep / Math.max(1, store.maxSteps - 1)) * burst.length),
        );
        const b = burst[mappedIdx];
        frames.push({
          source: b.source,
          width: b.width,
          height: b.height,
          capturedAt: shot.capturedAt,
        });
      }
    }

    // Crisp retina-ready preview scale (fast enough for smooth 10fps live playback)
    const previewScale = layout.canvasWidth >= 900 ? 0.56 : 0.72;
    renderStripToCanvas(
      canvas,
      layoutId,
      frames,
      options,
      previewScale,
      effectiveStep,
    );
  }, [
    fontsLoadedTick,
    isReadyToRender,
    layout.canvasWidth,
    layout.slotCount,
    layoutId,
    liveAvailable,
    options,
    playLive,
    playbackStep,
    shots,
  ]);

  const toggleStamp = (stampId: StampId) => {
    const exists = options.stamps.includes(stampId);
    const next = exists
      ? options.stamps.filter((s) => s !== stampId)
      : [...options.stamps, stampId];
    onChangeOptions({ stamps: next });
  };

  const makeFilenameBase = () => {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      '0',
    )}${String(now.getDate()).padStart(2, '0')}`;
    return `koma-booth-${layoutId}-${stamp}`;
  };

  const handleDownloadPng = async () => {
    if (activeExport) return;
    setActiveExport('png');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'RENDERING PRINT PNG', percent: 50 });

    try {
      const blob = await exportHighResPng(shots, layoutId, options);
      triggerBlobDownload(blob, `${makeFilenameBase()}.png`);
      setExportNotice(
        `Saved high-res PNG (${layout.canvasWidth}×${layout.canvasHeight}px).`,
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to export PNG.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const handleSharePng = async () => {
    if (activeExport) return;
    setActiveExport('png');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'PREPARING SHARE FILE', percent: 60 });

    try {
      const blob = await exportHighResPng(shots, layoutId, options);
      const shared = await shareFileNative(
        blob,
        `${makeFilenameBase()}.png`,
        'KOMA BOOTH Print',
      );
      if (!shared) {
        triggerBlobDownload(blob, `${makeFilenameBase()}.png`);
        setExportNotice('Saved PNG to your device.');
      }
    } catch (err) {
      // Ignore user-cancelled share dialog
      const domErr = err as DOMException | undefined;
      if (domErr?.name !== 'AbortError') {
        setExportError('Could not open native share sheet. Try Download PNG.');
      }
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const handleDownloadGif = async () => {
    if (activeExport || !liveAvailable) return;
    setActiveExport('gif');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'INITIALIZING GIF', percent: 4 });

    try {
      const blob = await exportAnimatedGif(
        shots,
        layoutId,
        options,
        (progress) => setExportProgress(progress),
      );
      triggerBlobDownload(blob, `${makeFilenameBase()}-live.gif`);
      setExportNotice('Saved 1.5s Live Burst Animated GIF.');
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to encode Animated GIF.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const handleDownloadStoryVideo = async () => {
    if (activeExport || !liveAvailable || !videoCodec) return;
    setActiveExport('video');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'PREPARING STORY VIDEO', percent: 4 });

    try {
      const result = await exportStoryVideo(
        shots,
        layoutId,
        options,
        (progress) => setExportProgress(progress),
      );
      triggerBlobDownload(
        result.blob,
        `${makeFilenameBase()}-story.${result.extension}`,
      );
      setExportNotice(
        `Saved 9:16 Story Video (.${result.extension.toUpperCase()}) ready for IG/TikTok.`,
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Failed to record Story Video. Try Animated GIF.',
      );
    } finally {
      setActiveExport(null);
      setExportProgress(null);
    }
  };

  const isWideStrip = layoutId === 'grid-2x2' || layoutId === 'polaroid';

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col bg-[#F4F1EA] text-[#181715] lg:h-[100dvh] lg:overflow-hidden">
      {/* Top Studio Header Bar */}
      <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-[#D6D0C4] bg-[#F4F1EA] px-3 sm:px-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToBooth}
            disabled={activeExport !== null}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#D6D0C4] bg-[#EAE5DA] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer disabled:opacity-40"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>BOOTH</span>
          </button>
          <span className="font-editorial text-xl leading-none sm:text-2xl">
            Print <span className="italic">Desk</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6A63] sm:inline tabular-nums">
            {layout.canvasWidth}×{layout.canvasHeight}PX · {layout.shortLabel}
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] hover:border-[#181715] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#6E6A63]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Main Two-Column Dispenser & Customization Desk */}
      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        {/* LEFT / TOP STAGE: Physical Photo Dispenser Slot & Animated Strip Output */}
        <section className="flex flex-col items-center justify-start bg-[#EAE5DA]/65 px-4 pt-5 pb-8 lg:w-[54%] lg:overflow-y-auto lg:px-8 lg:pt-7 koma-scroll">
          {/* Hardware Photo Dispenser Bezel */}
          <div className="w-full max-w-[380px]">
            <div className="rounded-[3px] border border-[#181715] bg-[#161513] px-4 pt-2.5 pb-3 text-[#F4F1EA] shadow-[0_3px_0_#0A0908]">
              <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.2em] text-[#A6A096]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D9381E]" />
                  <span>PHOTO DISPENSER</span>
                </span>
                <span>35MM ARCHIVAL PRINT</span>
              </div>
              {/* Recessed mechanical dispenser slit */}
              <div className="mt-2 h-2.5 w-full rounded-[1px] border border-[#F4F1EA]/10 bg-[#080706] shadow-inner" />
            </div>
          </div>

          {/* Overflow-hidden slide-out tray immediately below the dispenser slit */}
          <div className="relative -mt-1.5 flex w-full max-w-[420px] flex-col items-center overflow-hidden px-4 pt-2 pb-6">
            <div className="animate-dispense-strip flex flex-col items-center">
              <canvas
                ref={previewCanvasRef}
                className={`strip-paper-lift block h-auto rounded-[2px] bg-[#FAF9F6] ${
                  isWideStrip
                    ? 'w-[288px] sm:w-[336px]'
                    : 'w-[216px] sm:w-[244px]'
                }`}
              />
            </div>
          </div>

          {/* Live Motion Playback Toggle Pill (when camera live bursts were captured) */}
          <div className="mt-1 flex items-center gap-2">
            {liveAvailable ? (
              <button
                type="button"
                onClick={() => setPlayLive((p) => !p)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                  playLive
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#181715] hover:border-[#181715]'
                }`}
              >
                {playLive ? (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D9381E] animate-rec-pulse" />
                    <Pause className="h-3 w-3" />
                    <span>LIVE MOTION: PLAYING</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" />
                    <span>STILL PRINT · PLAY LIVE</span>
                  </>
                )}
              </button>
            ) : (
              <span className="rounded-full border border-[#D6D0C4] bg-[#F4F1EA] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6A63]">
                STATIC PRINT PREVIEW
              </span>
            )}
          </div>
        </section>

        {/* RIGHT / BOTTOM PANEL: Tactile Studio Customization & Export Desk */}
        <aside className="flex flex-1 flex-col border-t border-[#D6D0C4] bg-[#F4F1EA] lg:w-[46%] lg:min-h-0 lg:border-t-0 lg:border-l">
          <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6 koma-scroll">
            {/* 1. Paper / Frame Finish */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#181715]">
                  01 · PAPER FINISH
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6E6A63]">
                  {PAPER_FINISHES[options.finish].label}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {FINISH_ORDER.map((id) => {
                  const preset = PAPER_FINISHES[id];
                  const active = options.finish === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeOptions({ finish: id })}
                      className={`flex items-center gap-2.5 rounded-[3px] border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#181715] bg-[#EAE5DA] shadow-[0_1.5px_0_#181715]'
                          : 'border-[#D6D0C4] bg-[#F4F1EA] hover:border-[#181715]'
                      }`}
                    >
                      <span
                        className="relative flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-[2px] border border-[#181715]/25"
                        style={{ backgroundColor: preset.paperHex }}
                      >
                        {preset.hasSprockets && (
                          <span className="h-2.5 w-1 rounded-[1px] bg-[#121410]" />
                        )}
                      </span>
                      <span className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#181715]">
                        {preset.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Non-destructive Film Stock Switcher */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#181715]">
                  02 · FILM STOCK
                </h2>
                <span className="font-mono text-[10px] text-[#6E6A63]">
                  {FILM_FILTERS[options.filter].description}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FILTER_ORDER.map((id) => {
                  const preset = FILM_FILTERS[id];
                  const active = options.filter === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeOptions({ filter: id })}
                      className={`rounded-[2px] border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                        active
                          ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                          : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63] hover:border-[#181715] hover:text-[#181715]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Custom Footer Note & Analog Metadata */}
            <div className="space-y-3">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#181715]">
                03 · ARCHIVAL STAMP &amp; CAPTION
              </h2>
              <div>
                <label
                  htmlFor="koma-caption-input"
                  className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#6E6A63]"
                >
                  FOOTER NOTE (OPTIONAL)
                </label>
                <input
                  id="koma-caption-input"
                  type="text"
                  maxLength={28}
                  value={options.caption}
                  onChange={(e) => onChangeOptions({ caption: e.target.value })}
                  placeholder="E.G. NAGCARLAN · 2026"
                  className="w-full rounded-[2px] border border-[#D6D0C4] bg-[#FAF9F6] px-3 py-2 font-mono text-xs tracking-wider text-[#181715] placeholder:text-[#6E6A63]/60 focus:border-[#181715] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeOptions({ showDateStamp: !options.showDateStamp })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                    options.showDateStamp
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63]'
                  }`}
                >
                  {options.showDateStamp && <Check className="h-3 w-3" />}
                  <span>DATE STAMP</span>
                </button>

                {options.showDateStamp && (
                  <div className="inline-flex overflow-hidden rounded-full border border-[#D6D0C4] bg-[#EAE5DA]">
                    <button
                      type="button"
                      onClick={() => onChangeOptions({ dateStyle: 'quartz' })}
                      className={`px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer ${
                        options.dateStyle === 'quartz'
                          ? 'bg-[#D9381E] text-[#FAF9F6]'
                          : 'text-[#6E6A63]'
                      }`}
                    >
                      &apos;26 ORANGE
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeOptions({ dateStyle: 'mono' })}
                      className={`px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer ${
                        options.dateStyle === 'mono'
                          ? 'bg-[#181715] text-[#F4F1EA]'
                          : 'text-[#6E6A63]'
                      }`}
                    >
                      MONO
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onChangeOptions({
                      showFrameNumbers: !options.showFrameNumbers,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                    options.showFrameNumbers
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63]'
                  }`}
                >
                  {options.showFrameNumbers && <Check className="h-3 w-3" />}
                  <span>01A–0{layout.slotCount}A NUMBERS</span>
                </button>
              </div>
            </div>

            {/* 4. Analog Textures & Minimalist Vector Stamps */}
            <div className="space-y-3">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#181715]">
                04 · TEXTURE &amp; INK STAMPS
              </h2>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeOptions({ filmGrain: !options.filmGrain })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                    options.filmGrain
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63]'
                  }`}
                >
                  {options.filmGrain && <Check className="h-3 w-3" />}
                  <span>FILM GRAIN</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onChangeOptions({ lightDust: !options.lightDust })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                    options.lightDust
                      ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                      : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#6E6A63]'
                  }`}
                >
                  {options.lightDust && <Check className="h-3 w-3" />}
                  <span>LIGHT DUST</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {STAMP_ITEMS.map((item) => {
                  const selected = options.stamps.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleStamp(item.id)}
                      className={`inline-flex items-center gap-1 rounded-[2px] border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#181715] bg-[#EAE5DA] text-[#181715] shadow-[0_1.5px_0_#181715]'
                          : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#6E6A63] hover:border-[#181715] hover:text-[#181715]'
                      }`}
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                {options.stamps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeOptions({ stamps: [] })}
                    className="px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6E6A63] underline hover:text-[#181715] cursor-pointer"
                  >
                    CLEAR
                  </button>
                )}
              </div>
            </div>

            {/* 5. Export Desk: High-Res PNG + Signature 1.5s Live Motion Strip */}
            <div className="space-y-3 border-t border-[#D6D0C4] pt-5">
              {/* Primary High-Res PNG Export */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleDownloadPng()}
                  disabled={activeExport !== null}
                  className="tactile-btn flex flex-1 items-center justify-center gap-2 rounded-[3px] border border-[#181715] bg-[#181715] px-4 py-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {activeExport === 'png'
                      ? 'RENDERING PNG…'
                      : 'DOWNLOAD HIGH-RES PNG'}
                  </span>
                </button>

                {nativeShareAvailable && (
                  <button
                    type="button"
                    onClick={() => void handleSharePng()}
                    disabled={activeExport !== null}
                    title="Share or Save to Photos"
                    aria-label="Share or Save PNG"
                    className="tactile-btn inline-flex items-center justify-center rounded-[3px] border border-[#181715] bg-[#EAE5DA] px-3.5 text-[#181715] hover:bg-[#DFD9CC] cursor-pointer disabled:opacity-50"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Signature Live Burst Animated Strip Export Box */}
              <div className="rounded-[3px] border border-[#D6D0C4] bg-[#EAE5DA] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#181715]">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        liveAvailable ? 'bg-[#D9381E]' : 'bg-[#6E6A63]/40'
                      }`}
                    />
                    <span>ANIMATED STRIP · 1.5S LIVE BURST</span>
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6E6A63]">
                    IG / TIKTOK READY
                  </span>
                </div>

                {liveAvailable ? (
                  <>
                    <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-[#6E6A63]">
                      Combines the 1.5-second motion burst captured before each
                      snap into a looping strip.
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => void handleDownloadGif()}
                        disabled={activeExport !== null}
                        className="tactile-btn inline-flex items-center justify-center gap-2 rounded-[2px] border border-[#181715] bg-[#F4F1EA] px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-[#181715] hover:bg-[#FAF9F6] cursor-pointer disabled:opacity-50"
                      >
                        <Film className="h-3.5 w-3.5 text-[#D9381E]" />
                        <span>
                          {activeExport === 'gif'
                            ? 'DEVELOPING GIF…'
                            : 'ANIMATED GIF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDownloadStoryVideo()}
                        disabled={activeExport !== null || !videoCodec}
                        title={
                          videoCodec
                            ? `Export 9:16 vertical Story clip (.${videoCodec.extension})`
                            : 'Video recording is unsupported in this browser; use Animated GIF.'
                        }
                        className="tactile-btn inline-flex items-center justify-center gap-2 rounded-[2px] border border-[#181715] bg-[#F4F1EA] px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-[#181715] hover:bg-[#FAF9F6] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Video className="h-3.5 w-3.5 text-[#D9381E]" />
                        <span>
                          {activeExport === 'video'
                            ? 'RECORDING STORY…'
                            : videoCodec
                              ? `9:16 STORY (.${videoCodec.extension.toUpperCase()})`
                              : 'VIDEO N/A'}
                        </span>
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-[#6E6A63]">
                    Captured from static uploads. Shoot with your live camera
                    (LIVE toggle ON) to unlock 1.5s Live Burst GIF &amp; 9:16
                    Story Video exports.
                  </p>
                )}

                {/* Progress bar during client-side GIF / Video rendering */}
                {exportProgress && (
                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-[#181715] tabular-nums">
                      <span>{exportProgress.phase}</span>
                      <span>{exportProgress.percent}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[#D6D0C4]">
                      <div
                        className="h-full bg-[#D9381E] transition-all duration-150"
                        style={{ width: `${exportProgress.percent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {exportNotice && (
                <p className="rounded-[2px] border border-[#181715]/20 bg-[#EAE5DA] px-3 py-2 font-mono text-[10px] text-[#181715]">
                  {exportNotice}
                </p>
              )}

              {exportError && (
                <p className="rounded-[2px] border border-[#D9381E]/40 bg-[#D9381E]/10 px-3 py-2 font-mono text-[10px] text-[#B8251E]">
                  {exportError}
                </p>
              )}
            </div>
          </div>

          {/* Sticky Bottom Session Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-[#D6D0C4] bg-[#EAE5DA] px-5 py-3">
            <button
              type="button"
              onClick={onBackToBooth}
              disabled={activeExport !== null}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#D6D0C4] bg-[#F4F1EA] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-40"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>RETAKE SHOT</span>
            </button>

            <button
              type="button"
              onClick={onStartNewSession}
              disabled={activeExport !== null}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#181715] bg-[#F4F1EA] px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#181715] hover:bg-[#181715] hover:text-[#F4F1EA] transition-colors cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="h-3 w-3" />
              <span>START NEW SESSION</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
