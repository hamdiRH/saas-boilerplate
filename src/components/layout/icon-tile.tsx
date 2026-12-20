import type { LucideIcon } from 'lucide-react';

import { cn } from '@/utils/cn';

export type IconTone = 'brand' | 'danger' | 'info' | 'success' | 'teal' | 'warning';

const TONES: Record<IconTone, string> = {
  brand: 'neon-brand tile-soft',
  danger: 'neon-danger tile-soft',
  info: 'neon-info tile-soft',
  success: 'neon-success tile-soft',
  teal: 'neon-teal tile-soft',
  warning: 'neon-warning tile-soft',
};

export const TONE_GLOW: Record<IconTone, string> = {
  brand: 'neon-brand stat-glow',
  danger: 'neon-danger stat-glow',
  info: 'neon-info stat-glow',
  success: 'neon-success stat-glow',
  teal: 'neon-teal stat-glow',
  warning: 'neon-warning stat-glow',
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
      className={cn('inline-grid shrink-0 place-items-center', SIZES[size], TONES[tone], className)}
    >
      <Icon />
    </span>
  );
}
