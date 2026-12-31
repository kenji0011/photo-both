import { RotateCw, Upload } from 'lucide-react';
import { StickerSvg } from './StickerSvg';

interface StudioTipVisualProps {
  tipNumber: string;
}

/**
 * Editorial miniature visual stages for the 8 Studio Tips cards on `#/tips`.
 * Each visual demonstrates the tip at a glance using KOMA Booth's actual
 * sample portraits, aspect diagrams, and vector stickers—zero generic stock art.
 */
export function StudioTipVisual({ tipNumber }: StudioTipVisualProps) {
  switch (tipNumber) {
    /* 01 — Soft, even light (portrait + 4 screen fill light swatches) */
    case '01':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[142px] items-center justify-center overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#161513] p-3"
        >
          {/* Soft warm studio glow */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(255, 241, 214, 0.24) 0%, transparent 68%)',
            }}
          />
          <div className="relative flex items-center gap-3.5">
            <div className="relative h-[92px] w-[112px] overflow-hidden rounded-[8px] border border-[#F4F1EA]/20 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.8)]">
              <img
                src="/sample/pose-1.jpg"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover brightness-[1.06] contrast-[0.98]"
              />
              <span
                className="pointer-events-none absolute inset-0"
                style={{
                  boxShadow: 'inset 0 0 22px rgba(255, 244, 224, 0.35)',
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              {[
                { label: 'Softbox', swatch: '#FFFDF8', active: true },
                { label: 'Warm', swatch: '#F7D7A8', active: false },
                { label: 'Studio', swatch: '#EAE5DA', active: false },
                { label: 'Darkroom', swatch: '#2A2724', active: false },
              ].map((mode) => (
                <div
                  key={mode.label}
                  className={`flex items-center gap-2 rounded-[6px] border px-2 py-1 font-mono text-[9.5px] tracking-[0.06em] ${
                    mode.active
                      ? 'border-[#F4F1EA]/50 bg-[#F4F1EA]/12 text-[#FAF9F6]'
                      : 'border-[#F4F1EA]/12 bg-[#1E1C19]/80 text-[#A09B92]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 flex-shrink-0 rounded-[2px] border border-black/25"
                    style={{ backgroundColor: mode.swatch }}
                  />
                  <span>{mode.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    /* 02 — Frame for your chosen cut (4:3, 4:5, 1:1 headroom crop guides) */
    case '02':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[142px] items-center justify-center gap-3.5 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#EAE5DA]/75 px-4"
        >
          {[
            { ratio: '4:3', w: 'w-[78px]', h: 'h-[60px]', cut: '4-CUT' },
            { ratio: '4:5', w: 'w-[58px]', h: 'h-[72px]', cut: '6-CUT' },
            { ratio: '1:1', w: 'w-[66px]', h: 'h-[66px]', cut: 'POLAROID' },
          ].map((frame) => (
            <div key={frame.ratio} className="flex flex-col items-center gap-1.5">
              <div
                className={`relative ${frame.w} ${frame.h} overflow-hidden rounded-[5px] border border-[#181715]/28 bg-[#FAF9F6] shadow-[0_6px_14px_-8px_rgba(24,23,21,0.3)]`}
              >
                {/* Headroom safe-margin dashed line */}
                <div className="absolute inset-x-0 top-[20%] border-t border-dashed border-[#D9381E]/65" />
                {/* Minimal portrait silhouette centered below headroom */}
                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
                  <span className="h-3.5 w-3.5 rounded-full bg-[#181715]/16" />
                  <span className="mt-1 h-5 w-9 rounded-t-full bg-[#181715]/14" />
                </div>
                <span className="absolute top-1 left-1.5 font-mono text-[8px] font-semibold text-[#D9381E]">
                  {frame.ratio}
                </span>
              </div>
              <span className="font-mono text-[9px] tracking-[0.1em] text-[#57534C]">
                {frame.cut}
              </span>
            </div>
          ))}
        </div>
      );

    /* 03 — Match timer to your crowd (3s / 5s / Manual + single-frame retake strip) */
    case '03':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[142px] items-center justify-center gap-5 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#161513] px-4"
        >
          {/* Countdown dial */}
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-[58px] w-[58px] items-center justify-center rounded-full border border-[#F4F1EA]/25 bg-[#1E1C19]">
              <span className="font-editorial text-[28px] leading-none text-[#FAF9F6] tabular-nums">
                3
              </span>
            </div>
            <div className="flex items-center gap-1 font-mono text-[9px] tracking-[0.08em]">
              <span className="rounded-[3px] bg-[#D9381E] px-1.5 py-0.5 text-[#FAF9F6]">
                3s
              </span>
              <span className="rounded-[3px] border border-[#F4F1EA]/15 px-1.5 py-0.5 text-[#A09B92]">
                5s
              </span>
              <span className="rounded-[3px] border border-[#F4F1EA]/15 px-1.5 py-0.5 text-[#A09B92]">
                MAN
              </span>
            </div>
          </div>

          {/* Mini contact sheet showing single-frame retake */}
          <div className="flex flex-col gap-1 rounded-[7px] border border-[#F4F1EA]/14 bg-[#FAF9F6] p-1.5 shadow-[0_10px_22px_-10px_rgba(0,0,0,0.75)]">
            <div className="grid grid-cols-2 gap-1">
              {['/sample/pose-1.jpg', '/sample/pose-2.jpg', '/sample/pose-3.jpg', '/sample/pose-4.jpg'].map(
                (src, idx) => (
                  <div
                    key={src}
                    className={`relative h-[36px] w-[44px] overflow-hidden rounded-[2px] ${
                      idx === 1 ? 'ring-1.5 ring-[#D9381E]' : ''
                    }`}
                  >
                    <img
                      src={src}
                      alt=""
                      loading="lazy"
                      className={`h-full w-full object-cover ${
                        idx === 1 ? 'opacity-65' : ''
                      }`}
                    />
                    {idx === 1 && (
                      <span className="absolute inset-0 flex items-center justify-center bg-[#161513]/45 font-mono text-[7.5px] font-semibold tracking-[0.06em] text-[#FAF9F6]">
                        RETAKE
                      </span>
                    )}
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      );

    /* 04 — Move naturally for Live Photo (3-frame rolling burst filmstrip) */
    case '04':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[142px] flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#161513] px-4"
        >
          <div className="flex items-center gap-1.5">
            {[
              { src: '/sample/pose-1.jpg', t: '-1.0s', active: false },
              { src: '/sample/pose-2.jpg', t: '-0.5s', active: false },
              { src: '/sample/pose-3.jpg', t: 'SNAP', active: true },
            ].map((frame) => (
              <div
                key={frame.t}
                className={`relative h-[74px] w-[76px] overflow-hidden rounded-[6px] border ${
                  frame.active
                    ? 'border-[#D9381E] shadow-[0_0_0_1px_rgba(217,56,30,0.45)]'
                    : 'border-[#F4F1EA]/16 opacity-80'
                }`}
              >
                <img
                  src={frame.src}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute bottom-1 left-1 rounded-[2px] px-1 py-0.5 font-mono text-[8px] leading-none tracking-[0.06em] ${
                    frame.active
                      ? 'bg-[#D9381E] text-[#FAF9F6]'
                      : 'bg-[#161513]/75 text-[#C4BEB4]'
                  }`}
                >
                  {frame.t}
                </span>
              </div>
            ))}
          </div>

          {/* 1.5s rolling motion bar */}
          <div className="flex w-[240px] items-center gap-2">
            <span className="font-mono text-[9px] font-semibold tracking-[0.1em] text-[#E5C478]">
              LIVE 1.5s
            </span>
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#F4F1EA]/14">
              <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-[#E5C478] to-[#D9381E]" />
            </div>
          </div>
        </div>
      );

    /* 05 — Live face filters (portrait with tracking brackets + prop chips) */
    case '05':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[142px] items-center justify-center gap-4 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#161513] px-4"
        >
          <div className="relative h-[96px] w-[114px] overflow-hidden rounded-[8px] border border-[#F4F1EA]/18">
            <img
              src="/sample/pose-4.jpg"
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
            {/* Face tracking L-brackets */}
            <div className="pointer-events-none absolute inset-x-5 top-3 bottom-5">
              <span className="absolute top-0 left-0 h-2.5 w-2.5 border-t-[1.5px] border-l-[1.5px] border-[#E5C478]" />
              <span className="absolute top-0 right-0 h-2.5 w-2.5 border-t-[1.5px] border-r-[1.5px] border-[#E5C478]" />
              <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-[1.5px] border-l-[1.5px] border-[#E5C478]" />
              <span className="absolute right-0 bottom-0 h-2.5 w-2.5 border-r-[1.5px] border-b-[1.5px] border-[#E5C478]" />
            </div>
            <span className="absolute right-1.5 bottom-1.5 rounded-[2px] bg-[#161513]/80 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.08em] text-[#E5C478]">
              UP TO 4 FACES
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {(['kitty-face', 'heart-glasses', 'angel-halo', 'ribbon-bow'] as const).map(
              (id) => (
                <div
                  key={id}
                  className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#F4F1EA]/14 bg-[#1E1C19]"
                >
                  <StickerSvg stickerId={id} className="h-7 w-7" />
                </div>
              ),
            )}
          </div>
        </div>
      );

    /* 06 — Fine-tune stickers (mini card with selected sticker + transform handle) */
    case '06':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[142px] items-center justify-center gap-4 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#EAE5DA]/75 px-4"
        >
          {/* Mini photocard with active sticker selection box */}
          <div className="relative h-[106px] w-[86px] rounded-[5px] border border-[#181715]/14 bg-[#FAF9F6] p-1.5 shadow-[0_10px_20px_-10px_rgba(24,23,21,0.35)]">
            <div className="h-[74px] w-full overflow-hidden rounded-[2px]">
              <img
                src="/sample/pose-2.jpg"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-1.5 flex justify-center">
              <span className="font-editorial text-[8px] italic text-[#57534C]">
                Koma
              </span>
            </div>

            {/* Selected sticker with dashed transform frame + corner handle */}
            <div className="absolute -top-2 -right-3 flex h-11 w-11 -rotate-6 items-center justify-center rounded-[5px] border border-dashed border-[#D9381E] bg-[#FAF9F6]/70 backdrop-blur-[1px]">
              <StickerSvg stickerId="ribbon-bow" className="h-8 w-8" />
              <span className="absolute -right-2 -bottom-2 flex h-4 w-4 items-center justify-center rounded-full border border-[#FAF9F6] bg-[#181715] text-[#FAF9F6] shadow-sm">
                <RotateCw className="h-2.5 w-2.5" strokeWidth={2.2} />
              </span>
            </div>
          </div>

          {/* Secondary sticker tray preview */}
          <div className="flex flex-col gap-1.5">
            <span className="font-mono text-[9px] tracking-[0.1em] text-[#57534C] uppercase">
              70 Stickers
            </span>
            <div className="flex items-center gap-1.5">
              {(['sparkle-star', 'cherry-pair', 'butterfly'] as const).map(
                (id) => (
                  <div
                    key={id}
                    className="flex h-9 w-9 items-center justify-center rounded-[7px] border border-[#181715]/10 bg-[#FAF9F6]"
                  >
                    <StickerSvg stickerId={id} className="h-6 w-6" />
                  </div>
                ),
              )}
            </div>
            <span className="font-mono text-[9px] text-[#57534C]">
              Pinch, twist &amp; drag
            </span>
          </div>
        </div>
      );

    /* 07 — Upload gallery photos (dashed dropzone + fanned snapshots) */
    case '07':
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[142px] items-center justify-center overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#EAE5DA]/75 p-3"
        >
          <div className="flex h-full w-full items-center justify-center gap-4 rounded-[10px] border border-dashed border-[#181715]/25 bg-[#FAF9F6]/70 px-4">
            <div className="relative flex h-[76px] w-[104px] items-center justify-center">
              <div className="absolute left-1 h-[68px] w-[58px] -rotate-6 overflow-hidden rounded-[4px] border-2 border-[#FAF9F6] bg-[#161513] shadow-[0_8px_16px_-8px_rgba(24,23,21,0.4)]">
                <img
                  src="/sample/pose-3.jpg"
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute right-1 h-[68px] w-[58px] rotate-6 overflow-hidden rounded-[4px] border-2 border-[#FAF9F6] bg-[#161513] shadow-[0_8px_16px_-8px_rgba(24,23,21,0.4)]">
                <img
                  src="/sample/pose-1.jpg"
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col items-start gap-1">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#181715]/16 bg-[#FAF9F6] text-[#181715]">
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <span className="font-mono text-[10px] font-medium tracking-[0.06em] text-[#181715]">
                JPG · PNG · WEBP
              </span>
              <span className="font-mono text-[9px] text-[#57534C]">
                Drop or pick from gallery
              </span>
            </div>
          </div>
        </div>
      );

    /* 08 — Duo Booth (paired split-frame portraits + room code) */
    case '08':
    default:
      return (
        <div
          aria-hidden="true"
          className="relative flex h-[142px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] border border-[#181715]/10 bg-[#161513] px-4"
        >
          <div className="flex items-center gap-1.5 rounded-[7px] bg-[#FAF9F6] p-1.5 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.85)]">
            <div className="relative h-[72px] w-[86px] overflow-hidden rounded-[3px]">
              <img
                src="/sample/duo-you-1.jpg"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#161513]/75 px-1.5 py-0.5 font-mono text-[7.5px] tracking-[0.08em] text-[#FAF9F6]">
                YOU
              </span>
            </div>
            <div className="relative h-[72px] w-[86px] overflow-hidden rounded-[3px]">
              <img
                src="/sample/duo-friend-1.jpg"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#161513]/75 px-1.5 py-0.5 font-mono text-[7.5px] tracking-[0.08em] text-[#FAF9F6]">
                FRIEND
              </span>
            </div>
          </div>

          <span className="font-mono text-[10px] tracking-[0.16em] text-[#E5C478] tabular-nums">
            ROOM · 7X4-K9M
          </span>
        </div>
      );
  }
}
