import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface HoverTipProps {
  text: string;
  children: React.ReactNode;
  className?: string;
}

interface TipCoords {
  left: number;
  top: number;
  placement: 'top' | 'bottom';
}

const FIRST_OPEN_DELAY_MS = 220;
const WARM_GROUP_WINDOW_MS = 420;

// Shared tooltip group state: once one tooltip has opened, hovering an adjacent
// control within the warm window skips both delay and entrance animation.
let lastTooltipCloseMs = 0;

function supportsFineHover(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(pointer: coarse)').matches
  );
}

/**
 * Editorial portal-rendered hover tooltip anchored cleanly to its trigger button.
 * - Origin-aware micro-scale entrance on first hover (never from scale 0)
 * - Instant, non-animated handoff when moving directly to an adjacent tooltip
 * - Strictly disabled on touch/mobile devices
 */
export function HoverTip({ text, children, className }: HoverTipProps) {
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const lastInputTouchRef = useRef(false);
  const openTimerRef = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [animateEnter, setAnimateEnter] = useState(true);
  const [coords, setCoords] = useState<TipCoords | null>(null);

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const updatePosition = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedWidth = Math.min(250, Math.max(150, text.length * 6.5 + 24));
    const margin = 12;

    const rawCenterX = rect.left + rect.width / 2;
    const clampedLeft = Math.max(
      margin + estimatedWidth / 2,
      Math.min(window.innerWidth - margin - estimatedWidth / 2, rawCenterX),
    );

    const preferTop = rect.top > 72;
    setCoords({
      left: clampedLeft,
      top: preferTop ? rect.top - 8 : rect.bottom + 8,
      placement: preferTop ? 'top' : 'bottom',
    });
  }, [text]);

  const handlePointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') {
      lastInputTouchRef.current = true;
      clearOpenTimer();
      setOpen(false);
      return;
    }
    lastInputTouchRef.current = false;
    if (!supportsFineHover()) return;

    clearOpenTimer();
    const isWarm = Date.now() - lastTooltipCloseMs < WARM_GROUP_WINDOW_MS;
    if (isWarm) {
      updatePosition();
      setAnimateEnter(false);
      setOpen(true);
      return;
    }

    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      updatePosition();
      setAnimateEnter(true);
      setOpen(true);
    }, FIRST_OPEN_DELAY_MS);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    clearOpenTimer();
    if (e.pointerType !== 'mouse') {
      lastInputTouchRef.current = true;
    }
    setOpen(false);
  };

  const handleFocus = (e: React.FocusEvent) => {
    if (lastInputTouchRef.current || !supportsFineHover()) return;
    const target = e.target as HTMLElement | null;
    if (!target || !target.matches(':focus-visible')) return;
    clearOpenTimer();
    updatePosition();
    setAnimateEnter(true);
    setOpen(true);
  };

  const handleClose = () => {
    clearOpenTimer();
    if (open) {
      lastTooltipCloseMs = Date.now();
    }
    setOpen(false);
  };

  useEffect(() => {
    return () => clearOpenTimer();
  }, [clearOpenTimer]);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => setOpen(false);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  const animClass = animateEnter
    ? coords?.placement === 'top'
      ? 'animate-tip-pop-top'
      : 'animate-tip-pop-bottom'
    : '';

  return (
    <span
      ref={anchorRef}
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      onPointerLeave={handleClose}
      onFocus={handleFocus}
      onBlur={handleClose}
      className={className ?? 'inline-flex'}
    >
      {children}
      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            className={`${animClass} pointer-events-none fixed z-[70] max-w-[250px] rounded-lg border border-[#2E2B27] bg-[#161513] px-3 py-1.5 text-center text-xs leading-snug text-[#F4F1EA] shadow-[0_2px_6px_rgba(22,21,19,0.2),0_8px_20px_-4px_rgba(22,21,19,0.34)]`}
            style={{
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              transformOrigin:
                coords.placement === 'top' ? 'bottom center' : 'top center',
              transform:
                coords.placement === 'top'
                  ? 'translate(-50%, -100%)'
                  : 'translate(-50%, 0)',
            }}
          >
            {text}
          </div>,
          document.body,
        )}
    </span>
  );
}
