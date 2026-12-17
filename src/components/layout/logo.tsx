import { useId } from 'react';

import { brand } from '@/config/brand';
import { cn } from '@/utils/cn';

function LogoMark({ className }: { className?: string }) {
  const gradient = useId();
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-8', className)}>
      <defs>
        <linearGradient id={gradient} x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--color-brand)" />
          <stop offset="1" stopColor="var(--color-primary)" />
        </linearGradient>
      </defs>
      <path
        d="M5 27V6.5C5 4.6 7.4 3.7 8.6 5.1L23 22V5.5c0-.8.7-1.5 1.5-1.5h2c.8 0 1.5.7 1.5 1.5v20c0 1.9-2.4 2.8-3.6 1.4L10 10.5V27c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1Z"
        fill={`url(#${gradient})`}
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-semibold', className)}>
      <LogoMark />
      <span className="font-heading text-lg tracking-wider uppercase">{brand.name}</span>
    </span>
  );
}
