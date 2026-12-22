import { memo, useRef } from 'react';
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator';
import {
  STUDIO_LIGHT_MODES,
  STUDIO_LIGHT_ORDER,
  type StudioLightMode,
} from '../../lib/studioLight';
import { HoverTip } from '../HoverTip';
import { SlidingPill } from '../SlidingIndicator';

interface StudioLightTrayProps {
  lightMode: StudioLightMode;
  isDark: boolean;
  onSelectLightMode: (mode: StudioLightMode) => void;
}

/**
 * Compact tactile screen-lighting selector using crisp rectangular studio gel
 * chips (zero circular dots) and KOMA's SlidingPill indicator.
 */
export const StudioLightTray = memo(function StudioLightTray({
  lightMode,
  isDark,
  onSelectLightMode,
}: StudioLightTrayProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, lightMode);

  return (
    <div className="animate-panel-swap flex justify-center">
      <div
        ref={trackRef}
        role="radiogroup"
        aria-label="Screen fill lighting"
        className={`relative inline-flex items-center rounded-full border p-1 transition-[background-color,border-color] duration-300 ${
          isDark
            ? 'border-[#F4F1EA]/16 bg-[#201E1B]'
            : 'border-[#181715]/12 bg-[#FAF9F6]/90 shadow-[0_6px_18px_-12px_rgba(24,23,21,0.18)]'
        }`}
      >
        <SlidingPill
          rect={pillRect}
          className={isDark ? 'bg-[#F4F1EA]' : 'bg-[#181715]'}
        />

        {STUDIO_LIGHT_ORDER.map((id) => {
          const preset = STUDIO_LIGHT_MODES[id];
          const active = lightMode === id;
          return (
            <HoverTip key={id} text={preset.description}>
              <button
                type="button"
                role="radio"
                aria-checked={active}
                data-pill-key={id}
                onClick={() => onSelectLightMode(id)}
                className={`relative z-10 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2.5 text-xs leading-none font-medium transition-colors duration-200 after:absolute after:-inset-y-1 after:inset-x-0 after:content-[''] cursor-pointer min-[380px]:px-3 ${
                  active
                    ? isDark
                      ? 'text-[#181715]'
                      : 'text-[#F4F1EA]'
                    : isDark
                      ? 'text-[#C4BEB4] hover:text-[#F4F1EA]'
                      : 'text-[#57534C] hover:text-[#181715]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-3.5 w-2.5 flex-shrink-0 rounded-[2px] border"
                  style={{
                    backgroundColor: preset.swatchHex,
                    borderColor: active
                      ? isDark
                        ? 'rgba(24, 23, 21, 0.25)'
                        : 'rgba(244, 241, 234, 0.35)'
                      : preset.swatchBorderHex,
                  }}
                />
                <span className="trim-cap">{preset.label}</span>
              </button>
            </HoverTip>
          );
        })}
      </div>
    </div>
  );
});
