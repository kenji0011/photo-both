import { useEffect, useRef, useState } from 'react';

interface SubtleNumberProps {
  value: number;
  /** Zero-pad integer digits to at least this width (e.g. 2 -> "01") */
  padStart?: number;
  /** Optional static suffix rendered after digits (e.g. "%") */
  suffix?: string;
  className?: string;
}

/**
 * In-place directional digit cross-fade per transitions.dev `36-number-subtle-change`.
 * Only the digits that changed animate up/down with a soft micro-blur; unchanged
 * digits stay completely still and tabular widths never shift.
 */
export function SubtleNumber({
  value,
  padStart = 0,
  suffix = '',
  className = '',
}: SubtleNumberProps) {
  const format = (n: number) =>
    padStart > 0 ? String(n).padStart(padStart, '0') : String(n);

  const formatted = format(value);
  const prevValueRef = useRef(value);
  const prevStrRef = useRef(formatted);
  const [animState, setAnimState] = useState<{
    prev: string;
    dir: 1 | -1;
    seq: number;
  }>({ prev: formatted, dir: 1, seq: 0 });

  useEffect(() => {
    if (value === prevValueRef.current) return;
    const dir: 1 | -1 = value >= prevValueRef.current ? 1 : -1;
    const prevStr = prevStrRef.current;
    prevValueRef.current = value;
    prevStrRef.current = formatted;
    setAnimState((s) => ({ prev: prevStr, dir, seq: s.seq + 1 }));
  }, [formatted, value]);

  const chars = [...formatted];
  const prevChars = [...animState.prev];
  const sameLength = prevChars.length === chars.length;
  const isAnimating = animState.seq > 0;

  return (
    <span
      className={`t-subtle-number ${isAnimating ? 'is-animating' : ''} ${className}`}
      style={{ '--subtle-dir': animState.dir } as React.CSSProperties}
      aria-label={`${formatted}${suffix}`}
    >
      {chars.map((ch, i) => {
        const unchanged = !isAnimating || (sameLength && prevChars[i] === ch);
        if (unchanged) {
          return (
            <span key={`static-${i}`} aria-hidden="true">
              {ch}
            </span>
          );
        }
        return (
          <span key={`slot-${i}-${animState.seq}`} className="t-subtle-slot">
            {sameLength && (
              <span className="t-subtle-old" aria-hidden="true">
                {prevChars[i]}
              </span>
            )}
            <span className="t-subtle-new" aria-hidden="true">
              {ch}
            </span>
          </span>
        );
      })}
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}
