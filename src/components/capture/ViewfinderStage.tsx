import {
  Camera,
  FlipHorizontal2,
  Loader2,
  Printer,
  RefreshCw,
  SmilePlus,
  SwitchCamera,
  Upload,
  Users,
} from 'lucide-react';
import { memo, useState } from 'react';
import { FACE_FILTERS } from '../../lib/faceFilterMeta';
import { FILM_FILTERS } from '../../lib/filters';
import { PAPER_FINISHES } from '../../lib/finishes';
import { LAYOUTS } from '../../lib/layouts';
import type {
  CameraStatus,
  DuoConnectionStatus,
  DuoPlacementId,
  DuoSplitMode,
  FaceFilterId,
  FilterId,
  LayoutId,
  PaperFinishId,
} from '../../types/booth';
import { DuoPlacementPicker } from '../DuoPlacementPicker';
import { HoverTip } from '../HoverTip';
import { StudioHintPill } from '../StudioHintPill';
import type { StudioHintDefinition } from '../../lib/hints';
import { FaceArTray } from './FaceArTray';

interface ViewfinderStageProps {
  layoutId: LayoutId;
  finishId: PaperFinishId;
  filterId: FilterId;
  faceFilterId: FaceFilterId;
  faceTrayOpen: boolean;
  cameraStatus: CameraStatus;
  errorMessage: string | null;
  isMirrored: boolean;
  isCapturing: boolean;
  isUploading: boolean;
  isComplete: boolean;
  effectiveCountdown: number | null;
  effectiveSlotIdx: number | null;
  activePoseCue: string | null;
  viewfinderStatus: string | null;
  turnAlertBanner: {
    key: number;
    slotIndex: number;
    kind: 'mine' | 'friend' | 'together';
  } | null;
  fittedViewfinder: { width: number; height: number };
  viewfinderBayRef: React.RefObject<HTMLDivElement | null>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  remoteVideoRef: React.RefObject<HTMLVideoElement | null>;
  faceOverlayCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  isDuoConnected: boolean;
  isDuoHost: boolean;
  isDuoGuest: boolean;
  duoStatus?: DuoConnectionStatus;
  duoSplitMode: DuoSplitMode;
  duoSwapSides: boolean;
  effectiveDuoPlacement: DuoPlacementId;
  isTogetherSplit: boolean;
  isLocalMainTurn: boolean;
  localPanelFirst: boolean;
  activeCaptureHint: StudioHintDefinition | null;
  isTouchDevice: boolean;
  hasSeenAnyHint: boolean;
  muted: boolean;
  onDismissHint: (id: StudioHintDefinition['id']) => void;
  onDismissAllHints: () => void;
  onFilesDropped: (files: FileList | null) => void;
  onRetryCamera: () => void;
  onTriggerUpload: () => void;
  onProceedToPrint: () => void;
  onToggleFaceTray: () => void;
  onSelectFaceFilter: (id: FaceFilterId) => void;
  onToggleMirror: () => void;
  onToggleFacing: () => void;
  onDuoPlacementChange?: (placement: DuoPlacementId) => void;
  onToggleSwapSides?: () => void;
  onOpenDuoModal?: () => void;
}

