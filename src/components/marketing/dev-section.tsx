import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { DevIllustration } from '@/components/marketing/dev-illustration';
import { Reveal } from '@/components/motion/motion';
import { Badge } from '@/components/ui/badge';

const POINTS = ['typescript', 'database', 'check'] as const;
const COMMANDS = ['pnpm setup:env', 'pnpm dev', 'pnpm check'];

export function DevSection() {
  const t = useTranslations('marketing.dev');

  return (
    <Reveal
      className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 lg:grid-cols-2"
      as="section"
    >
      <DevIllustration />
      <div>
        <Badge variant="outline" className="mb-5">
          {t('badge')}
        </Badge>
        <h2 className="text-title font-bold text-balance md:text-4xl">
          {t('titleLead')} <span className="text-gradient-accent">{t('titleAccent')}</span>
        </h2>
        <p className="text-muted-foreground mt-4 max-w-lg text-pretty">{t('body')}</p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <ul className="space-y-3 text-sm font-medium">
            {POINTS.map((key) => (
              <li key={key} className="flex items-center gap-2.5">
                <Check aria-hidden className="text-brand size-4 shrink-0" />
                {t(`points.${key}`)}
              </li>
            ))}
          </ul>
          <div className="glass-panel rounded-xl p-4" aria-hidden>
            <div className="mb-3 flex gap-1.5">
              <span className="bg-destructive size-2.5 rounded-full" />
              <span className="bg-warning size-2.5 rounded-full" />
              <span className="bg-success size-2.5 rounded-full" />
            </div>
            <pre className="font-mono text-sm leading-7">
              {COMMANDS.map((command) => (
                <code key={command} className="block">
                  <span className="text-brand">$ </span>
                  {command}
                </code>
              ))}
            </pre>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
