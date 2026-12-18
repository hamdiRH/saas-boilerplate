import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { IconTile } from '@/components/layout/icon-tile';
import type { IconTone } from '@/components/layout/icon-tile';

export interface TimelineItem {
  at: Date;
  description?: string;
  icon: LucideIcon;
  id: string;
  time: ReactNode;
  title: string;
  tone: IconTone;
}

export function ActivityTimeline({
  emptyLabel,
  items,
}: {
  emptyLabel: string;
  items: TimelineItem[];
}) {
  if (items.length === 0) {
    return <p className="text-muted-foreground text-sm">{emptyLabel}</p>;
  }
  return (
    <ol className="relative space-y-5">
      <span aria-hidden className="bg-border absolute inset-y-2 start-4 w-px" />
      {items.map((item) => (
        <li key={item.id} className="relative flex gap-3">
          <IconTile icon={item.icon} tone={item.tone} size="sm" className="ring-card z-10 ring-4" />
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-sm leading-snug font-medium">{item.title}</p>
            {item.description ? (
              <p className="text-muted-foreground truncate text-xs">{item.description}</p>
            ) : null}
            <time dateTime={item.at.toISOString()} className="text-muted-foreground text-xs">
              {item.time}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}