export const ViewfinderStage = memo(function ViewfinderStage({
  layoutId,
  finishId,
  filterId,
  faceFilterId,
  faceTrayOpen,
  cameraStatus,
  errorMessage,
  isMirrored,
  isCapturing,
  isUploading,
  isComplete,
  effectiveCountdown,
  effectiveSlotIdx,
  activePoseCue,
  viewfinderStatus,
  turnAlertBanner,
  fittedViewfinder,
  viewfinderBayRef,
  videoRef,
  remoteVideoRef,
  faceOverlayCanvasRef,
  isDuoConnected,
  isDuoHost,
  isDuoGuest,
  duoStatus,
  duoSplitMode,
  duoSwapSides,
  effectiveDuoPlacement,
  isTogetherSplit,
  isLocalMainTurn,
  localPanelFirst,
  activeCaptureHint,
  isTouchDevice,
  hasSeenAnyHint,
  muted,
  onDismissHint,
  onDismissAllHints,
  onFilesDropped,
  onRetryCamera,
  onTriggerUpload,
  onProceedToPrint,
  onToggleFaceTray,
  onSelectFaceFilter,
  onToggleMirror,
  onToggleFacing,
  onDuoPlacementChange,
  onToggleSwapSides,
  onOpenDuoModal,
}: ViewfinderStageProps) {
  const layout = LAYOUTS[layoutId];
  const finish = PAPER_FINISHES[finishId];
  const filterPreset = FILM_FILTERS[filterId];
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);

  return (
    <div
      className="flex min-h-[210px] flex-1 flex-col bg-[#161513]"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onFilesDropped(e.dataTransfer.files);
      }}
    >
      {/* Dedicated First-Timer Tip Slot Above the Camera Lens */}
      {activeCaptureHint && (
        <div className="flex flex-shrink-0 justify-center px-3 pt-2.5 sm:px-4 sm:pt-3 lg:px-6">
          <StudioHintPill
            hint={activeCaptureHint}
            isTouchDevice={isTouchDevice}
            tone="darkroom"
            variant="card"
            showHideAll={hasSeenAnyHint}
            muted={muted}
            onDismiss={onDismissHint}
            onDismissAll={onDismissAllHints}
          />
        </div>
      )}

      {/* Unobstructed Camera Frame Stage */}
      <div
        ref={viewfinderBayRef}
        className="relative flex min-h-[168px] flex-1 items-center justify-center p-2.5 pb-1.5 sm:p-4 sm:pb-2 lg:p-6 lg:pb-3"
      >
        <div
          className="relative overflow-hidden border border-[#F4F1EA]/15 bg-[#0E0D0C] transition-[width,height] duration-300 ease-out"
          style={{
            width: `${fittedViewfinder.width}px`,
            height: `${fittedViewfinder.height}px`,
          }}
        >
          <div
            className={`relative flex h-full w-full ${
              isTogetherSplit
                ? duoSplitMode === 'top-bottom'
                  ? 'flex-col'
                  : 'flex-row'
                : ''
            }`}
          >
            {/* Local Camera Panel */}
            <div
              className={
                isTogetherSplit
                  ? `relative overflow-hidden ${
                      duoSplitMode === 'top-bottom'
                        ? 'h-1/2 w-full'
                        : 'h-full w-1/2'
                    } ${localPanelFirst ? 'order-1' : 'order-3'}`
                  : isDuoConnected && !isLocalMainTurn
                    ? 'absolute right-2.5 bottom-2.5 z-10 aspect-[4/3] w-[28%] max-w-[128px] overflow-hidden rounded-lg border border-[#F4F1EA]/45 bg-[#0E0D0C] shadow-md transition-all duration-200'
                    : 'relative h-full w-full overflow-hidden'
              }
            >
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`h-full w-full object-cover transition-opacity duration-200 ${
                  cameraStatus === 'ready' ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  filter: filterPreset.cssFilter,
                  transform: isMirrored ? 'scaleX(-1)' : 'none',
                }}
              />

              <canvas
                ref={faceOverlayCanvasRef}
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-150 ${
                  cameraStatus === 'ready' &&
                  faceFilterId !== 'none' &&
                  (isTogetherSplit || isLocalMainTurn)
                    ? 'opacity-100'
                    : 'opacity-0'
                }`}
                style={{ filter: filterPreset.cssFilter }}
              />

              {isDuoConnected && cameraStatus === 'ready' && (
                <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 rounded-full bg-[#161513]/78 px-2.5 py-0.5 text-[10px] font-medium text-[#F4F1EA]">
                  You
                </span>
              )}
            </div>

            {isTogetherSplit && (
              <div
                aria-hidden="true"
                className={`order-2 flex-shrink-0 bg-[#FAF9F6]/70 ${
                  duoSplitMode === 'top-bottom'
                    ? 'h-[1.5px] w-full'
                    : 'h-full w-[1.5px]'
                }`}
              />
            )}

            {/* Remote Friend Camera Panel */}
            {isDuoConnected && (
              <div
                className={
                  isTogetherSplit
                    ? `relative overflow-hidden bg-[#141311] ${
                        duoSplitMode === 'top-bottom'
                          ? 'h-1/2 w-full'
                          : 'h-full w-1/2'
                      } ${localPanelFirst ? 'order-3' : 'order-1'}`
                    : isLocalMainTurn
                      ? 'absolute right-2.5 bottom-2.5 z-10 aspect-[4/3] w-[28%] max-w-[128px] overflow-hidden rounded-lg border border-[#F4F1EA]/45 bg-[#141311] shadow-md transition-all duration-200'
                      : 'relative h-full w-full overflow-hidden bg-[#141311]'
                }
              >
                <video
                  ref={remoteVideoRef}
                  playsInline
                  muted
                  autoPlay
                  onLoadedData={() => setRemoteVideoReady(true)}
                  onPlaying={() => setRemoteVideoReady(true)}
                  onEmptied={() => setRemoteVideoReady(false)}
                  className={`h-full w-full object-cover transition-opacity duration-300 ${
                    remoteVideoReady ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{ filter: filterPreset.cssFilter }}
                />

                {!remoteVideoReady && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center">
                    <Loader2
                      className="h-4 w-4 animate-spin text-[#A6A096]"
                      strokeWidth={1.75}
                    />
                    <span className="text-xs font-medium text-[#C4BEB4]">
                      Waiting for friend…
                    </span>
                  </div>
                )}

                <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 rounded-full bg-[#161513]/78 px-2.5 py-0.5 text-[10px] font-medium text-[#F4F1EA]">
                  Friend
                </span>
              </div>
            )}
          </div>

          {cameraStatus === 'ready' && filterPreset.previewTint && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-soft-light"
              style={{ backgroundColor: filterPreset.previewTint }}
            />
          )}

          {/* Subtle 1px Corner L-Brackets */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 sm:inset-3.5"
          >
            <span className="absolute top-0 left-0 h-3 w-3 border-t border-l border-[#F4F1EA]/50 sm:h-3.5 sm:w-3.5" />
            <span className="absolute top-0 right-0 h-3 w-3 border-t border-r border-[#F4F1EA]/50 sm:h-3.5 sm:w-3.5" />
            <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-[#F4F1EA]/50 sm:h-3.5 sm:w-3.5" />
            <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-[#F4F1EA]/50 sm:h-3.5 sm:w-3.5" />
          </div>

          {cameraStatus === 'ready' && viewfinderStatus && (
            <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 inline-flex items-center rounded-full bg-[#161513]/80 px-3 py-1 text-xs font-medium text-[#F4F1EA] tabular-nums sm:top-5 sm:left-5">
              <span>{viewfinderStatus}</span>
            </div>
          )}

          {turnAlertBanner && effectiveCountdown === null && (
            <div
              key={turnAlertBanner.key}
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4"
            >
              <div className="animate-turn-spotlight inline-flex items-baseline gap-3 rounded-full border border-[#F4F1EA]/16 bg-[#161513]/88 px-5 py-2.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md sm:px-6 sm:py-3">
                <span className="font-editorial text-[26px] leading-none text-[#FAF9F6] sm:text-[32px]">
                  {turnAlertBanner.kind === 'together'
                    ? 'Both together'
                    : turnAlertBanner.kind === 'mine'
                      ? 'Your turn'
                      : 'Friend’s turn'}
                </span>
                <span
                  aria-hidden="true"
                  className="h-3.5 w-px self-center bg-[#F4F1EA]/20"
                />
                <span className="font-mono text-xs font-medium text-[#C4BEB4] tabular-nums">
                  {String(turnAlertBanner.slotIndex + 1).padStart(2, '0')}/
                  {String(layout.slotCount).padStart(2, '0')}
                </span>
              </div>
            </div>
          )}

          {effectiveCountdown !== null && (
            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#161513]/25">
              <span
                key={`${effectiveSlotIdx}-${effectiveCountdown}`}
                className="animate-countdown-punch font-editorial text-[108px] leading-none text-[#FAF9F6] drop-shadow-[0_4px_16px_rgba(22,21,19,0.7)] sm:text-[148px] tabular-nums"
              >
                {effectiveCountdown}
              </span>
              {activePoseCue && (
                <span className="mt-2 rounded-full bg-[#161513]/75 px-3.5 py-1 text-xs font-medium tracking-wide text-[#F4F1EA]">
                  {activePoseCue}
                </span>
              )}
            </div>
          )}

          {/* Camera Permission / Fallback Overlay */}
          {cameraStatus !== 'ready' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#161513]/95 p-5 text-center text-[#F4F1EA]">
              <Camera
                className="mb-2.5 h-6 w-6 text-[#A6A096]"
                strokeWidth={1.5}
              />
              {isComplete ? (
                <>
                  <p className="font-editorial text-3xl text-[#F4F1EA]">
                    Photos Ready
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#C4BEB4]">
                    Your {finish.label} card is filled. Continue to customize and save.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={onProceedToPrint}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4F1EA] bg-[#F4F1EA] px-5 text-xs font-medium text-[#181715] cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Continue to Print</span>
                    </button>
                    <button
                      type="button"
                      onClick={onTriggerUpload}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4F1EA]/30 px-4 text-xs font-medium text-[#F4F1EA] cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Replace</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-editorial text-2xl text-[#F4F1EA] sm:text-3xl">
                    {cameraStatus === 'requesting'
                      ? 'Connecting Camera…'
                      : 'Camera Unavailable'}
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#C4BEB4]">
                    {cameraStatus === 'requesting'
                      ? 'Approve camera access in your browser, or upload photos from your gallery.'
                      : errorMessage ?? 'Upload photos from your device instead.'}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    {cameraStatus !== 'requesting' && (
                      <button
                        type="button"
                        onClick={onRetryCamera}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4F1EA]/30 px-4 text-xs font-medium text-[#F4F1EA] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Retry</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onTriggerUpload}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4F1EA] bg-[#F4F1EA] px-5 text-xs font-medium text-[#181715] cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Photos</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Darkroom Camera Controls Below Preview */}
      {cameraStatus === 'ready' && (
        <div className="flex flex-shrink-0 flex-col gap-2 px-3 pt-1 pb-2.5 sm:px-5 sm:pb-3">
          {faceTrayOpen && !isCapturing && (
            <FaceArTray
              faceFilterId={faceFilterId}
              muted={muted}
              onSelectFilter={onSelectFaceFilter}
            />
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {isDuoConnected && (
                <DuoPlacementPicker
                  layoutId={layoutId}
                  placement={effectiveDuoPlacement}
                  swap={duoSwapSides}
                  editable={isDuoHost}
                  disabled={isCapturing}
                  muted={muted}
                  onChange={onDuoPlacementChange}
                  onToggleSwap={onToggleSwapSides}
                />
              )}

              {duoStatus === 'disconnected' && onOpenDuoModal && (
                <button
                  type="button"
                  onClick={onOpenDuoModal}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D9381E]/50 bg-[#D9381E]/18 px-3 text-[11px] font-medium text-[#FAF9F6] cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Friend disconnected</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-end gap-1.5">
              <HoverTip
                text={
                  faceFilterId === 'none'
                    ? 'Live Face Filters — appears automatically when a face is detected'
                    : `Face Filter: ${FACE_FILTERS[faceFilterId].label} (tap to change or turn off)`
                }
              >
                <button
                  type="button"
                  onClick={onToggleFaceTray}
                  disabled={isCapturing}
                  aria-label="Toggle live face filters"
                  aria-expanded={faceTrayOpen}
                  className={`relative inline-flex h-9 items-center justify-center gap-1.5 rounded-full border shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 ${
                    faceFilterId !== 'none'
                      ? 'border-[#F4F1EA] bg-[#F4F1EA] px-3 text-[#181715]'
                      : faceTrayOpen
                        ? 'w-9 border-[#F4F1EA]/75 bg-[#262420] text-[#F4F1EA]'
                        : 'w-9 border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA] hover:border-[#F4F1EA]/55'
                  }`}
                >
                  <SmilePlus
                    className="h-4 w-4 flex-shrink-0"
                    strokeWidth={1.75}
                  />
                  {faceFilterId !== 'none' && (
                    <span className="text-[11px] font-medium leading-none">
                      {FACE_FILTERS[faceFilterId].label}
                    </span>
                  )}
                </button>
              </HoverTip>

              <HoverTip
                text={
                  isMirrored
                    ? 'Mirror is on (selfie view applied to preview & print)'
                    : 'Mirror is off (true un-flipped camera view)'
                }
              >
                <button
                  type="button"
                  onClick={onToggleMirror}
                  disabled={isCapturing}
                  aria-label={`Mirror camera (${isMirrored ? 'on' : 'off'})`}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 ${
                    isMirrored
                      ? 'border-[#F4F1EA]/60 bg-[#262420] text-[#F4F1EA]'
                      : 'border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA]/55 hover:text-[#F4F1EA]'
                  }`}
                >
                  <FlipHorizontal2 className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </HoverTip>

              <HoverTip text="Switch between front and rear camera">
                <button
                  type="button"
                  onClick={onToggleFacing}
                  disabled={isCapturing}
                  aria-label="Flip front and rear camera"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,colors] duration-150 hover:border-[#F4F1EA]/55 active:scale-[0.97] cursor-pointer disabled:opacity-40"
                >
                  <SwitchCamera className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </HoverTip>

              {!isDuoGuest && (
                <HoverTip text="Upload existing photos from your device instead of shooting">
                  <button
                    type="button"
                    onClick={onTriggerUpload}
                    disabled={isCapturing || isUploading}
                    aria-label="Upload photos from device"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F4F1EA]/18 bg-[#201E1B] text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,colors] duration-150 hover:border-[#F4F1EA]/55 active:scale-[0.97] cursor-pointer disabled:opacity-40"
                  >
                    <Upload className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </HoverTip>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
