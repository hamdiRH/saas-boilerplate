import { Boxes, FolderKanban, Search, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/utils/cn';

const ROWS: { icon: LucideIcon; tone: string; width: string }[] = [
  { icon: Boxes, tone: 'neon-info', width: 'w-2/3' },
  { icon: FolderKanban, tone: 'neon-warning', width: 'w-1/2' },
  { icon: Zap, tone: 'neon-brand', width: 'w-3/5' },
];

export function DevIllustration({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('relative mx-auto w-full max-w-lg', className)}>
      <div className="glass-panel absolute inset-x-8 -top-4 h-full -rotate-3 rounded-2xl opacity-40" />
      <div className="glass-panel absolute inset-x-4 -top-2 h-full -rotate-1 rounded-2xl opacity-70" />
      <div className="glass-panel shadow-glow relative rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <span className="bg-foreground/80 h-2.5 w-24 rounded-full" />
          <span className="bg-muted ms-auto h-1.5 w-16 rounded-full" />
        </div>
        <div className="bg-field text-muted-foreground mt-4 flex h-9 items-center gap-2 rounded-lg px-3">
          <Search className="size-4" />
          <span className="bg-muted h-1.5 w-28 rounded-full" />
        </div>
        <ul className="mt-4 space-y-3">
          {ROWS.map(({ icon: Icon, tone, width }) => (
            <li
              key={tone}
              className="bg-field border-border flex items-center gap-3 rounded-xl border p-3"
            >
              <span className={cn('neon-tile grid size-10 place-items-center rounded-xl', tone)}>
                <Icon className="neon-icon size-5" />
              </span>
              <span className="grid flex-1 gap-1.5">
                <span className={cn('bg-foreground/70 h-2 rounded-full', width)} />
                <span className="bg-muted h-1.5 w-1/3 rounded-full" />
              </span>
              <span className="bg-success/20 h-5 w-12 rounded-full" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
