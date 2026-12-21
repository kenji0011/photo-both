import { ArrowLeftRight, FlipHorizontal2, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator';
import { FILM_FILTERS } from '../../lib/filters';
import { PAPER_FINISHES } from '../../lib/finishes';
import type { FilterId, PaperFinishId } from '../../types/booth';
import { LivePhotoIcon } from '../LivePhotoIcon';
import { SlidingPill } from '../SlidingIndicator';

interface DuoShowcaseSectionProps {
  onEnterDuo: () => void;
}

type DuoPreviewLayout = 'alternate' | 'halves' | 'together';

const DUO_FILM_CHOICES: { id: FilterId; label: string }[] = [
  { id: 'raw', label: 'RAW' },
  { id: 'ilford-bw', label: 'B&W' },
  { id: 'kodak-gold', label: 'GOLD' },
  { id: 'cinestill-800t', label: '800T' },
];

const DUO_PAPER_FINISHES: PaperFinishId[] = [
  'seoul-white',
  'archival-cream',
  'cherry-red',
  'obsidian',
];

interface DuoShotAsset {
  id: string;
  src: string;
  who: 'You' | 'Friend';
  isYou: boolean;
  pos: string;
}

const YOU_SHOTS: DuoShotAsset[] = [
  {
    id: 'you-1',
    src: '/sample/duo-you-1.jpg',
    who: 'You',
    isYou: true,
    pos: 'object-[50%_12%] scale-125 origin-top',
  },
  {
    id: 'you-2',
    src: '/sample/duo-you-2.jpg',
    who: 'You',
    isYou: true,
    pos: 'object-[50%_30%] scale-115 origin-[50%_32%]',
  },
  {
    id: 'you-3',
    src: '/sample/duo-you-1.jpg',
    who: 'You',
    isYou: true,
    pos: 'object-[50%_18%] scale-[1.45] origin-[50%_20%]',
  },
  {
    id: 'you-4',
    src: '/sample/duo-you-2.jpg',
    who: 'You',
    isYou: true,
    pos: 'object-[50%_24%] scale-[1.32] origin-[50%_28%]',
  },
];

const FRIEND_SHOTS: DuoShotAsset[] = [
  {
    id: 'friend-1',
    src: '/sample/duo-friend-1.jpg',
    who: 'Friend',
    isYou: false,
    pos: 'object-center',
  },
  {
    id: 'friend-2',
    src: '/sample/duo-friend-2.jpg',
    who: 'Friend',
    isYou: false,
    pos: 'object-[50%_20%]',
  },
  {
    id: 'friend-3',
    src: '/sample/duo-friend-1.jpg',
    who: 'Friend',
    isYou: false,
    pos: 'object-[50%_24%] scale-[1.2] origin-[50%_26%]',
  },
  {
    id: 'friend-4',
    src: '/sample/duo-friend-2.jpg',
    who: 'Friend',
    isYou: false,
    pos: 'object-[50%_22%] scale-[1.18] origin-[50%_24%]',
  },
];

function DeviceFilmPillBar({
  label,
  selectedId,
  onSelect,
}: {
  label: string;
  selectedId: FilterId;
  onSelect: (id: FilterId) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, selectedId);

  return (
    <div
      ref={trackRef}
      role="group"
      aria-label={label}
      className="relative inline-flex items-center rounded-full border border-[#F4F1EA]/12 bg-[#0E0D0C]/85 p-0.5"
    >
      <SlidingPill rect={pillRect} className="bg-[#F4F1EA]" />
      {DUO_FILM_CHOICES.map((f) => {
        const active = selectedId === f.id;
        return (
          <button
            key={f.id}
            type="button"
            data-pill-key={f.id}
            aria-pressed={active}
            onClick={() => onSelect(f.id)}
            className={`relative z-10 rounded-full px-2.5 py-1 font-mono text-[9.5px] font-medium transition-colors duration-200 cursor-pointer ${
              active
                ? 'text-[#181715]'
                : 'text-[#A8A298] hover:text-[#F4F1EA]'
            }`}
          >
            {f.label}
          </button>
        );
      })}
    </div>
  );
}

function PaperSwatchPillBar({
  selectedId,
  onSelect,
}: {
  selectedId: PaperFinishId;
  onSelect: (id: PaperFinishId) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRect = useSlidingIndicator(trackRef, selectedId);

  return (
    <div
      ref={trackRef}
      role="group"
      aria-label="Preview cardstock paper color"
      className="relative inline-flex min-h-[38px] items-center gap-0.5 rounded-full border border-[#181715]/12 bg-[#EAE5DA] p-1"
    >
      <SlidingPill
        rect={pillRect}
        className="bg-[#FAF9F6] ring-1 ring-[#181715]/75 shadow-[0_2px_6px_-2px_rgba(24,23,21,0.22)]"
      />
      {DUO_PAPER_FINISHES.map((id) => {
        const preset = PAPER_FINISHES[id];
        const selected = selectedId === id;
        return (
          <button
            key={id}
            type="button"
            data-pill-key={id}
            aria-label={`Use ${preset.label} cardstock`}
            aria-pressed={selected}
            title={preset.label}
            onClick={() => onSelect(id)}
            className="group relative z-10 inline-flex h-[30px] w-[34px] items-center justify-center rounded-full active:scale-[0.92] cursor-pointer"
          >
            <span
              className={`block h-[15px] w-[22px] rounded-[3px] border border-[#181715]/20 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                selected
                  ? 'scale-[1.06]'
                  : 'scale-100 group-hover:scale-[1.12]'
              }`}
              style={{ backgroundColor: preset.paperHex }}
            />
          </button>
        );
      })}
    </div>
  );
}

/**
 * Interactive Symmetrical Dual-Camera Duo Booth Studio (`100dvh`):
 * `[ YOUR CAMERA ] ═══ [ LIVE SHARED DUO PRINT ] ═══ [ FRIEND CAMERA ]`
 *
 * Features sculptural inward-angled KOMA darkroom consoles with authentic 3D
 * Leica concave shutters, independent SlidingPill film bars, live Mirror toggles,
 * edge-to-edge machined P2P signal bridges, cardstock finish swatches, Live Photo
 * motion, and direct click-to-swap frames on the shared print.
 */
export function DuoShowcaseSection({ onEnterDuo }: DuoShowcaseSectionProps) {
  const [previewMode, setPreviewMode] = useState<DuoPreviewLayout>('alternate');
  const [paperFinishId, setPaperFinishId] =
    useState<PaperFinishId>('seoul-white');
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardSettleRef = useRef<HTMLDivElement | null>(null);
  const [youFilterId, setYouFilterId] = useState<FilterId>('ilford-bw');
  const [friendFilterId, setFriendFilterId] = useState<FilterId>('kodak-gold');
  const [youMirror, setYouMirror] = useState(false);
  const [friendMirror, setFriendMirror] = useState(false);
  const [youPoseIdx, setYouPoseIdx] = useState(0);
  const [friendPoseIdx, setFriendPoseIdx] = useState(0);
  const [youFlashSeq, setYouFlashSeq] = useState(0);
  const [friendFlashSeq, setFriendFlashSeq] = useState(0);

  // Interactive frame-swap state on the center shared card
  const [slotOrder, setSlotOrder] = useState<number[]>([0, 1, 2, 3]);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [togetherSwapped, setTogetherSwapped] = useState(false);

  // Live Photo motion burst loop
  const [liveLoop, setLiveLoop] = useState(false);
  const [liveTick, setLiveTick] = useState(0);

  const layoutTabsRef = useRef<HTMLDivElement | null>(null);
  const layoutPillRect = useSlidingIndicator(layoutTabsRef, previewMode);

  useEffect(() => {
    if (!liveLoop || typeof window === 'undefined') return;
    let inView = true;
    const el = sectionRef.current;
    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          inView = Boolean(entries[0]?.isIntersecting);
        },
        { rootMargin: '120px 0px', threshold: 0 },
      );
      io.observe(el);
    }

    const id = window.setInterval(() => {
      if (!inView || document.hidden) return;
      setLiveTick((n) => (n + 1) % 2);
    }, 460);
    return () => {
      window.clearInterval(id);
      io?.disconnect();
    };
  }, [liveLoop]);

  const youFilter = FILM_FILTERS[youFilterId];
  const friendFilter = FILM_FILTERS[friendFilterId];
  const cardFinish = PAPER_FINISHES[paperFinishId];

  const handleSnapYou = () => {
    setYouPoseIdx((p) => (p + 1) % YOU_SHOTS.length);
    setYouFlashSeq((s) => s + 1);
  };

  const handleSnapFriend = () => {
    setFriendPoseIdx((p) => (p + 1) % FRIEND_SHOTS.length);
    setFriendFlashSeq((s) => s + 1);
  };

  const handleSelectMode = (mode: DuoPreviewLayout) => {
    setPreviewMode(mode);
    setSelectedSlot(null);
  };

  const handleSelectPaper = (id: PaperFinishId) => {
    if (id === paperFinishId) return;
    setPaperFinishId(id);
    const el = cardSettleRef.current;
    if (el) {
      el.classList.remove('animate-duo-paper-settle');
      void el.offsetWidth;
      el.classList.add('animate-duo-paper-settle');
    }
  };

  const handleFrameClick = (displayIdx: number) => {
    if (previewMode === 'together') {
      setTogetherSwapped((v) => !v);
      return;
    }
    if (selectedSlot === null) {
      setSelectedSlot(displayIdx);
      return;
    }
    if (selectedSlot === displayIdx) {
      setSelectedSlot(null);
      return;
    }
    setSlotOrder((prev) => {
      const next = [...prev];
      const temp = next[selectedSlot];
      next[selectedSlot] = next[displayIdx];
      next[displayIdx] = temp;
      return next;
    });
    setSelectedSlot(null);
  };

  const activeYouIdx = (youPoseIdx + (liveLoop ? liveTick : 0)) % YOU_SHOTS.length;
  const activeFriendIdx =
    (friendPoseIdx + (liveLoop ? liveTick : 0)) % FRIEND_SHOTS.length;

  const youPrimary = YOU_SHOTS[activeYouIdx];
  const youSecondary = YOU_SHOTS[(activeYouIdx + 1) % YOU_SHOTS.length];
  const friendPrimary = FRIEND_SHOTS[activeFriendIdx];
  const friendSecondary =
    FRIEND_SHOTS[(activeFriendIdx + 1) % FRIEND_SHOTS.length];

  const baseFrames: DuoShotAsset[] =
    previewMode === 'halves'
      ? [youPrimary, youSecondary, friendPrimary, friendSecondary]
      : [youPrimary, friendPrimary, youSecondary, friendSecondary];

  const orderedFrames = slotOrder.map((idx) => baseFrames[idx]);
  const togetherLeft = togetherSwapped ? friendPrimary : youPrimary;
  const togetherRight = togetherSwapped ? youPrimary : friendPrimary;

  const renderDeviceConsole = (side: 'you' | 'friend') => {
    const isYou = side === 'you';
    const shot = isYou ? youPrimary : friendPrimary;
    const activeFilterId = isYou ? youFilterId : friendFilterId;
    const activeFilter = isYou ? youFilter : friendFilter;
    const isMirrored = isYou ? youMirror : friendMirror;
    const flashSeq = isYou ? youFlashSeq : friendFlashSeq;
    const onSnap = isYou ? handleSnapYou : handleSnapFriend;
    const onSelectFilter = isYou ? setYouFilterId : setFriendFilterId;
    const onToggleMirror = isYou
      ? () => setYouMirror((m) => !m)
      : () => setFriendMirror((m) => !m);

    return (
      <div className="w-full max-w-[308px] xl:max-w-[344px]">
        <div className="flex flex-col rounded-[18px] border border-[#181715]/18 bg-gradient-to-b from-[#1D1B19] to-[#141311] p-3.5 text-[#F4F1EA] shadow-[0_28px_56px_-22px_rgba(22,21,19,0.52),0_4px_12px_-4px_rgba(22,21,19,0.28),inset_0_1px_0_rgba(244,241,234,0.1)]">
          {/* Top Anodized Hardware Rail */}
          <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#F4F1EA]/90">
              {isYou ? 'Your camera' : 'Friend camera'}
            </span>

            <button
              type="button"
              onClick={onToggleMirror}
              aria-pressed={isMirrored}
              aria-label={isYou ? 'Mirror your camera' : "Mirror friend's camera"}
              title="Mirror camera"
              className={`inline-flex h-6 w-6 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                isMirrored
                  ? 'border-[#F4F1EA] bg-[#F4F1EA] text-[#181715]'
                  : 'border-[#F4F1EA]/15 bg-[#F4F1EA]/[0.05] text-[#B8B2A8] hover:border-[#F4F1EA]/40 hover:text-[#F4F1EA]'
              }`}
            >
              <FlipHorizontal2 className="h-3 w-3" strokeWidth={1.75} />
            </button>
          </div>

          {/* Recessed Darkroom Live Viewfinder Window */}
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-[#F4F1EA]/12 bg-[#0E0D0C] shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
            <div
              className="h-full w-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: isMirrored ? 'scaleX(-1)' : 'scaleX(1)' }}
            >
              <img
                src={shot.src}
                alt={
                  isYou ? 'Your live camera preview' : 'Friend live camera preview'
                }
                width={520}
                height={390}
                loading="lazy"
                decoding="async"
                className={`h-full w-full object-cover transition-[filter] duration-250 ${shot.pos}`}
                style={{ filter: activeFilter.cssFilter }}
              />
            </div>

            {activeFilter.previewTint && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                style={{ backgroundColor: activeFilter.previewTint }}
              />
            )}

            {/* Optical Viewfinder Corner L-Brackets */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-2">
              <span className="absolute top-0 left-0 h-3 w-3 border-t border-l border-[#F4F1EA]/65" />
              <span className="absolute top-0 right-0 h-3 w-3 border-t border-r border-[#F4F1EA]/65" />
              <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-[#F4F1EA]/65" />
              <span className="absolute right-0 bottom-0 h-3 w-3 border-r border-b border-[#F4F1EA]/65" />
            </div>

            {/* Active Film Code Badge (placed clear of corner brackets) */}
            <span className="pointer-events-none absolute top-3.5 left-3.5 rounded-[3px] bg-[#161513]/82 px-1.5 py-0.5 font-mono text-[8.5px] leading-none tracking-[0.14em] text-[#F4F1EA]/95 uppercase">
              {activeFilter.label}
            </span>

            {/* Crisp White Mechanical Shutter Flash Overlay */}
            {flashSeq > 0 && (
              <div
                key={flashSeq}
                aria-hidden="true"
                className="animate-duo-flash pointer-events-none absolute inset-0 bg-[#FAF9F6]"
              />
            )}
          </div>

          {/* Independent SlidingPill Film Selector + Authentic 3D Leica Mechanical Shutter */}
          <div className="mt-3 flex items-center justify-between gap-2.5 px-0.5">
            <DeviceFilmPillBar
              label={isYou ? 'Your film stock' : "Friend's film stock"}
              selectedId={activeFilterId}
              onSelect={onSelectFilter}
            />

            <button
              type="button"
              onClick={onSnap}
              aria-label={
                isYou
                  ? 'Snap a new pose on your camera'
                  : "Snap a new pose on friend's camera"
              }
              title="Snap pose"
              className="shutter-3d h-11 w-11 flex-shrink-0 cursor-pointer"
            >
              <span className="shutter-3d-well">
                <span className="shutter-3d-plunger">
                  <span className="shutter-3d-dish" />
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id="duo-booth"
      ref={sectionRef}
      className="landing-snap-stage relative flex min-h-[100dvh] scroll-mt-0 flex-col justify-center gap-7 overflow-x-clip border-t border-[#181715]/10 bg-[#F4F1EA] py-16 sm:py-18 lg:gap-9 lg:py-16"
    >
      {/* Subtle architectural contact-sheet grid + warm enlarger spotlight behind center print */}
      <div
        aria-hidden="true"
        className="contact-sheet-grid pointer-events-none absolute inset-0 opacity-75"
        style={{
          maskImage:
            'radial-gradient(ellipse 84% 72% at 50% 52%, black 18%, transparent 86%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 84% 72% at 50% 52%, black 18%, transparent 86%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(234, 229, 218, 0.92) 0%, rgba(234, 229, 218, 0) 70%)',
        }}
      />

      {/* Centered Standalone Headline */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 text-center sm:px-8">
        <h2 className="mx-auto font-editorial text-[clamp(2.35rem,4.4vw,3.55rem)] leading-[1.03] tracking-[-0.02em] text-[#181715]">
          Shoot together, even miles apart.
        </h2>
      </div>

      {/* Symmetrical 3-Part Interactive Dual-Camera Stage */}
      <div className="relative z-10 mx-auto w-full max-w-[1240px] px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-0">
          {/* LEFT: Your Camera Console + Flush Machined Signal Bridge */}
          <div className="order-2 flex items-center justify-center lg:order-1 lg:justify-end">
            {renderDeviceConsole('you')}
            <div
              aria-hidden="true"
              className="relative hidden h-[1.5px] min-w-[36px] flex-1 items-center overflow-hidden bg-[#181715]/16 lg:flex xl:min-w-[64px]"
            >
              <span className="animate-duo-ambient-ltr absolute inset-y-0 left-0 w-6 rounded-full bg-[#181715]/45" />
              {youFlashSeq > 0 && (
                <span
                  key={youFlashSeq}
                  className="animate-duo-wire-ltr absolute inset-y-0 left-0 w-10 rounded-full bg-[#D9381E]"
                />
              )}
            </div>
          </div>

          {/* CENTER: Live Shared Duo Photocard (Interactive Swap + Paper Finish + Reshaping) */}
          <div className="order-1 flex flex-col items-center lg:order-2">
            <div className="relative flex min-h-[404px] items-center justify-center sm:min-h-[436px]">
              <div
                key={previewMode}
                className="animate-panel-swap relative flex items-center justify-center"
              >
                <div
                  ref={cardSettleRef}
                  onAnimationEnd={() =>
                    cardSettleRef.current?.classList.remove(
                      'animate-duo-paper-settle',
                    )
                  }
                >
                {previewMode === 'alternate' && (
                  <div
                    className="strip-paper-lift relative w-[282px] rounded-[3px] border border-[#181715]/14 p-3.5 pb-5 transition-[background-color,color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[306px]"
                    style={{
                      backgroundColor: cardFinish.paperHex,
                      color: cardFinish.inkHex,
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="matte-tape pointer-events-none absolute -top-2.5 left-1/2 h-4.5 w-20 -translate-x-1/2"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {orderedFrames.map((frame, i) => {
                        const fPreset = frame.isYou ? youFilter : friendFilter;
                        const isMirrored = frame.isYou
                          ? youMirror
                          : friendMirror;
                        const isPicked = selectedSlot === i;
                        const flashKey = frame.isYou
                          ? youFlashSeq
                          : friendFlashSeq;
                        return (
                          <button
                            key={`${i}-${frame.id}`}
                            type="button"
                            onClick={() => handleFrameClick(i)}
                            aria-label={`${frame.who} frame ${i + 1}, click to swap slot`}
                            className={`group/frame relative aspect-[4/5] overflow-hidden rounded-[2px] border bg-[#23211E] text-left transition-[transform,border-color,box-shadow] duration-200 active:scale-[0.97] cursor-pointer ${
                              isPicked
                                ? 'border-[#D9381E] ring-2 ring-[#D9381E] ring-offset-1'
                                : 'hover:border-[#181715]/60'
                            }`}
                            style={{
                              borderColor: isPicked
                                ? '#D9381E'
                                : cardFinish.photoBorderHex,
                            }}
                          >
                            <span
                              className="block h-full w-full transition-transform duration-300"
                              style={{
                                transform: isMirrored ? 'scaleX(-1)' : 'scaleX(1)',
                              }}
                            >
                              <img
                                src={frame.src}
                                alt={`Duo Booth frame ${i + 1}`}
                                width={533}
                                height={800}
                                decoding="async"
                                loading="lazy"
                                className={`h-full w-full object-cover transition-[filter] duration-250 ${frame.pos}`}
                                style={{ filter: fPreset.cssFilter }}
                              />
                            </span>
                            {fPreset.previewTint && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                                style={{ backgroundColor: fPreset.previewTint }}
                              />
                            )}
                            {flashKey > 0 && (
                              <span
                                key={flashKey}
                                aria-hidden="true"
                                className="animate-duo-flash pointer-events-none absolute inset-0 bg-[#FAF9F6]"
                              />
                            )}
                            {/* Subtle fine-pointer hover swap badge */}
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-[#161513]/78 px-2 py-0.5 font-mono text-[8px] tracking-[0.12em] text-[#F4F1EA] uppercase backdrop-blur-xs transition-opacity duration-200 ${
                                isPicked
                                  ? 'opacity-100'
                                  : 'opacity-0 group-hover/frame:opacity-100'
                              }`}
                            >
                              <ArrowLeftRight
                                className="h-2.5 w-2.5"
                                strokeWidth={1.75}
                              />
                              <span>{isPicked ? 'Pick 2nd' : 'Swap'}</span>
                            </span>
                            <span
                              className={`absolute bottom-1.5 left-1.5 inline-flex items-center rounded-[3px] border px-1.5 py-0.5 text-[10px] font-medium leading-none ${
                                frame.isYou
                                  ? 'border-[#181715]/14 bg-[#F4F1EA]/95 text-[#181715]'
                                  : 'border-[#181715]/20 bg-[#181715]/88 text-[#F4F1EA]'
                              }`}
                            >
                              {frame.who}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className="mt-3 flex items-center justify-center border-t pt-2.5 text-center transition-colors duration-300"
                      style={{
                        borderColor: cardFinish.isDark
                          ? 'rgba(244,241,234,0.16)'
                          : 'rgba(24,23,21,0.12)',
                      }}
                    >
                      <span className="font-editorial text-lg italic leading-none">
                        Koma Duo
                      </span>
                    </div>
                  </div>
                )}

                {previewMode === 'halves' && (
                  <div
                    className="strip-paper-lift relative w-[178px] rounded-[3px] border border-[#181715]/14 p-2.5 pb-4 transition-[background-color,color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[190px]"
                    style={{
                      backgroundColor: cardFinish.paperHex,
                      color: cardFinish.inkHex,
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="matte-tape pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2"
                    />
                    <div className="space-y-1.5">
                      {orderedFrames.map((frame, i) => {
                        const fPreset = frame.isYou ? youFilter : friendFilter;
                        const isMirrored = frame.isYou
                          ? youMirror
                          : friendMirror;
                        const isPicked = selectedSlot === i;
                        const flashKey = frame.isYou
                          ? youFlashSeq
                          : friendFlashSeq;
                        return (
                          <button
                            key={`${i}-${frame.id}`}
                            type="button"
                            onClick={() => handleFrameClick(i)}
                            aria-label={`${frame.who} strip frame ${i + 1}, click to swap slot`}
                            className={`group/frame relative block aspect-[4/3] w-full overflow-hidden rounded-[2px] border bg-[#23211E] text-left transition-[transform,border-color,box-shadow] duration-200 active:scale-[0.97] cursor-pointer ${
                              isPicked
                                ? 'border-[#D9381E] ring-2 ring-[#D9381E] ring-offset-1'
                                : ''
                            }`}
                            style={{
                              borderColor: isPicked
                                ? '#D9381E'
                                : cardFinish.photoBorderHex,
                            }}
                          >
                            <span
                              className="block h-full w-full transition-transform duration-300"
                              style={{
                                transform: isMirrored ? 'scaleX(-1)' : 'scaleX(1)',
                              }}
                            >
                              <img
                                src={frame.src}
                                alt={`Duo Halves frame ${i + 1}`}
                                width={400}
                                height={300}
                                decoding="async"
                                loading="lazy"
                                className={`h-full w-full object-cover transition-[filter] duration-250 ${frame.pos}`}
                                style={{ filter: fPreset.cssFilter }}
                              />
                            </span>
                            {fPreset.previewTint && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                                style={{ backgroundColor: fPreset.previewTint }}
                              />
                            )}
                            {flashKey > 0 && (
                              <span
                                key={flashKey}
                                aria-hidden="true"
                                className="animate-duo-flash pointer-events-none absolute inset-0 bg-[#FAF9F6]"
                              />
                            )}
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute top-1 right-1 inline-flex items-center gap-0.5 rounded-full bg-[#161513]/78 px-1.5 py-0.5 font-mono text-[7.5px] tracking-[0.1em] text-[#F4F1EA] uppercase transition-opacity duration-200 ${
                                isPicked
                                  ? 'opacity-100'
                                  : 'opacity-0 group-hover/frame:opacity-100'
                              }`}
                            >
                              <ArrowLeftRight
                                className="h-2 w-2"
                                strokeWidth={1.75}
                              />
                              <span>{isPicked ? '2nd' : 'Swap'}</span>
                            </span>
                            <span
                              className={`absolute bottom-1 left-1 inline-flex items-center rounded-[2px] border px-1.5 py-0.5 text-[9px] font-medium leading-none ${
                                frame.isYou
                                  ? 'border-[#181715]/14 bg-[#F4F1EA]/95 text-[#181715]'
                                  : 'border-[#181715]/20 bg-[#181715]/88 text-[#F4F1EA]'
                              }`}
                            >
                              {frame.who}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className="mt-2.5 border-t pt-2 text-center transition-colors duration-300"
                      style={{
                        borderColor: cardFinish.isDark
                          ? 'rgba(244,241,234,0.16)'
                          : 'rgba(24,23,21,0.12)',
                      }}
                    >
                      <span className="block font-editorial text-base italic leading-none">
                        Koma Duo
                      </span>
                    </div>
                  </div>
                )}

                {previewMode === 'together' && (
                  <div
                    className="strip-paper-lift relative w-[294px] rounded-[3px] border border-[#181715]/14 p-3.5 pb-7 transition-[background-color,color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[322px]"
                    style={{
                      backgroundColor: cardFinish.paperHex,
                      color: cardFinish.inkHex,
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="matte-tape pointer-events-none absolute -top-2.5 left-1/2 h-4.5 w-20 -translate-x-1/2"
                    />
                    <button
                      type="button"
                      onClick={() => handleFrameClick(0)}
                      aria-label="Swap left and right portraits on Polaroid Together"
                      className="group/frame relative grid aspect-square w-full grid-cols-2 overflow-hidden rounded-[2px] border bg-[#23211E] text-left transition-colors active:scale-[0.985] cursor-pointer"
                      style={{ borderColor: cardFinish.photoBorderHex }}
                    >
                      {[togetherLeft, togetherRight].map((frame, sideIdx) => {
                        const fPreset = frame.isYou ? youFilter : friendFilter;
                        const isMirrored = frame.isYou
                          ? youMirror
                          : friendMirror;
                        const flashKey = frame.isYou
                          ? youFlashSeq
                          : friendFlashSeq;
                        return (
                          <span
                            key={`${sideIdx}-${frame.id}`}
                            className={`relative block h-full w-full overflow-hidden ${
                              sideIdx === 0 ? 'border-r border-[#FAF9F6]/70' : ''
                            }`}
                          >
                            <span
                              className="block h-full w-full transition-transform duration-300"
                              style={{
                                transform: isMirrored ? 'scaleX(-1)' : 'scaleX(1)',
                              }}
                            >
                              <img
                                src={frame.src}
                                alt={`${frame.who} in Together Polaroid`}
                                width={533}
                                height={800}
                                decoding="async"
                                loading="lazy"
                                className={`h-full w-full object-cover transition-[filter] duration-250 ${frame.pos}`}
                                style={{ filter: fPreset.cssFilter }}
                              />
                            </span>
                            {fPreset.previewTint && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                                style={{ backgroundColor: fPreset.previewTint }}
                              />
                            )}
                            {flashKey > 0 && (
                              <span
                                key={flashKey}
                                aria-hidden="true"
                                className="animate-duo-flash pointer-events-none absolute inset-0 bg-[#FAF9F6]"
                              />
                            )}
                            <span
                              className={`absolute bottom-2 ${
                                sideIdx === 0 ? 'left-2' : 'right-2'
                              } rounded-[3px] border px-1.5 py-0.5 text-[10px] font-medium leading-none ${
                                frame.isYou
                                  ? 'border-[#181715]/14 bg-[#F4F1EA]/95 text-[#181715]'
                                  : 'border-[#181715]/20 bg-[#181715]/88 text-[#F4F1EA]'
                              }`}
                            >
                              {frame.who}
                            </span>
                          </span>
                        );
                      })}

                      {/* Center hover badge to flip sides */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full bg-[#161513]/82 px-2.5 py-1 font-mono text-[9px] tracking-[0.14em] text-[#F4F1EA] uppercase opacity-0 backdrop-blur-xs transition-opacity duration-200 group-hover/frame:opacity-100"
                      >
                        <ArrowLeftRight className="h-3 w-3" strokeWidth={1.75} />
                        <span>Swap</span>
                      </span>
                    </button>

                    <div className="mt-4 flex items-center justify-center text-center">
                      <span className="font-editorial text-xl italic leading-none">
                        Koma Duo
                      </span>
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Flush Machined Signal Bridge + Friend's Camera Console */}
          <div className="order-3 flex items-center justify-center lg:justify-start">
            <div
              aria-hidden="true"
              className="relative hidden h-[1.5px] min-w-[36px] flex-1 items-center overflow-hidden bg-[#181715]/16 lg:flex xl:min-w-[64px]"
            >
              <span className="animate-duo-ambient-rtl absolute inset-y-0 left-0 w-6 rounded-full bg-[#181715]/45" />
              {friendFlashSeq > 0 && (
                <span
                  key={friendFlashSeq}
                  className="animate-duo-wire-rtl absolute inset-y-0 left-0 w-10 rounded-full bg-[#D9381E]"
                />
              )}
            </div>
            {renderDeviceConsole('friend')}
          </div>
        </div>

        {/* Centered Layout Switcher + Rectangular Cardstock Paper Chips (outside grid so wires touch card edges flush) */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <div
            ref={layoutTabsRef}
            className="relative inline-flex items-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] p-0.5"
          >
            <SlidingPill rect={layoutPillRect} className="bg-[#181715]" />
            {(
              [
                { id: 'alternate', label: 'Alternate 2×2' },
                { id: 'halves', label: 'Halves 1×4' },
                { id: 'together', label: 'Polaroid Together' },
              ] as const
            ).map((tab) => {
              const active = previewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-pill-key={tab.id}
                  onClick={() => handleSelectMode(tab.id)}
                  className={`relative z-10 inline-flex min-h-[34px] items-center rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer sm:px-4 ${
                    active
                      ? 'text-[#F4F1EA]'
                      : 'text-[#57534C] hover:text-[#181715]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <PaperSwatchPillBar
            selectedId={paperFinishId}
            onSelect={handleSelectPaper}
          />
        </div>
      </div>

      {/* Bottom Centered Action Dock */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-3 px-5 sm:px-8">
        <button
          type="button"
          onClick={() => setLiveLoop((v) => !v)}
          aria-pressed={liveLoop}
          className={`tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border px-5 text-xs font-medium cursor-pointer sm:text-[13px] ${
            liveLoop
              ? 'border-[#181715] bg-[#181715] text-[#F4F1EA]'
              : 'border-[#181715]/18 bg-[#EAE5DA]/85 text-[#181715] hover:border-[#181715]/55 hover:bg-[#EAE5DA]'
          }`}
        >
          <LivePhotoIcon active={liveLoop} className="h-4 w-4 flex-shrink-0" />
          <span>Live Photo</span>
        </button>

        <button
          type="button"
          onClick={onEnterDuo}
          className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-7 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
        >
          <Users className="h-4 w-4" strokeWidth={1.75} />
          <span>Start Duo Booth</span>
        </button>
      </div>
    </section>
  );
}
