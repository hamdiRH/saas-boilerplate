import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { IconTile } from '@/components/layout/icon-tile';
import type { IconTone } from '@/components/layout/icon-tile';
import { cn } from '@/utils/cn';

export function StatCard({
  className,
  hint,
  icon,
  label,
  tone,
  value,
}: {
  className?: string;
  hint?: ReactNode;
  icon: LucideIcon;
  label: string;
  tone?: IconTone;
  value: ReactNode;
}) {
  return (
    <div className={cn('surface flex items-center gap-4 rounded-2xl p-5', className)}>
      <IconTile icon={icon} tone={tone} size="lg" />
      <div className="min-w-0">
        <p className="text-muted-foreground truncate text-sm">{label}</p>
        <p className="font-heading text-2xl leading-tight font-semibold tracking-tight">{value}</p>
        {hint ? <p className="text-muted-foreground mt-0.5 truncate text-xs">{hint}</p> : null}
      </div>
    </div>
  );
}
