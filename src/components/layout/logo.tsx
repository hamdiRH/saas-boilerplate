import { brand } from '@/config/brand';
import { cn } from '@/utils/cn';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold', className)}>
      <span
        aria-hidden
        className="bg-primary text-primary-foreground grid size-7 place-items-center rounded-md text-sm"
      >
        {brand.name.slice(0, 1).toUpperCase()}
      </span>
      <span>{brand.name}</span>
    </span>
  );
}
