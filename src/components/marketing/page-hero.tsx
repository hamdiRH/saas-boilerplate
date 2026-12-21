import type { ReactNode } from 'react';

import { Stagger } from '@/components/motion/motion';
import { Badge } from '@/components/ui/badge';

export function PageHero({
  badge,
  children,
  description,
  title,
}: {
  badge: string;
  children?: ReactNode;
  description?: string;
  title: string;
}) {
  return (
    <div className="hero-glow relative overflow-hidden">
      <div aria-hidden className="neon-grid absolute inset-0" />
      <div aria-hidden className="neon-stars absolute inset-0" />
      <Stagger className="relative mx-auto max-w-3xl px-4 py-16 text-center md:py-20" as="header">
        <Badge variant="outline" className="mb-5">
          {badge}
        </Badge>
        <h1 className="text-gradient-accent text-display font-bold text-balance">{title}</h1>
        {description ? (
          <p className="text-muted-foreground mx-auto mt-4 max-w-xl text-lg text-pretty">
            {description}
          </p>
        ) : null}
        {children}
      </Stagger>
    </div>
  );
}
