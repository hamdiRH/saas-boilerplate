import type { LucideIcon } from 'lucide-react';

import { cn } from '@/utils/cn';

export type IconTone = 'brand' | 'danger' | 'info' | 'success' | 'teal' | 'warning';

const TONES: Record<IconTone, string> = {
  brand: 'bg-brand-soft text-brand ring-brand/25',
  danger: 'bg-destructive/15 text-destructive ring-destructive/25',
  info: 'bg-info/15 text-info ring-info/25',
  success: 'bg-success/15 text-success ring-success/25',
  teal: 'bg-teal/15 text-teal ring-teal/25',
  warning: 'bg-warning/15 text-warning ring-warning/25',
};

const SIZES = {
  lg: 'size-14 rounded-2xl [&_svg]:size-7',
  md: 'size-11 rounded-xl [&_svg]:size-5',
  sm: 'size-8 rounded-lg [&_svg]:size-4',
} as const;

export function IconTile({
  className,
  icon: Icon,
  size = 'md',
  tone = 'brand',
}: {
  className?: string;
  icon: LucideIcon;
  size?: keyof typeof SIZES;
  tone?: IconTone;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid shrink-0 place-items-center ring-1 ring-inset',
        SIZES[size],
        TONES[tone],
        className,
      )}
    >
      <Icon />
    </span>
  );
}
