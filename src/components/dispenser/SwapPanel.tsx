import { memo } from 'react';
import { FILM_FILTERS, FILTER_ORDER } from '../../lib/filters';
import {
  PAPER_FINISHES,
  SEASONAL_FINISH_ORDER,
  STUDIO_FINISH_ORDER,
} from '../../lib/finishes';
import { playToggleClick } from '../../lib/sound';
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
  muted,
  onSelectFinish,
}: PaperSwatchesProps) {
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-xs font-medium text-[#181715]">
          Themes &amp; seasons
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {SEASONAL_FINISH_ORDER.map((id) => {
            const preset = PAPER_FINISHES[id];
            const active = finish === id;
            return (
              <HoverTip
                key={id}
                text={`${preset.label} — ${preset.tagline}`}
                className="flex w-full"
              >
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted, true);
                    onSelectFinish(id);
                  }}
                  className={`group flex min-h-[48px] w-full items-center gap-2.5 rounded-2xl border px-2.5 py-1.5 text-left transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'border-[#181715] bg-[#EAE5DA] ring-1 ring-[#181715]'
                      : 'border-[#181715]/12 bg-[#F4F1EA] hover:border-[#181715]/50'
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
        <div className="mb-1.5 text-xs font-medium text-[#181715]">
          Studio classics
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {STUDIO_FINISH_ORDER.map((id) => {
            const preset = PAPER_FINISHES[id];
            const active = finish === id;
            return (
              <HoverTip
                key={id}
                text={`${preset.label} — ${preset.tagline}`}
                className="flex w-full"
              >
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted, true);
                    onSelectFinish(id);
                  }}
                  className={`flex min-h-[40px] w-full items-center gap-2 rounded-full border px-3 py-1.5 text-left transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'border-[#181715] bg-[#EAE5DA] ring-1 ring-[#181715]'
                      : 'border-[#181715]/12 bg-[#F4F1EA] hover:border-[#181715]/50'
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
  muted,
  onSelectFilter,
}: FilmPickerProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {hasMixedShotFilters && (
        <HoverTip text="Keep each frame’s original captured film stock">
          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onSelectFilter(filter, false);
            }}
            className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
              !applyFilterToAll
                ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/50'
            }`}
          >
            As shot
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
              onClick={() => {
                playToggleClick(muted);
                onSelectFilter(id, true);
              }}
              className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                active
                  ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
                  : 'border-[#181715]/12 bg-[#EAE5DA] text-[#181715] hover:border-[#181715]/50'
              }`}
            >
              {preset.label}
            </button>
          </HoverTip>
        );
      })}
    </div>
  );
});
