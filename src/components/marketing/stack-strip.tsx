import { useTranslations } from 'next-intl';

const STACK = ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Drizzle ORM', 'Better Auth'];

export function StackStrip() {
  const t = useTranslations('marketing.stack');

  return (
    <section aria-labelledby="stack-title" className="mx-auto max-w-6xl px-4 py-14 text-center">
      <h2 id="stack-title" className="text-muted-foreground text-sm">
        {t('title')}
      </h2>
      <ul className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {STACK.map((name) => (
          <li
            key={name}
            className="neon-chip font-heading text-muted-foreground hover:text-foreground rounded-full px-5 py-2 text-base font-semibold tracking-tight"
          >
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}
