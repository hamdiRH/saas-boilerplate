import { useId } from 'react';

import { brand } from '@/config/brand';
import { MARK_GLYPH, MARK_GLYPH_TRANSFORM } from '@/libs/brand-mark';
import { cn } from '@/utils/cn';

function LogoMark({ className }: { className?: string }) {
  const id = useId();
  const tile = `${id}-tile`;
  const glyph = `${id}-glyph`;
  const shine = `${id}-shine`;

  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('shadow-glow size-9 rounded-lg', className)}>
      <defs>
        <linearGradient id={tile} x1="2" y1="0" x2="30" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--color-brand)" />
          <stop offset="1" stopColor="var(--color-primary)" />
        </linearGradient>
        <linearGradient id={glyph} x1="0" y1="4" x2="0" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--color-primary-foreground)" />
          <stop offset="1" stopColor="var(--color-primary-foreground)" stopOpacity="0.72" />
        </linearGradient>
        <radialGradient id={shine} cx="0.2" cy="0" r="1">
          <stop stopColor="var(--color-primary-foreground)" stopOpacity="0.45" />
          <stop offset="0.6" stopColor="var(--color-primary-foreground)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${tile})`} />
      <rect width="32" height="32" rx="8" fill={`url(#${shine})`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        fill="none"
        stroke="var(--color-primary-foreground)"
        strokeOpacity="0.28"
      />
      <path d={MARK_GLYPH} transform={MARK_GLYPH_TRANSFORM} fill={`url(#${glyph})`} />
      <circle cx="25.6" cy="6.4" r="1.7" fill="var(--color-primary-foreground)" />
      <circle
        cx="25.6"
        cy="6.4"
        r="3.2"
        fill="none"
        stroke="var(--color-primary-foreground)"
        strokeOpacity="0.35"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-semibold', className)}>
      <LogoMark />
      <span className="font-heading text-lg tracking-widest uppercase">{brand.name}</span>
    </span>
  );
}
