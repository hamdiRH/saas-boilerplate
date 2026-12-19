import { brand } from '@/config/brand';
import { MARK_LAYERS, MARK_VIEWBOX } from '@/libs/brand-mark';
import { cn } from '@/utils/cn';

const TONES = {
  low: 'fill-mark-low',
  mid: 'fill-mark-mid',
  side: 'fill-mark-side',
  top: 'fill-mark-top',
} as const;

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox={MARK_VIEWBOX} aria-hidden className={cn('logo-mark size-9 shrink-0', className)}>
      {MARK_LAYERS.map((layer) => (
        <path key={layer.tone} d={layer.d} opacity={layer.opacity} className={TONES[layer.tone]} />
      ))}
    </svg>
  );
}

export function Logo({ className, tagline = false }: { className?: string; tagline?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-heading text-lg font-bold tracking-tight">{brand.name}</span>
        {tagline ? (
          <span className="text-muted-foreground mt-1 text-xs tracking-wide">{brand.tagline}</span>
        ) : null}
      </span>
    </span>
  );
}
