import { useTranslations } from 'next-intl';

import { CookieSettingsButton } from '@/components/consent/cookie-settings-button';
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
    <article className="mx-auto max-w-3xl space-y-8 px-4 py-16">
      <p role="note" className="bg-muted rounded-md border p-4 text-sm">
        {t('notice')}
      </p>
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground mt-2 text-sm">{t('updated')}</p>
      </header>
      {sections.map(({ title: sectionTitle, body }, index) => (
        <section key={index}>
          <h2 className="text-xl font-semibold">{sectionTitle}</h2>
          <p className="text-muted-foreground mt-2">{body}</p>
        </section>
      ))}
      {doc === 'cookies' ? (
        <p>
          <CookieSettingsButton className="font-medium underline" label={t('cookies.manage')} />
        </p>
      ) : null}
    </article>
  );
}
