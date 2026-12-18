import { useTranslations } from 'next-intl';

const STACK = ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Drizzle ORM', 'Better Auth'];

export function StackStrip() {
  const t = useTranslations('marketing.stack');

  return (
    <section aria-labelledby="stack-title" className="mx-auto max-w-6xl px-4 py-12 text-center">
      <h2 id="stack-title" className="text-muted-foreground text-sm">
        {t('title')}
      </h2>
      <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
        {STACK.map((name) => (
          <li
            key={name}
            className="font-heading text-muted-foreground hover:text-foreground text-xl font-semibold tracking-tight transition-colors"
          >
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}
