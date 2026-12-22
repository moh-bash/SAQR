import {cn} from '@/lib/utils/cn';

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({className}: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('h-5 w-5 shrink-0', className)}
    >
      <circle cx="12" cy="12" r="9" className="stroke-primary" strokeWidth="1.6" />
      <ellipse cx="12" cy="12" rx="4.2" ry="9" className="stroke-accent-cyan" strokeWidth="1.4" />
      <line x1="3.2" y1="12" x2="20.8" y2="12" className="stroke-primary/70" strokeWidth="1.3" />
      <circle cx="12" cy="12" r="1.6" className="fill-accent-cyan" />
    </svg>
  );
}
