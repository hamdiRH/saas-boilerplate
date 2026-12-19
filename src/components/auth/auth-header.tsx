import type { LucideIcon } from 'lucide-react';

import { cn } from '@/utils/cn';

type Tone = 'brand' | 'info' | 'success' | 'teal' | 'warning';

const NEON: Record<Tone, string> = {
  brand: 'neon-brand',
  info: 'neon-info',
  success: 'neon-success',
  teal: 'neon-teal',
  warning: 'neon-warning',
};

export function AuthHeader({
  description,
  icon: Icon,
  title,
  tone = 'brand',
}: {
  description: string;
  icon: LucideIcon;
  title: string;
  tone?: Tone;
}) {
  return (
    <header className="space-y-4 text-center">
      <span
        aria-hidden
        className={cn('neon-tile mx-auto grid size-14 place-items-center rounded-2xl', NEON[tone])}
      >
        <Icon className="neon-icon size-7" strokeWidth={2} />
      </span>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm text-balance">{description}</p>
      </div>
    </header>
  );
}
