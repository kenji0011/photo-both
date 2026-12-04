interface PolaroidIconProps {
  className?: string;
}

/**
 * Minimalist editorial Polaroid instant-frame vector icon matching Lucide stroke weight.
 */
export function PolaroidIcon({ className = 'h-4 w-4' }: PolaroidIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="2.5" width="16" height="19" rx="2" />
      <rect x="7" y="5.5" width="10" height="9.5" rx="0.75" />
      <line x1="9.5" y1="18.25" x2="14.5" y2="18.25" />
    </svg>
  );
}
