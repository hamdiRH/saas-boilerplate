import type { Route } from 'next';

import { Link } from '@/i18n/navigation';
import { cn } from '@/utils/cn';

export interface FilterTab {
  active: boolean;
  count?: number;
  href: string;
  key: string;
  label: string;
}

export function FilterTabs({ items, label }: { items: FilterTab[]; label: string }) {
  return (
    <nav
      aria-label={label}
      className="bg-field border-border inline-flex flex-wrap gap-1 rounded-xl border p-1"
    >
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href as Route}
          aria-current={item.active ? 'page' : undefined}
          className={cn(
            'text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2',
            item.active && 'bg-brand-soft text-foreground ring-brand/30 ring-1 ring-inset',
          )}
        >
          {item.label}
          {item.count === undefined ? null : (
            <span className="text-muted-foreground text-xs tabular-nums">{item.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
