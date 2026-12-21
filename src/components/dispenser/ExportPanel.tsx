import { Download, Printer, RotateCcw, Share2, Video } from 'lucide-react';
import { memo } from 'react';
import type { ExportProgress } from '../../lib/animatedExporter';
import { PAPER_FINISHES } from '../../lib/finishes';
import { LAYOUTS } from '../../lib/layouts';
import { playToggleClick } from '../../lib/sound';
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
  muted,
  onDownloadPng,
  onPrintCard,
  onSharePng,
  onDownloadGif,
  onDownloadStoryVideo,
  onStartNewSession,
}: ExportPanelProps) {
  const layout = LAYOUTS[layoutId];

  return (
    <div className="space-y-2.5">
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
            className="tactile-btn flex min-h-[46px] w-full items-center justify-between gap-2 rounded-full border border-[#181715] bg-[#181715] px-4 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-50 sm:px-5"
          >
            <span className="inline-flex items-center gap-2">
              <Download className="h-4 w-4 flex-shrink-0" />
              <span>
                {activeExport === 'png' ? 'Rendering PNG…' : 'Download PNG'}
              </span>
            </span>
            <span className="hidden rounded-full bg-[#F4F1EA]/14 px-2 py-0.5 font-mono text-[10px] font-normal tracking-wider text-[#F4F1EA]/85 tabular-nums sm:inline">
              {canvasWidth}×{canvasHeight}
            </span>
          </button>
        </HoverTip>

        <HoverTip text="Send this photocard directly to your printer (or Save as PDF)">
          <button
            type="button"
            onClick={onPrintCard}
            disabled={activeExport !== null}
            aria-label="Print photocard"
            className="tactile-btn inline-flex h-[46px] flex-shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#FAF9F6] px-4 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
          >
            <Printer className="h-4 w-4 flex-shrink-0" />
            <span>{activeExport === 'print' ? 'Preparing…' : 'Print'}</span>
          </button>
        </HoverTip>

        {nativeShareAvailable && (
          <HoverTip text="Open your device share sheet or save straight to Photos">
            <button
              type="button"
              onClick={onSharePng}
              disabled={activeExport !== null}
              aria-label="Share print"
              className="tactile-btn inline-flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#FAF9F6] text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </HoverTip>
        )}
      </div>

      {/* Motion Export Cards (Live GIF + 9:16 Story) */}
      {liveAvailable && (
        <div className="grid grid-cols-2 gap-2">
          <HoverTip
            text="Export a looping animated GIF combining each shot's 1.5s Live Burst"
            className="flex w-full"
          >
            <button
              type="button"
              onClick={onDownloadGif}
              disabled={activeExport !== null}
              className="tactile-btn flex min-h-[50px] w-full items-center gap-2.5 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2 text-left text-[#181715] hover:border-[#181715] cursor-pointer disabled:opacity-50"
            >
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#EAE5DA] text-[#D9381E]">
                <LivePhotoIcon active className="h-4.5 w-4.5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium text-[#181715]">
                  {activeExport === 'gif' ? 'Developing…' : 'Live GIF'}
                </span>
                <span className="block truncate text-[10.5px] text-[#57534C]">
                  Looping motion
                </span>
              </span>
            </button>
          </HoverTip>

          <HoverTip
            text={
              hasVideoCodec
                ? 'Export a 9:16 vertical video clip ready for Instagram & TikTok Stories'
                : 'Video recording is unavailable in this browser—use Live GIF instead'
            }
            className="flex w-full"
          >
            <button
              type="button"
              onClick={onDownloadStoryVideo}
              disabled={activeExport !== null || !hasVideoCodec}
              className="tactile-btn flex min-h-[50px] w-full items-center gap-2.5 rounded-2xl border border-[#D6D0C4] bg-[#FAF9F6] px-3.5 py-2 text-left text-[#181715] hover:border-[#181715] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#EAE5DA] text-[#D9381E]">
                <Video className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium text-[#181715]">
                  {activeExport === 'video' ? 'Recording…' : '9:16 Story'}
                </span>
                <span className="block truncate text-[10.5px] text-[#57534C]">
                  Reels &amp; TikTok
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

      {/* Clean Session Footer Bar (visually separated from primary Save/Export actions) */}
      <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#181715]/10 pt-3">
        <span className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#57534C]">
          {layout.shortLabel} — {PAPER_FINISHES[finish].shortLabel}
        </span>
        <button
          type="button"
          onClick={() => {
            playToggleClick(muted);
            onStartNewSession();
          }}
          disabled={activeExport !== null}
          className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-[#181715]/15 bg-[#F4F1EA] px-3.5 py-1.5 text-xs font-medium text-[#181715] transition-[transform,colors] duration-150 hover:border-[#181715] active:scale-[0.97] cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Start new session</span>
        </button>
      </div>
    </div>
  );
});
