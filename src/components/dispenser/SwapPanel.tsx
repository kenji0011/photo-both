import { memo } from 'react';
import { FILM_FILTERS, FILTER_ORDER } from '../../lib/filters';
import {
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
} from '../../lib/finishes';
import type { FilterId, PaperFinishId } from '../../types/booth';
import { HoverTip } from '../HoverTip';
import { ThemePreviewThumb } from '../ThemePreviewThumb';

interface PaperSwatchesProps {
  finish: PaperFinishId;
  muted: boolean;
  onSelectFinish: (finish: PaperFinishId) => void;
}

export const PaperSwatches = memo(function PaperSwatches({
  finish,
  onSelectFinish,
}: PaperSwatchesProps) {
  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 text-xs font-medium text-[#181715]">
          Collector editions
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SEASONAL_FINISH_ORDER.map((id) => {
            const preset = PAPER_FINISHES[id];
            const active = finish === id;
            return (
              <HoverTip
                key={id}
                text={preset.tagline.replace(/\s*·\s*/g, ', ')}
                className="flex w-full"
              >
                <button
                  type="button"
                  onClick={() => onSelectFinish(id)}
                  aria-pressed={active}
                  className={`group flex min-h-[48px] w-full items-center gap-2.5 rounded-[12px] border px-2.5 py-1.5 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.975] cursor-pointer ${
                    active
                      ? 'border-[#181715] bg-[#EAE5DA] shadow-[inset_0_0_0_1px_#181715]'
                      : 'border-[#181715]/12 bg-[#FAF9F6] hover:border-[#181715]/45 hover:bg-white'
                  }`}
                >
                  {preset.seasonalMotif && (
                    <ThemePreviewThumb
                      motif={preset.seasonalMotif}
                      active={active}
                      compact
                    />
                  )}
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
        <div className="mb-2 text-xs font-medium text-[#181715]">
          Studio classics
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {STUDIO_FINISH_ORDER.map((id) => {
            const preset = PAPER_FINISHES[id];
            const active = finish === id;
            return (
              <HoverTip
                key={id}
                text={preset.tagline}
                className="flex w-full"
              >
                <button
                  type="button"
                  onClick={() => onSelectFinish(id)}
                  aria-pressed={active}
                  className={`group flex min-h-[42px] w-full items-center gap-2 rounded-[12px] border px-2.5 py-1.5 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.975] cursor-pointer ${
                    active
                      ? 'border-[#181715] bg-[#EAE5DA] shadow-[inset_0_0_0_1px_#181715]'
                      : 'border-[#181715]/12 bg-[#FAF9F6] hover:border-[#181715]/45 hover:bg-white'
                  }`}
                >
                  {/* Crisp rectangular cardstock chip (zero circular dots) */}
                  <span
                    className="flex h-4.5 w-6.5 flex-shrink-0 items-center justify-between rounded-[3px] border border-[#181715]/22 px-0.5 transition-transform duration-200 group-hover:scale-[1.06]"
                    style={{ backgroundColor: preset.paperHex }}
                  >
                    {preset.hasSprockets && (
                      <>
                        <span className="h-2 w-[2px] bg-[#121410]" />
                        <span className="h-2 w-[2px] bg-[#121410]" />
                      </>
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
});

interface FilmPickerProps {
  filter: FilterId;
  applyFilterToAll: boolean;
  hasMixedShotFilters: boolean;
  firstShotFilter: FilterId;
  muted: boolean;
  onSelectFilter: (filter: FilterId, applyAll: boolean) => void;
}

export const FilmPicker = memo(function FilmPicker({
  filter,
  applyFilterToAll,
  hasMixedShotFilters,
  firstShotFilter,
  onSelectFilter,
}: FilmPickerProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {hasMixedShotFilters && (
        <HoverTip text="Keep each frame’s original captured film stock">
          <button
            type="button"
            onClick={() => onSelectFilter(filter, false)}
            className={`tactile-btn inline-flex h-9 items-center justify-center rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
              !applyFilterToAll
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]'
            }`}
          >
            <span>As shot</span>
          </button>
        </HoverTip>
      )}
      {FILTER_ORDER.map((id) => {
        const preset = FILM_FILTERS[id];
        const active = applyFilterToAll
          ? filter === id
          : !hasMixedShotFilters && firstShotFilter === id;
        return (
          <HoverTip key={id} text={preset.description}>
            <button
              type="button"
              onClick={() => onSelectFilter(id, true)}
              className={`tactile-btn inline-flex h-9 items-center justify-center rounded-full border px-3.5 text-xs font-medium cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#181715]/14 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]'
              }`}
            >
              <span>{preset.label}</span>
            </button>
          </HoverTip>
        );
      })}
    </div>
  );
});
