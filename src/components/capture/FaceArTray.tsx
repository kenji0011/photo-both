import { ChevronLeft, ChevronRight } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { FACE_FILTERS, FACE_FILTER_ORDER } from '../../lib/faceFilterMeta';
import type { FaceFilterId } from '../../types/booth';
import { HoverTip } from '../HoverTip';

interface FaceArTrayProps {
  faceFilterId: FaceFilterId;
  isDark?: boolean;
  muted: boolean;
  onSelectFilter: (id: FaceFilterId) => void;
}

export const FaceArTray = memo(function FaceArTray({
  faceFilterId,
  isDark = false,
  onSelectFilter,
}: FaceArTrayProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    dragged: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, dragged: false });
  const [edges, setEdges] = useState({ left: false, right: false });

  const syncScroll = useCallback(() => {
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
    syncScroll();
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncScroll)
        : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('wheel', onWheel);
      ro?.disconnect();
    };
  }, [syncScroll]);

  return (
    <div className="animate-panel-swap mx-auto w-full max-w-2xl">
      <div
        className={`flex items-center gap-1 rounded-full border p-1 transition-[background-color,border-color] duration-300 ${
          isDark
            ? 'border-[#F4F1EA]/18 bg-[#201E1B]'
            : 'border-[#181715]/12 bg-[#FAF9F6]/90 shadow-[0_6px_18px_-12px_rgba(24,23,21,0.18)]'
        }`}
      >
        {edges.left && (
          <button
            type="button"
            onClick={() => {
              scrollRef.current?.scrollBy({ left: -220, behavior: 'smooth' });
            }}
            aria-label="Scroll face filters left"
            className={`hidden h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer sm:inline-flex ${
              isDark
                ? 'border-[#F4F1EA]/14 bg-[#161513] text-[#F4F1EA]/85 hover:border-[#F4F1EA]/50 hover:text-[#FAF9F6]'
                : 'border-[#181715]/12 bg-[#F4F1EA] text-[#57534C] hover:border-[#181715]/45 hover:text-[#181715]'
            }`}
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={syncScroll}
          onMouseDown={(e) => {
            if (e.button !== 0) return;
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
            if (Math.abs(dx) > 6) {
              drag.dragged = true;
            }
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
          className="flex min-w-0 flex-1 select-none items-center gap-1.5 overflow-x-auto koma-no-scrollbar"
          style={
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
                  : undefined
          }
        >
          {FACE_FILTER_ORDER.map((id) => {
            const preset = FACE_FILTERS[id];
            const active = faceFilterId === id;
            const pill = (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  if (dragRef.current.dragged) {
                    dragRef.current.dragged = false;
                    return;
                  }
                  onSelectFilter(id);
                  e.currentTarget.scrollIntoView({
                    behavior: 'smooth',
                    inline: 'center',
                    block: 'nearest',
                  });
                }}
                className={`inline-flex min-h-[32px] flex-shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? isDark
                      ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715]'
                      : 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                    : isDark
                      ? 'border-[#F4F1EA]/12 bg-[#161513] text-[#F4F1EA]/90 hover:border-[#F4F1EA]/50'
                      : 'border-[#181715]/10 bg-[#F4F1EA] text-[#181715]/85 hover:border-[#181715]/40'
                }`}
              >
                <svg
                  viewBox="-20 -20 40 40"
                  className="h-4 w-4 flex-shrink-0"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{
                    __html: preset.iconSvg,
                  }}
                />
                <span>{preset.label}</span>
                {preset.is3D && (
                  <span
                    className={`font-mono text-[9px] font-semibold tracking-wider ${
                      active
                        ? isDark
                          ? 'text-[#57534C]'
                          : 'text-[#E5C478]'
                        : isDark
                          ? 'text-[#E8C478]'
                          : 'text-[#B45309]'
                    }`}
                  >
                    3D
                  </span>
                )}
              </button>
            );

            return (
              <HoverTip
                key={id}
                text={preset.description}
                className="inline-flex flex-shrink-0"
              >
                {pill}
              </HoverTip>
            );
          })}
        </div>

        {edges.right && (
          <button
            type="button"
            onClick={() => {
              scrollRef.current?.scrollBy({ left: 220, behavior: 'smooth' });
            }}
            aria-label="Scroll face filters right"
            className={`hidden h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer sm:inline-flex ${
              isDark
                ? 'border-[#F4F1EA]/14 bg-[#161513] text-[#F4F1EA]/85 hover:border-[#F4F1EA]/50 hover:text-[#FAF9F6]'
                : 'border-[#181715]/12 bg-[#F4F1EA] text-[#57534C] hover:border-[#181715]/45 hover:text-[#181715]'
            }`}
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}
      </div>
    </div>
  );
});
