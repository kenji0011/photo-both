import { ChevronLeft, ChevronRight } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { FILM_FILTERS, FILTER_ORDER } from '../../lib/filters';
import type { CameraStatus, FilterId } from '../../types/booth';
import { HoverTip } from '../HoverTip';

export const FILTER_THUMB_LABELS: Record<FilterId, string> = {
  raw: 'Raw',
  'ilford-bw': 'Ilford B&W',
  'kodak-gold': 'Kodak Gold',
  'seoul-soft': 'Seoul Soft',
  'kodak-portra': 'Portra 400',
  'tokyo-mint': 'Tokyo Mint',
  'cam-1998': '1998 Cam',
  'fuji-pro': 'Fuji Pro',
  'cinestill-800t': 'CineStill',
  'velvia-vivid': 'Velvia 50',
  'peach-milk': 'Peach Milk',
  'amber-sunset': 'Golden',
  'sepia-noir': 'Sepia Noir',
  'tri-x-noir': 'Tri-X Noir',
  'y2k-digicam': 'Y2K Digi',
};

const THUMB_CANVAS_SIZE = 96;
const LIVE_PREVIEW_INTERVAL_MS = 85; // ~12fps: silky thumbnail preview at negligible GPU cost

interface FilmFilterCarouselProps {
  variant: 'desktop' | 'mobile';
  filterId: FilterId;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  cameraStatus: CameraStatus;
  isMirrored: boolean;
  isCapturing: boolean;
  isDark: boolean;
  active?: boolean;
  onFilterChange: (filterId: FilterId) => void;
  onMarkFilmLiveSeen?: () => void;
}

/**
 * Live-thumbnail camera film filter carousel (desktop & mobile):
 * paints a single 96×96 center-cropped webcam frame at ~12fps into tiny GPU-blitted
 * rounded-square previews with each film stock's live CSS filter + preview tint,
 * falling back cleanly to a graded portrait preview before the camera connects.
 */
