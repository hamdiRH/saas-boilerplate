import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { IconTile } from '@/components/layout/icon-tile';
import type { IconTone } from '@/components/layout/icon-tile';

export function PageHeader({
  title,
  description,
  actions,
  badge,
  icon,
  tone,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  badge?: ReactNode;
  icon?: LucideIcon;
  tone?: IconTone;
}) {
  return (
    <div className="hero-glow panel-glow border-brand/20 bg-card/50 relative mb-6 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border p-5 sm:p-6">
      <div className="flex min-w-0 items-center gap-4">
        {icon ? (
          <IconTile icon={icon} tone={tone} size="lg" className="hidden sm:inline-grid" />
        ) : null}
        <div className="min-w-0">
          {badge ? <div className="mb-2">{badge}</div> : null}
          <h1 className="text-title font-semibold">{title}</h1>
          {description ? <p className="text-muted-foreground mt-1 text-sm">{description}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
