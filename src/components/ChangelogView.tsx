import { ArrowUpRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  CHANGELOG_ENTRIES,
  type ChangelogCategory,
  type ChangelogMedia,
} from '../lib/changelog';
import type { BoothLaunchPreset } from './KioskEntrance';

interface ChangelogViewProps {
  onEnterBooth: (preset?: BoothLaunchPreset) => void;
}

type CategoryFilter = 'All' | ChangelogCategory;

function VideoPreview({
  media,
}: {
  media: Extract<ChangelogMedia, { kind: 'video' }>;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [isPlaying, setIsPlaying] = useState(!prefersReduced);
  const [isMuted, setIsMuted] = useState(true);

  const aspectClass =
    media.aspect === '9/16'
      ? 'aspect-[9/16] max-h-[460px] mx-auto'
      : media.aspect === '4/3'
        ? 'aspect-[4/3]'
        : 'aspect-video';

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  return (
    <figure className="overflow-hidden rounded-[18px] border border-[#181715]/12 bg-[#161513]">
      <div className={`relative w-full overflow-hidden bg-[#161513] ${aspectClass}`}>
        <video
          ref={videoRef}
          src={media.src}
          poster={media.poster}
          aria-label={media.alt}
          autoPlay={!prefersReduced}
          loop
          muted={isMuted}
          playsInline
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          className="h-full w-full object-cover"
        />
        <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause video preview' : 'Play video preview'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#F4F1EA]/25 bg-[#161513]/75 text-[#F4F1EA] backdrop-blur-sm transition-colors hover:bg-[#161513] cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[0.5px]" strokeWidth={1.75} />
            )}
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute video preview' : 'Mute video preview'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#F4F1EA]/25 bg-[#161513]/75 text-[#F4F1EA] backdrop-blur-sm transition-colors hover:bg-[#161513] cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>
      {media.caption && (
        <figcaption className="border-t border-[#F4F1EA]/10 px-4 py-2.5 font-mono text-[11px] tracking-[0.04em] text-[#C4BEB4]">
          {media.caption}
        </figcaption>
      )}
    </figure>
  );
}