export const FilmFilterCarousel = memo(function FilmFilterCarousel({
  variant,
  filterId,
  videoRef,
  cameraStatus,
  isMirrored,
  isCapturing,
  isDark,
  active = true,
  onFilterChange,
  onMarkFilmLiveSeen,
}: FilmFilterCarouselProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const canvasRefs = useRef<Partial<Record<FilterId, HTMLCanvasElement | null>>>(
    {},
  );
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    dragged: false,
  });

  const [edges, setEdges] = useState({ left: false, right: false });
  const [hasLiveFrame, setHasLiveFrame] = useState(false);

  const syncScrollEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    syncScrollEdges();

    const onWheel = (e: WheelEvent) => {
      if (variant !== 'desktop') return;
      if (el.scrollWidth <= el.clientWidth + 1) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncScrollEdges)
        : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('wheel', onWheel);
      ro?.disconnect();
    };
  }, [syncScrollEdges, variant]);

  // Reset live frame flag if camera drops offline
  useEffect(() => {
    if (cameraStatus !== 'ready') {
      setHasLiveFrame(false);
    }
  }, [cameraStatus]);

  // Shared 12fps GPU-blitted live thumbnail painter (paused when collapsed, capturing, or hidden)
  useEffect(() => {
    if (!active || cameraStatus !== 'ready' || isCapturing) return;

    let rafId = 0;
    let lastPaint = 0;
    let paintedOnce = false;

    const paintLoop = (now: number) => {
      rafId = window.requestAnimationFrame(paintLoop);
      if (document.hidden || now - lastPaint < LIVE_PREVIEW_INTERVAL_MS) return;

      const video = videoRef.current;
      if (
        !video ||
        video.readyState < 2 ||
        video.videoWidth <= 0 ||
        video.videoHeight <= 0
      ) {
        return;
      }

      lastPaint = now;

      let scratch = scratchCanvasRef.current;
      if (!scratch) {
        scratch = document.createElement('canvas');
        scratch.width = THUMB_CANVAS_SIZE;
        scratch.height = THUMB_CANVAS_SIZE;
        scratchCanvasRef.current = scratch;
      }

      const sctx = scratch.getContext('2d', { alpha: false });
      if (!sctx) return;

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const side = Math.min(vw, vh);
      const sx = (vw - side) / 2;
      const sy = (vh - side) / 2;

      sctx.save();
      if (isMirrored) {
        sctx.translate(THUMB_CANVAS_SIZE, 0);
        sctx.scale(-1, 1);
      }
      sctx.drawImage(
        video,
        sx,
        sy,
        side,
        side,
        0,
        0,
        THUMB_CANVAS_SIZE,
        THUMB_CANVAS_SIZE,
      );
      sctx.restore();

      for (const id of FILTER_ORDER) {
        const target = canvasRefs.current[id];
        if (!target) continue;
        const ctx = target.getContext('2d', { alpha: false });
        if (ctx) {
          ctx.drawImage(scratch, 0, 0);
        }
      }

      if (!paintedOnce) {
        paintedOnce = true;
        setHasLiveFrame(true);
      }
    };

    rafId = window.requestAnimationFrame(paintLoop);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [active, cameraStatus, isCapturing, isMirrored, videoRef]);

  const maskStyle =
    edges.left && edges.right
      ? {
          maskImage:
            'linear-gradient(90deg, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
        }
      : edges.right
        ? {
            maskImage:
              'linear-gradient(90deg, black 0%, black calc(100% - 24px), transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(90deg, black 0%, black calc(100% - 24px), transparent 100%)',
          }
        : edges.left
          ? {
              maskImage:
                'linear-gradient(90deg, transparent 0%, black 24px, black 100%)',
              WebkitMaskImage:
                'linear-gradient(90deg, transparent 0%, black 24px, black 100%)',
            }
          : undefined;

  const isDesktop = variant === 'desktop';

  return (
    <div className="flex w-full min-w-0 items-center gap-1.5">
      {isDesktop && edges.left && (
        <button
          type="button"
          onClick={() => {
            scrollRef.current?.scrollBy({ left: -220, behavior: 'smooth' });
          }}
          aria-label="Scroll film filters left"
          className={`mb-4 inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border transition-[transform,colors] duration-150 active:scale-[0.95] cursor-pointer ${
            isDark
              ? 'border-[#F4F1EA]/14 bg-[#24221F] text-[#C4BEB4] hover:border-[#F4F1EA]/45 hover:text-[#F4F1EA]'
              : 'border-[#181715]/12 bg-[#FAF9F6] text-[#57534C] hover:border-[#181715]/45 hover:text-[#181715]'
          }`}
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
        </button>
      )}

      <div
        ref={scrollRef}
        onScroll={syncScrollEdges}
        onMouseDown={(e) => {
          if (!isDesktop || e.button !== 0) return;
          const el = scrollRef.current;
          if (!el || el.scrollWidth <= el.clientWidth + 1) return;
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startScrollLeft: el.scrollLeft,
            dragged: false,
          };
        }}
        onMouseMove={(e) => {
          const drag = dragRef.current;
          const el = scrollRef.current;
          if (!drag.active || !el) return;
          const dx = e.clientX - drag.startX;
          if (Math.abs(dx) > 6) drag.dragged = true;
          if (drag.dragged) {
            el.scrollLeft = drag.startScrollLeft - dx;
          }
        }}
        onMouseUp={() => {
          dragRef.current.active = false;
        }}
        onMouseLeave={() => {
          dragRef.current.active = false;
        }}
        className={`flex min-w-0 flex-1 select-none items-start overflow-x-auto koma-no-scrollbar ${
          isDesktop ? 'py-1' : 'px-3 py-1'
        }`}
        style={maskStyle}
      >
        <div
          role="radiogroup"
          aria-label="Film filters"
          className={`flex flex-shrink-0 items-start ${
            isDesktop ? 'mx-auto gap-2' : 'gap-2'
          }`}
        >
          {FILTER_ORDER.map((id) => {
            const preset = FILM_FILTERS[id];
            const active = id === filterId;
            const thumbButton = (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={(e) => {
                  if (dragRef.current.dragged) {
                    dragRef.current.dragged = false;
                    return;
                  }
                  onMarkFilmLiveSeen?.();
                  onFilterChange(id);
                  e.currentTarget.scrollIntoView({
                    behavior: 'smooth',
                    inline: 'center',
                    block: 'nearest',
                  });
                }}
                className={`group flex flex-shrink-0 flex-col items-center gap-1 cursor-pointer focus:outline-none ${
                  isDesktop ? 'w-[62px]' : 'w-[56px]'
                }`}
              >
                {/* Rounded-square live preview tile with crisp selection ring */}
                <span
                  className={`relative block transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isDesktop
                      ? 'h-[54px] w-[54px] rounded-[13px] p-[2.5px]'
                      : 'h-[48px] w-[48px] rounded-[12px] p-[2px]'
                  } border-2 ${
                    active
                      ? isDark
                        ? 'border-[#FAF9F6] scale-[1.03]'
                        : 'border-[#181715] scale-[1.03]'
                      : isDark
                        ? 'border-transparent group-hover:border-[#FAF9F6]/35'
                        : 'border-transparent group-hover:border-[#181715]/28'
                  }`}
                >
                  <span
                    className={`relative block h-full w-full overflow-hidden bg-[#161513] ${
                      isDesktop ? 'rounded-[9px]' : 'rounded-[8px]'
                    } ${
                      active
                        ? ''
                        : isDark
                          ? 'ring-1 ring-inset ring-[#F4F1EA]/12'
                          : 'ring-1 ring-inset ring-[#181715]/12'
                    }`}
                  >
                    <img
                      src="/sample/pose-1.jpg"
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      className="h-full w-full object-cover"
                      style={{ filter: preset.cssFilter }}
                    />
                    <canvas
                      ref={(node) => {
                        canvasRefs.current[id] = node;
                      }}
                      width={THUMB_CANVAS_SIZE}
                      height={THUMB_CANVAS_SIZE}
                      aria-hidden="true"
                      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                        hasLiveFrame ? 'opacity-100' : 'opacity-0'
                      }`}
                      style={{ filter: preset.cssFilter }}
                    />
                    {preset.previewTint && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                        style={{ backgroundColor: preset.previewTint }}
                      />
                    )}
                  </span>
                </span>

                <span
                  className={`max-w-full truncate text-center leading-tight transition-colors duration-150 ${
                    isDesktop ? 'text-[11px]' : 'text-[10px]'
                  } ${
                    active
                      ? isDark
                        ? 'font-semibold text-[#FAF9F6]'
                        : 'font-semibold text-[#181715]'
                      : isDark
                        ? 'font-normal text-[#B8B2A8] group-hover:text-[#F4F1EA]'
                        : 'font-normal text-[#57534C] group-hover:text-[#181715]'
                  }`}
                >
                  {FILTER_THUMB_LABELS[id]}
                </span>
              </button>
            );

            return isDesktop ? (
              <HoverTip
                key={id}
                text={preset.description}
                className="inline-flex flex-shrink-0"
              >
                {thumbButton}
              </HoverTip>
            ) : (
              thumbButton
            );
          })}
        </div>
      </div>

      {isDesktop && edges.right && (
        <button
          type="button"
          onClick={() => {
            scrollRef.current?.scrollBy({ left: 220, behavior: 'smooth' });
          }}
          aria-label="Scroll film filters right"
          className={`mb-4 inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border transition-[transform,colors] duration-150 active:scale-[0.95] cursor-pointer ${
            isDark
              ? 'border-[#F4F1EA]/14 bg-[#24221F] text-[#C4BEB4] hover:border-[#F4F1EA]/45 hover:text-[#F4F1EA]'
              : 'border-[#181715]/12 bg-[#FAF9F6] text-[#57534C] hover:border-[#181715]/45 hover:text-[#181715]'
          }`}
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
});
