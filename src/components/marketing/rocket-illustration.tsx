import { useId } from 'react';

import { cn } from '@/utils/cn';

export function RocketIllustration({ className }: { className?: string }) {
  const id = useId();
  const body = `${id}-body`;
  const flame = `${id}-flame`;

  return (
    <svg
      viewBox="0 0 128 128"
      aria-hidden
      className={cn('text-brand neon-line overflow-visible', className)}
    >
      <defs>
        <linearGradient id={body} x1="40" y1="20" x2="96" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--color-primary-foreground)" />
          <stop offset="1" stopColor="var(--color-brand)" />
        </linearGradient>
        <linearGradient id={flame} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--color-warning)" />
          <stop offset="1" stopColor="var(--color-destructive)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse
        cx="64"
        cy="70"
        rx="54"
        ry="20"
        fill="none"
        stroke="var(--color-brand)"
        strokeOpacity="0.35"
        transform="rotate(-24 64 70)"
      />
      <circle cx="64" cy="64" r="46" fill="var(--color-brand)" fillOpacity="0.14" />
      <path d="M52 92 64 124 76 92Z" fill={`url(#${flame})`} />
      <path d="M44 74 28 92l20-4ZM84 74l16 18-20-4Z" fill="var(--color-primary)" />
      <path d="M64 10c14 14 22 34 20 62l-6 20H50l-6-20c-2-28 6-48 20-62Z" fill={`url(#${body})`} />
      <circle cx="64" cy="48" r="9" fill="var(--color-background)" />
      <circle cx="64" cy="48" r="5.5" fill="var(--color-info)" />
      <path d="M50 92h28v6H50Z" fill="var(--color-primary)" />
      <circle cx="108" cy="30" r="2.5" fill="var(--color-primary-foreground)" />
      <circle cx="18" cy="48" r="1.8" fill="var(--color-primary-foreground)" fillOpacity="0.7" />
    </svg>
  );
}
