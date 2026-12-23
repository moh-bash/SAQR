import {cn} from '@/lib/utils/cn';

interface BrandMarkProps {
  className?: string;
}

/**
 * Geometric falcon-globe radar mark for SAQR صقر.
 */
export function BrandMark({className}: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-cyan-400/35 bg-[#090e17]',
        className,
      )}
    >
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
        <circle cx="16" cy="16" r="11" stroke="#22D3EE" strokeWidth="1.8" />
        <ellipse cx="16" cy="16" rx="5.5" ry="11" stroke="#38BDF8" strokeWidth="1.2" opacity="0.7" />
        <line x1="5" y1="16" x2="27" y2="16" stroke="#38BDF8" strokeWidth="1.2" opacity="0.7" />
        <path d="M9 17.5L16 10.5L23 17.5L20.6 19.6L16 15L11.4 19.6L9 17.5Z" fill="#FBBF24" />
      </svg>
    </span>
  );
}