function ChangelogMediaStage({ media }: { media: ChangelogMedia }) {
  if (media.kind === 'video') {
    return <VideoPreview media={media} />;
  }

  if (media.kind === 'image') {
    const aspectClass =
      media.aspect === '4/5'
        ? 'aspect-[4/5] max-h-[440px] mx-auto'
        : media.aspect === '4/3'
          ? 'aspect-[4/3]'
          : 'aspect-video';

    return (
      <figure className="overflow-hidden rounded-[18px] border border-[#181715]/12 bg-[#161513]">
        <div className={`w-full overflow-hidden ${aspectClass}`}>
          <img
            src={media.src}
            alt={media.alt}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
        {media.caption && (
          <figcaption className="border-t border-[#F4F1EA]/10 px-4 py-2.5 font-mono text-[11px] tracking-[0.04em] text-[#C4BEB4]">
            {media.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  const gridCols =
    media.items.length >= 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-2';

  return (
    <figure className="overflow-hidden rounded-[18px] border border-[#181715]/12 bg-[#161513]">
      <div className={`grid gap-2 p-2.5 sm:gap-2.5 sm:p-3 ${gridCols}`}>
        {media.items.map((item) => (
          <div
            key={`${item.src}-${item.label ?? item.alt}`}
            className="relative overflow-hidden rounded-[12px] border border-[#F4F1EA]/12 bg-[#1E1C19]"
          >
            <div className="aspect-[4/3] w-full overflow-hidden">
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            {item.label && (
              <span className="absolute bottom-2 left-2 rounded-[3px] bg-[#161513]/78 px-2 py-0.5 font-mono text-[9.5px] tracking-[0.12em] text-[#F4F1EA]/90 backdrop-blur-sm">
                {item.label}
              </span>
            )}
          </div>
        ))}
      </div>
      {media.caption && (
        <figcaption className="border-t border-[#F4F1EA]/10 px-4 py-2.5 font-mono text-[11px] tracking-[0.04em] text-[#C4BEB4]">
          {media.caption}
        </figcaption>
      )}
    </figure>
  );
}

export function ChangelogView({ onEnterBooth }: ChangelogViewProps) {
  const [filter, setFilter] = useState<CategoryFilter>('All');

  const filterOptions = useMemo<CategoryFilter[]>(() => {
    const present = new Set(CHANGELOG_ENTRIES.map((e) => e.category));
    const ordered: ChangelogCategory[] = [
      'New Feature',
      'Improvement',
      'Edition',
      'Fix',
    ];
    return ['All', ...ordered.filter((c) => present.has(c))];
  }, []);

  const visibleEntries = useMemo(
    () =>
      filter === 'All'
        ? CHANGELOG_ENTRIES
        : CHANGELOG_ENTRIES.filter((entry) => entry.category === filter),
    [filter],
  );

  const latestId = CHANGELOG_ENTRIES[0]?.id;

  return (
    <div className="mt-10 space-y-8">
      {/* Editorial Underline Category Filter Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#181715]/10">
        <div
          role="tablist"
          aria-label="Filter updates"
          className="flex flex-wrap items-center gap-6"
        >
          {filterOptions.map((option) => {
            const active = filter === option;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(option)}
                className={`relative pb-3 text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
                  active
                    ? 'text-[#181715]'
                    : 'text-[#57534C] hover:text-[#181715]'
                }`}
              >
                <span>{option}</span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-[-1px] h-[1.5px] origin-left bg-[#181715] transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <span className="pb-3 font-mono text-[11px] tracking-[0.1em] text-[#57534C] tabular-nums">
          {visibleEntries.length}{' '}
          {visibleEntries.length === 1 ? 'UPDATE' : 'UPDATES'}
        </span>
      </div>

      {/* Editorial Release Timeline */}
      <div className="space-y-6">
        {visibleEntries.map((entry) => {
          const isLatest = entry.id === latestId;
          return (
            <article
              key={entry.id}
              className="grid grid-cols-1 gap-5 rounded-[24px] border border-[#181715]/10 bg-[#FAF9F6] p-5 sm:p-7 lg:grid-cols-12 lg:gap-8"
            >
              {/* Left Rail: Editorial Version Numeral, Date & Category (zero pill clutter) */}
              <div className="flex flex-row flex-wrap items-end justify-between gap-4 border-b border-[#181715]/8 pb-4 lg:col-span-3 lg:flex-col lg:items-start lg:justify-start lg:border-b-0 lg:border-r lg:pr-6 lg:pb-0">
                <div>
                  {isLatest && (
                    <span className="mb-1.5 flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#D9381E] uppercase">
                      <span
                        aria-hidden="true"
                        className="inline-block h-[1.5px] w-3 bg-[#D9381E]"
                      />
                      <span>Latest</span>
                    </span>
                  )}
                  <span className="block font-editorial text-[34px] leading-none tracking-[-0.02em] text-[#181715] tabular-nums sm:text-[38px]">
                    {entry.version}
                  </span>
                </div>

                <div className="flex flex-col items-end gap-1 lg:mt-4 lg:items-start lg:border-t lg:border-[#181715]/10 lg:pt-4">
                  <time className="font-mono text-[11px] tracking-[0.08em] text-[#181715]/80 uppercase">
                    {entry.date}
                  </time>
                  <span className="font-mono text-[10px] tracking-[0.12em] text-[#8E8980] uppercase">
                    {entry.category}
                  </span>
                </div>
              </div>

              {/* Right Column: Visual Preview + Release Notes */}
              <div className="space-y-5 lg:col-span-9">
                <div>
                  <h2 className="font-editorial text-[26px] leading-[1.15] text-[#181715] sm:text-[30px]">
                    {entry.title}
                  </h2>
                  <p className="mt-2 text-sm leading-[1.65] text-[#57534C]">
                    {entry.summary}
                  </p>
                </div>

                {entry.media && <ChangelogMediaStage media={entry.media} />}

                {entry.highlights.length > 0 && (
                  <ul className="space-y-2">
                    {entry.highlights.map((item) => (
                      <li
                        key={item}
                        className="rounded-[14px] border border-[#181715]/8 bg-[#F4F1EA]/85 px-4 py-2.5 text-sm leading-[1.6] text-[#181715]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                )}

                {entry.cta && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onEnterBooth(entry.cta?.preset)}
                      className="tactile-btn inline-flex h-10 items-center gap-1.5 rounded-full border border-[#181715] bg-[#181715] px-5 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
                    >
                      <span>{entry.cta.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
