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

function supportsFineHover(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(pointer: coarse)').matches
  );
}

/**
 * Editorial portal-rendered hover tooltip anchored cleanly to its trigger button.
 * Strictly disabled on touch/mobile devices so tooltips never pop up or linger on tap.
 */
export function HoverTip({ text, children, className }: HoverTipProps) {
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const lastInputTouchRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<TipCoords | null>(null);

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
      setOpen(false);
      return;
    }
    lastInputTouchRef.current = false;
    if (!supportsFineHover()) return;
    updatePosition();
    setOpen(true);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') {
      lastInputTouchRef.current = true;
      setOpen(false);
    }
  };

  const handleFocus = (e: React.FocusEvent) => {
    if (lastInputTouchRef.current || !supportsFineHover()) return;
    const target = e.target as HTMLElement | null;
    if (!target || !target.matches(':focus-visible')) return;
    updatePosition();
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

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
            className="animate-tip-pop pointer-events-none fixed z-[70] max-w-[250px] rounded-lg border border-[#2E2B27] bg-[#161513] px-3 py-1.5 text-center text-xs leading-snug text-[#F4F1EA] shadow-[0_6px_18px_rgba(22,21,19,0.28)]"
            style={{
              left: `${coords.left}px`,
              top: `${coords.top}px`,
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
