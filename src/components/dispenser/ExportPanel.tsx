import { Download, Loader2, Printer, RotateCcw, Share2, Video } from 'lucide-react';
import { memo } from 'react';
import type { ExportProgress } from '../../lib/animatedExporter';
import { PAPER_FINISHES } from '../../lib/finishes';
import { LAYOUTS } from '../../lib/layouts';
import type { LayoutId, PaperFinishId } from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { LivePhotoIcon } from '../LivePhotoIcon';

interface ExportPanelProps {
  layoutId: LayoutId;
  finish: PaperFinishId;
  canvasWidth: number;
  canvasHeight: number;
  liveAvailable: boolean;
  hasVideoCodec: boolean;
  nativeShareAvailable: boolean;
  activeExport: 'png' | 'print' | 'gif' | 'video' | null;
  exportProgress: ExportProgress | null;
  exportNotice: string | null;
  exportError: string | null;
  muted: boolean;
  onDownloadPng: () => void;
  onPrintCard: () => void;
  onSharePng: () => void;
  onDownloadGif: () => void;
  onDownloadStoryVideo: () => void;
  onStartNewSession: () => void;
}

export const ExportPanel = memo(function ExportPanel({
  layoutId,
  finish,
  canvasWidth,
  canvasHeight,
  liveAvailable,
  hasVideoCodec,
  nativeShareAvailable,
  activeExport,
  exportProgress,
  exportNotice,
  exportError,
  onDownloadPng,
  onPrintCard,
  onSharePng,
  onDownloadGif,
  onDownloadStoryVideo,
  onStartNewSession,
}: ExportPanelProps) {
  const layout = LAYOUTS[layoutId];

  return (
    <div className="space-y-2">
      {/* Primary Print PNG Export + Direct Printer + Native Share */}
      <div className="flex items-center gap-2">
        <HoverTip
          text={`Save full print-resolution PNG (${canvasWidth}×${canvasHeight}px)`}
          className="flex flex-1"
        >
          <button
            type="button"
            onClick={onDownloadPng}
            disabled={activeExport !== null}
            aria-busy={activeExport === 'png'}
            className="tactile-btn inline-flex h-11 w-full items-center justify-center rounded-full border border-[#181715] bg-[#181715] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-50"
          >
            <span className="grid grid-cols-1 grid-rows-1 place-items-center">
              <span
                className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-2 ${
                  activeExport === 'png' ? 'is-inactive' : 'is-active'
                }`}
              >
                <Download className="h-4 w-4" strokeWidth={1.75} />
                <span>Download PNG</span>
              </span>
              <span
                className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-2 ${
                  activeExport === 'png' ? 'is-active' : 'is-inactive'
                }`}
              >
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                <span>Rendering…</span>
              </span>
            </span>
          </button>
        </HoverTip>

        <HoverTip text="Send this photocard directly to your printer (or Save as PDF)">
          <button
            type="button"
            onClick={onPrintCard}
            disabled={activeExport !== null}
            aria-busy={activeExport === 'print'}
            aria-label="Print photocard"
            className="tactile-btn inline-flex h-11 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/14 bg-[#FAF9F6] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
          >
            <span className="grid grid-cols-1 grid-rows-1 place-items-center">
              <span
                className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                  activeExport === 'print' ? 'is-inactive' : 'is-active'
                }`}
              >
                <Printer className="h-4 w-4" strokeWidth={1.75} />
                <span>Print</span>
              </span>
              <span
                className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center justify-center ${
                  activeExport === 'print' ? 'is-active' : 'is-inactive'
                }`}
              >
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              </span>
            </span>
          </button>
        </HoverTip>

        {nativeShareAvailable && (
          <HoverTip text="Open your device share sheet or save straight to Photos">
            <button
              type="button"
              onClick={onSharePng}
              disabled={activeExport !== null}
              aria-label="Share print"
              className="tactile-btn inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/14 bg-[#FAF9F6] text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </HoverTip>
        )}
      </div>

      {/* Motion Export Pills (Live GIF + 9:16 Story) */}
      {liveAvailable && (
        <div className="grid grid-cols-2 gap-2">
          <HoverTip
            text="Export a looping animated GIF from your Live Photo bursts"
            className="flex w-full"
          >
            <button
              type="button"
              onClick={onDownloadGif}
              disabled={activeExport !== null}
              aria-busy={activeExport === 'gif'}
              className="tactile-btn inline-flex h-10 w-full items-center justify-center rounded-full border border-[#181715]/14 bg-[#FAF9F6] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
            >
              <span className="grid grid-cols-1 grid-rows-1 place-items-center">
                <span
                  className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-2 ${
                    activeExport === 'gif' ? 'is-inactive' : 'is-active'
                  }`}
                >
                  <LivePhotoIcon active className="h-4 w-4" />
                  <span>Live GIF</span>
                </span>
                <span
                  className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                    activeExport === 'gif' ? 'is-active' : 'is-inactive'
                  }`}
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                  <span>Developing…</span>
                </span>
              </span>
            </button>
          </HoverTip>

          <HoverTip
            text={
              hasVideoCodec
                ? 'Export a 9:16 vertical video clip for Reels & TikTok Stories'
                : 'Video recording is unavailable in this browser—use Live GIF instead'
            }
            className="flex w-full"
          >
            <button
              type="button"
              onClick={onDownloadStoryVideo}
              disabled={activeExport !== null || !hasVideoCodec}
              aria-busy={activeExport === 'video'}
              className="tactile-btn inline-flex h-10 w-full items-center justify-center rounded-full border border-[#181715]/14 bg-[#FAF9F6] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="grid grid-cols-1 grid-rows-1 place-items-center">
                <span
                  className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-2 ${
                    activeExport === 'video' ? 'is-inactive' : 'is-active'
                  }`}
                >
                  <Video className="h-4 w-4" strokeWidth={1.75} />
                  <span>9:16 Story</span>
                </span>
                <span
                  className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                    activeExport === 'video' ? 'is-active' : 'is-inactive'
                  }`}
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                  <span>Recording…</span>
                </span>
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
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#D6D0C4]">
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
            exportError ? 'text-[#B52D18]' : 'text-[#57534C]'
          }`}
        >
          {exportError ?? exportNotice}
        </p>
      )}

      {/* Clean Session Footer Bar */}
      <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#181715]/10 pt-2.5">
        <span className="hidden truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#57534C] sm:inline">
          {layout.shortLabel} — {PAPER_FINISHES[finish].shortLabel}
        </span>
        <button
          type="button"
          onClick={onStartNewSession}
          disabled={activeExport !== null}
          className="tactile-btn inline-flex h-10 w-full flex-shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#181715]/14 bg-[#FAF9F6] px-3.5 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-40 sm:h-9 sm:w-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Start new session</span>
        </button>
      </div>
    </div>
  );
});
