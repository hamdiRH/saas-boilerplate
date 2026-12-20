import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { IconTile } from '@/components/layout/icon-tile';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="hero-glow border-brand/30 bg-card/40 flex flex-col items-center rounded-2xl border border-dashed p-10 text-center">
      <IconTile icon={Icon} size="lg" className="mb-4" />
      <h2 className="font-heading font-semibold">{title}</h2>
      {description ? (
        <p className="text-muted-foreground mt-1 max-w-sm text-sm">{description}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
