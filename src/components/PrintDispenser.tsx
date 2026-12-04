import {
  Check,
  Download,
  Film,
  Flower2,
  Leaf,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Snowflake,
  Sun,
  Video,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { computeFittedSize, useMeasuredSize } from '../hooks/useMeasuredSize';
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
import {
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
  type SeasonalMotif,
} from '../lib/finishes';
import { LAYOUTS } from '../lib/layouts';
import { playDispenserFeed } from '../lib/sound';
import { renderStripToCanvas, type StripFrameInput } from '../lib/stripRenderer';
import type {
  CapturedShot,
  CustomizationOptions,
  LayoutId,
  StampId,
} from '../types/booth';
import { HoverTip } from './HoverTip';
import { StudioHeader } from './StudioHeader';

interface PrintDispenserProps {
  layoutId: LayoutId;
  shots: (CapturedShot | null)[];
  options: CustomizationOptions;
  onChangeOptions: (patch: Partial<CustomizationOptions>) => void;
  muted: boolean;
  onToggleMute: () => void;
  onBackToCard: () => void;
  onBackToBooth: () => void;
  onStartNewSession: () => void;
}

type MobileDeskTab = 'card' | 'film' | 'detail' | 'save';

const STAMP_ITEMS: { id: StampId; label: string; tip: string }[] = [
  { id: 'tape', label: 'Tape', tip: 'Translucent matte masking tape pinned along the top edge' },
  { id: 'star', label: 'Star', tip: 'Minimalist four-point ink star on the footer margin' },
  { id: 'heart', label: 'Heart', tip: 'Fine editorial heart outline tucked near the footer' },
  { id: 'sparkle', label: 'Sparkle', tip: 'Delicate twin geometric sparkles in the top corner' },
  { id: 'approved', label: 'Approved', tip: 'Tilted vermilion rubber-ink studio approval stamp' },
];

interface DecodedPreviewStore {
  stills: (DecodedImage | null)[];
  bursts: DecodedImage[][];
  maxSteps: number;
}

function SeasonalIcon({ motif }: { motif: SeasonalMotif }) {
  if (motif === 'christmas') return <Snowflake className="h-3 w-3" />;
  if (motif === 'autumn') return <Leaf className="h-3 w-3" />;
  if (motif === 'spring') return <Flower2 className="h-3 w-3" />;
  return <Sun className="h-3 w-3" />;
}

export function PrintDispenser({
  layoutId,
  shots,
  options,
  onChangeOptions,
  muted,
  onToggleMute,
  onBackToCard,
  onBackToBooth,
  onStartNewSession,
}: PrintDispenserProps) {
  const layout = LAYOUTS[layoutId];
  const liveAvailable = useMemo(() => hasLiveBurstFrames(shots), [shots]);
  const videoCodec = useMemo(() => getSupportedVideoMimeType(), []);
  const nativeShareAvailable = useMemo(() => canNativeShareFiles(), []);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const printTrayRef = useRef<HTMLDivElement | null>(null);
  const decodedRef = useRef<DecodedPreviewStore | null>(null);

  const traySize = useMeasuredSize(printTrayRef, { width: 320, height: 320 });
  const fittedPrint = computeFittedSize(
    traySize.width,
    traySize.height,
    layout.canvasWidth,
    layout.canvasHeight,
    12,
  );

  const [mobileTab, setMobileTab] = useState<MobileDeskTab>('card');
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

  useEffect(() => {
    playDispenserFeed(muted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    setExportProgress({ phase: 'Rendering PNG', percent: 55 });

    try {
      const blob = await exportHighResPng(shots, layoutId, options);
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
  };

  const handleSharePng = async () => {
    if (activeExport) return;
    setActiveExport('png');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Preparing Share', percent: 60 });

    try {
      const blob = await exportHighResPng(shots, layoutId, options);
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
  };

  const handleDownloadGif = async () => {
    if (activeExport || !liveAvailable) return;
    setActiveExport('gif');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Developing GIF', percent: 6 });

    try {
      const blob = await exportAnimatedGif(
        shots,
        layoutId,
        options,
        (progress) => setExportProgress(progress),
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
  };

  const handleDownloadStoryVideo = async () => {
    if (activeExport || !liveAvailable || !videoCodec) return;
    setActiveExport('video');
    setExportError(null);
    setExportNotice(null);
    setExportProgress({ phase: 'Recording Story', percent: 6 });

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
  };

  const renderPaperSwatches = () => (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#57534C]">
          Seasonal Editions
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {SEASONAL_FINISH_ORDER.map((id) => {
            const preset = PAPER_FINISHES[id];
            const active = options.finish === id;
            return (
              <HoverTip
                key={id}
                text={`${preset.label} — ${preset.tagline}`}
                className="flex w-full"
              >
                <button
                  type="button"
                  onClick={() => onChangeOptions({ finish: id })}
                  className={`flex min-h-[40px] w-full items-center gap-2 rounded-full border px-3 py-1.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#181715] bg-[#EAE5DA] shadow-[0_1.5px_0_#181715]'
                      : 'border-[#D6D0C4] bg-[#F4F1EA] hover:border-[#181715]'
                  }`}
                >
                  <span
                    className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/20"
                    style={{
                      backgroundColor: preset.paperHex,
                      color: preset.accentHex,
                    }}
                  >
                    {preset.seasonalMotif && (
                      <SeasonalIcon motif={preset.seasonalMotif} />
                    )}
                  </span>
                  <span className="truncate text-xs font-medium text-[#181715]">
                    {preset.shortLabel}
                  </span>
                </button>
              </HoverTip>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#57534C]">
          Studio Classics
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {STUDIO_FINISH_ORDER.map((id) => {
            const preset = PAPER_FINISHES[id];
            const active = options.finish === id;
            return (
              <HoverTip
                key={id}
                text={`${preset.label} — ${preset.tagline}`}
                className="flex w-full"
              >
                <button
                  type="button"
                  onClick={() => onChangeOptions({ finish: id })}
                  className={`flex min-h-[40px] w-full items-center gap-2 rounded-full border px-3 py-1.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#181715] bg-[#EAE5DA] shadow-[0_1.5px_0_#181715]'
                      : 'border-[#D6D0C4] bg-[#F4F1EA] hover:border-[#181715]'
                  }`}
                >
                  <span
                    className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/25"
                    style={{ backgroundColor: preset.paperHex }}
                  >
                    {preset.hasSprockets && (
                      <span className="h-2 w-0.5 bg-[#121410]" />
                    )}
                  </span>
                  <span className="truncate text-xs font-medium text-[#181715]">
                    {preset.shortLabel}
                  </span>
                </button>
              </HoverTip>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderFilmAndTexture = () => (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {FILTER_ORDER.map((id) => {
          const preset = FILM_FILTERS[id];
          const active = options.filter === id;
          return (
            <HoverTip key={id} text={preset.description}>
              <button
                type="button"
                onClick={() => onChangeOptions({ filter: id })}
                className={`min-h-[36px] rounded-full border px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] hover:border-[#181715]'
                }`}
              >
                {preset.label}
              </button>
            </HoverTip>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <HoverTip text="Adds fine 35mm analog grain across every photo frame">
          <button
            type="button"
            onClick={() => onChangeOptions({ filmGrain: !options.filmGrain })}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
              options.filmGrain
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#57534C]'
            }`}
          >
            {options.filmGrain && <Check className="h-3.5 w-3.5" />}
            <span>Film Grain</span>
          </button>
        </HoverTip>

        <HoverTip text="Adds subtle scanned negative specks and hairline dust">
          <button
            type="button"
            onClick={() => onChangeOptions({ lightDust: !options.lightDust })}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
              options.lightDust
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#57534C]'
            }`}
          >
            {options.lightDust && <Check className="h-3.5 w-3.5" />}
            <span>Light Dust</span>
          </button>
        </HoverTip>
      </div>
    </div>
  );

  const renderDetailsAndStamps = () => (
    <div className="space-y-3">
      <input
        id="koma-caption-input"
        type="text"
        maxLength={28}
        value={options.caption}
        onChange={(e) => onChangeOptions({ caption: e.target.value })}
        placeholder="Add footer note (e.g. NAGCARLAN · 2026)"
        aria-label="Footer note"
        className="w-full rounded-full border border-[#D6D0C4] bg-[#FAF9F6] px-4 py-2.5 text-sm text-[#181715] placeholder:text-[#57534C]/65 focus:border-[#181715] focus:outline-none"
      />

      <div className="flex flex-wrap items-center gap-1.5">
        <HoverTip text="Include today's analog date stamp on your photocard">
          <button
            type="button"
            onClick={() =>
              onChangeOptions({ showDateStamp: !options.showDateStamp })
            }
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
              options.showDateStamp
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#57534C]'
            }`}
          >
            {options.showDateStamp && <Check className="h-3.5 w-3.5" />}
            <span>Date Stamp</span>
          </button>
        </HoverTip>

        {options.showDateStamp && (
          <div className="inline-flex items-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-0.5">
            <HoverTip text="Classic 90s quartz orange-red date burned onto the last photo">
              <button
                type="button"
                onClick={() => onChangeOptions({ dateStyle: 'quartz' })}
                className={`min-h-[30px] rounded-full px-3 text-xs font-medium cursor-pointer ${
                  options.dateStyle === 'quartz'
                    ? 'bg-[#D9381E] text-[#FAF9F6]'
                    : 'text-[#57534C]'
                }`}
              >
                Orange
              </button>
            </HoverTip>
            <HoverTip text="Clean muted monospace date printed in the card footer">
              <button
                type="button"
                onClick={() => onChangeOptions({ dateStyle: 'mono' })}
                className={`min-h-[30px] rounded-full px-3 text-xs font-medium cursor-pointer ${
                  options.dateStyle === 'mono'
                    ? 'bg-[#181715] text-[#F4F1EA]'
                    : 'text-[#57534C]'
                }`}
              >
                Mono
              </button>
            </HoverTip>
          </div>
        )}

        <HoverTip text="Print film-roll frame codes (01A–04A) below each shot">
          <button
            type="button"
            onClick={() =>
              onChangeOptions({ showFrameNumbers: !options.showFrameNumbers })
            }
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
              options.showFrameNumbers
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#D6D0C4] bg-[#EAE5DA] text-[#57534C]'
            }`}
          >
            {options.showFrameNumbers && <Check className="h-3.5 w-3.5" />}
            <span>Frame Numbers</span>
          </button>
        </HoverTip>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {STAMP_ITEMS.map((item) => {
          const selected = options.stamps.includes(item.id);
          return (
            <HoverTip key={item.id} text={item.tip}>
              <button
                type="button"
                onClick={() => toggleStamp(item.id)}
                className={`min-h-[34px] rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#181715] bg-[#EAE5DA] text-[#181715] shadow-[0_1.5px_0_#181715]'
                    : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#57534C] hover:border-[#181715] hover:text-[#181715]'
                }`}
              >
                {item.label}
              </button>
            </HoverTip>
          );
        })}
      </div>
    </div>
  );

  const renderExportActions = () => (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <HoverTip
          text={`Save full print-resolution PNG (${layout.canvasWidth}×${layout.canvasHeight}px)`}
          className="flex flex-1"
        >
          <button
            type="button"
            onClick={() => void handleDownloadPng()}
            disabled={activeExport !== null}
            className="tactile-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>
              {activeExport === 'png' ? 'Rendering PNG…' : 'Download PNG'}
            </span>
          </button>
        </HoverTip>

        {nativeShareAvailable && (
          <HoverTip text="Open your device share sheet or save straight to Photos">
            <button
              type="button"
              onClick={() => void handleSharePng()}
              disabled={activeExport !== null}
              aria-label="Share print"
              className="tactile-btn inline-flex min-h-[46px] w-12 items-center justify-center rounded-full border border-[#181715] bg-[#F4F1EA] text-[#181715] hover:bg-[#EAE5DA] cursor-pointer disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </HoverTip>
        )}
      </div>

      {liveAvailable && (
        <div className="grid grid-cols-2 gap-2">
          <HoverTip
            text="Export a looping animated GIF combining each shot's 1.5s Live Burst"
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => void handleDownloadGif()}
              disabled={activeExport !== null}
              className="tactile-btn inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-[#181715] bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] hover:bg-[#FAF9F6] cursor-pointer disabled:opacity-50"
            >
              <Film className="h-4 w-4 text-[#D9381E]" />
              <span>{activeExport === 'gif' ? 'Developing…' : 'Live GIF'}</span>
            </button>
          </HoverTip>

          <HoverTip
            text={
              videoCodec
                ? 'Export a 9:16 vertical video clip ready for Instagram & TikTok Stories'
                : 'Video recording is unavailable in this browser—use Live GIF instead'
            }
            className="flex w-full"
          >
            <button
              type="button"
              onClick={() => void handleDownloadStoryVideo()}
              disabled={activeExport !== null || !videoCodec}
              className="tactile-btn inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-[#181715] bg-[#F4F1EA] px-4 text-xs font-medium text-[#181715] hover:bg-[#FAF9F6] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Video className="h-4 w-4 text-[#D9381E]" />
              <span>
                {activeExport === 'video' ? 'Recording…' : '9:16 Story'}
              </span>
            </button>
          </HoverTip>
        </div>
      )}

      {exportProgress && (
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#181715] tabular-nums">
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

      {(exportNotice || exportError) && (
        <p
          className={`text-xs font-medium ${
            exportError ? 'text-[#B8251E]' : 'text-[#57534C]'
          }`}
        >
          {exportError ?? exportNotice}
        </p>
      )}
    </div>
  );

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F4F1EA] text-[#181715]">
      <StudioHeader
        activeStep="dispenser"
        canAccessPrint
        disabled={activeExport !== null}
        muted={muted}
        onToggleMute={onToggleMute}
        onGoHome={onStartNewSession}
        onSelectStep={(step) => {
          if (step === 'select-card') onBackToCard();
          if (step === 'capture') onBackToBooth();
        }}
      />

      {/* Main Split: Guaranteed-Visible Pinned Preview + Clean Customization Desk */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* PINNED PREVIEW STAGE (ResizeObserver-fitted so mobile preview is ALWAYS visible) */}
        <section className="relative flex min-h-[250px] flex-1 flex-col items-center bg-[#EAE5DA]/80 px-4 pt-3 pb-3 sm:pt-5 sm:pb-5 lg:w-[50%] lg:px-10 lg:pt-7 lg:pb-7">
          {/* Sleek Hardware Photo Dispenser Slot */}
          <div className="w-full max-w-[260px] flex-shrink-0 sm:max-w-[320px]">
            <div className="rounded-[3px] border border-[#181715] bg-[#161513] px-3.5 pt-2 pb-2.5 shadow-[0_2px_0_#0A0908]">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#C4BEB4]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D9381E]" />
                <span>Photo Dispenser</span>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-[1px] bg-[#080706]" />
            </div>
          </div>

          {/* Explicit Pixel-Sized Print Canvas Tray */}
          <div
            ref={printTrayRef}
            className="relative -mt-1 flex min-h-[200px] w-full flex-1 items-center justify-center overflow-hidden px-3 pt-2 pb-2"
          >
            <div className="animate-dispense-strip flex items-center justify-center">
              <canvas
                ref={previewCanvasRef}
                className="strip-paper-lift block rounded-[2px] bg-[#FAF9F6]"
                style={{
                  width: `${fittedPrint.width}px`,
                  height: `${fittedPrint.height}px`,
                }}
              />
            </div>
          </div>

          {liveAvailable && (
            <button
              type="button"
              onClick={() => setPlayLive((p) => !p)}
              className={`absolute right-3 bottom-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer sm:right-5 sm:bottom-5 ${
                playLive
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#D6D0C4] bg-[#F4F1EA] text-[#181715]'
              }`}
            >
              {playLive ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-[#D9381E] animate-rec-pulse" />
                  <Pause className="h-3.5 w-3.5" />
                  <span>Live</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Still</span>
                </>
              )}
            </button>
          )}
        </section>

        {/* MOBILE: Compact Readable 4-Tab Customization & Export Tray (< lg) */}
        <section className="flex flex-shrink-0 flex-col border-t border-[#D6D0C4] bg-[#F4F1EA] lg:hidden">
          <div className="grid grid-cols-4 border-b border-[#D6D0C4]">
            {(
              [
                { id: 'card', label: 'Card' },
                { id: 'film', label: 'Film' },
                { id: 'detail', label: 'Details' },
                { id: 'save', label: 'Save' },
              ] as const
            ).map((tab) => {
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileTab(tab.id)}
                  className={`min-h-[44px] text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-b-2 border-[#181715] text-[#181715]'
                      : 'text-[#57534C]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="h-[192px] overflow-y-auto px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] koma-scroll">
            {mobileTab === 'card' && renderPaperSwatches()}
            {mobileTab === 'film' && renderFilmAndTexture()}
            {mobileTab === 'detail' && renderDetailsAndStamps()}
            {mobileTab === 'save' && (
              <div className="space-y-3">
                {renderExportActions()}
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={onStartNewSession}
                    disabled={activeExport !== null}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534C] underline hover:text-[#181715] cursor-pointer disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Start New Session</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* DESKTOP: Spacious Readable Print Customization Desk (lg+) */}
        <aside className="hidden w-[50%] flex-col border-l border-[#D6D0C4] bg-[#F4F1EA] lg:flex lg:min-h-0">
          <div className="flex-1 space-y-6 overflow-y-auto px-8 py-6 koma-scroll">
            <div>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#57534C]">
                Photocard Design
              </h2>
              {renderPaperSwatches()}
            </div>

            <div>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#57534C]">
                Film Stock &amp; Texture
              </h2>
              {renderFilmAndTexture()}
            </div>

            <div>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#57534C]">
                Caption, Date &amp; Stamps
              </h2>
              {renderDetailsAndStamps()}
            </div>
          </div>

          <div className="border-t border-[#D6D0C4] bg-[#EAE5DA] px-8 py-4">
            {renderExportActions()}

            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={onStartNewSession}
                disabled={activeExport !== null}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534C] transition-colors hover:text-[#181715] cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Start New Session</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
