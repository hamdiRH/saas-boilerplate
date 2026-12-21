import { Fingerprint, KeyRound, Lock, ShieldCheck } from 'lucide-react';

import { Float } from '@/components/motion/motion';
import { cn } from '@/utils/cn';

const CODE_DOTS = ['a', 'b', 'c', 'd', 'e', 'f'];

export function AuthIllustration({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('relative mx-auto aspect-square w-full max-w-sm', className)}>
      <div className="hero-orb absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-90" />
      <div className="hero-orb absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-60 opacity-50" />

      <div className="surface neon-panel neon-brand absolute start-1/2 top-1/2 grid size-40 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-3xl backdrop-blur">
        <ShieldCheck className="neon-icon text-brand size-20" strokeWidth={1.5} />
      </div>

      <Float className="surface neon-panel neon-info absolute start-0 top-6 flex items-center gap-3 rounded-2xl p-3 backdrop-blur">
        <span className="neon-tile neon-info grid size-10 place-items-center rounded-xl">
          <Fingerprint className="neon-icon size-5" />
        </span>
        <span className="grid gap-1.5">
          <span className="bg-foreground/60 h-1.5 w-16 rounded-full" />
          <span className="bg-foreground/25 h-1.5 w-10 rounded-full" />
        </span>
      </Float>

      <Float
        className="surface neon-panel neon-success absolute end-0 bottom-10 rounded-2xl p-3 backdrop-blur"
        delay={2}
      >
        <div className="flex items-center gap-2">
          <KeyRound className="neon-icon text-success size-4" />
          <span className="bg-foreground/40 h-1.5 w-12 rounded-full" />
        </div>
        <div className="mt-3 flex gap-1.5">
          {CODE_DOTS.map((key) => (
            <span key={key} className="bg-success size-2 rounded-full" />
          ))}
        </div>
      </Float>

      <Float
        className="neon-tile neon-warning absolute start-4 bottom-4 grid size-12 place-items-center rounded-full"
        as="span"
        delay={1}
      >
        <Lock className="neon-icon size-5" />
      </Float>
    </div>
  );
}
