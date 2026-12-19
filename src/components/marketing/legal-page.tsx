import { useTranslations } from 'next-intl';

import { CookieSettingsButton } from '@/components/consent/cookie-settings-button';
import { PageHero } from '@/components/marketing/page-hero';
import { brand } from '@/config/brand';

export type LegalDoc = 'terms' | 'privacy' | 'cookies';

interface LegalSection {
  title: string;
  body: string;
}

export function LegalPage({ doc }: { doc: LegalDoc }) {
  const t = useTranslations('legal');
  let title: string;
  let sections: LegalSection[];

  if (doc === 'terms') {
    title = t('terms.title');
    sections = [
      { title: t('terms.s1.title'), body: t('terms.s1.body', { appName: brand.name }) },
      { title: t('terms.s2.title'), body: t('terms.s2.body') },
      { title: t('terms.s3.title'), body: t('terms.s3.body') },
      { title: t('terms.s4.title'), body: t('terms.s4.body') },
    ];
  } else if (doc === 'privacy') {
    title = t('privacy.title');
    sections = [
      { title: t('privacy.s1.title'), body: t('privacy.s1.body') },
      { title: t('privacy.s2.title'), body: t('privacy.s2.body') },
      { title: t('privacy.s3.title'), body: t('privacy.s3.body') },
      { title: t('privacy.s4.title'), body: t('privacy.s4.body') },
      {
        title: t('privacy.s5.title'),
        body: t('privacy.s5.body', { email: brand.supportEmail }),
      },
    ];
  } else {
    title = t('cookies.title');
    sections = [
      { title: t('cookies.s1.title'), body: t('cookies.s1.body') },
      { title: t('cookies.s2.title'), body: t('cookies.s2.body') },
      { title: t('cookies.s3.title'), body: t('cookies.s3.body') },
    ];
  }

  return (
    <>
      <PageHero badge={t('badge')} title={title} description={t('updated')} />
      <article className="mx-auto max-w-3xl space-y-5 px-4 pb-20">
        <p role="note" className="surface neon-card neon-warning rounded-2xl p-4 text-sm">
          {t('notice')}
        </p>
        {sections.map(({ title: sectionTitle, body }, index) => (
          <section key={index} className="glass-panel flex gap-4 rounded-2xl p-6">
            <span
              aria-hidden
              className="neon-tile neon-brand grid size-9 shrink-0 place-items-center rounded-lg text-sm font-semibold"
            >
              {index + 1}
            </span>
            <div>
              <h2 className="font-heading text-xl font-semibold">{sectionTitle}</h2>
              <p className="text-muted-foreground mt-2">{body}</p>
            </div>
          </section>
        ))}
        {doc === 'cookies' ? (
          <p>
            <CookieSettingsButton className="font-medium underline" label={t('cookies.manage')} />
          </p>
        ) : null}
      </article>
    </>
  );
}
