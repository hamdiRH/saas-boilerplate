import { useTranslations } from 'next-intl';

import { Reveal } from '@/components/motion/motion';

const STACK = ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Drizzle ORM', 'Better Auth'];

export function StackStrip() {
  const t = useTranslations('marketing.stack');

  return (
    <Reveal className="mx-auto max-w-6xl px-4 py-10" as="section" labelledBy="stack-title">
      <div className="glass-panel flex flex-col items-center gap-5 rounded-2xl px-6 py-5 lg:flex-row lg:justify-between">
        <h2 id="stack-title" className="text-muted-foreground text-sm font-medium">
          {t('title')}
        </h2>
        <ul className="flex flex-wrap items-center justify-center gap-3">
          {STACK.map((name) => (
            <li
              key={name}
              className="neon-chip font-heading text-muted-foreground hover:text-foreground rounded-full px-5 py-2 text-base font-semibold tracking-tight"
            >
              {name}
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
