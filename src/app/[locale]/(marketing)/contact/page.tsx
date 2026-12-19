import { Mail } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ContactForm } from '@/components/forms/contact-form';
import { PageHero } from '@/components/marketing/page-hero';
import { brand } from '@/config/brand';
import { siteMetadata } from '@/libs/site-metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return siteMetadata({ locale, key: 'contact', path: '/contact' });
}

export default async function ContactPage() {
  const t = await getTranslations('contact');

  return (
    <>
      <PageHero badge={t('badge')} title={t('title')} description={t('description')} />
      <section className="mx-auto grid max-w-5xl gap-8 px-4 pb-20 lg:grid-cols-[2fr_3fr]">
        <aside className="surface neon-card neon-info h-fit rounded-2xl p-6">
          <span aria-hidden className="neon-tile grid size-12 place-items-center rounded-xl">
            <Mail className="neon-icon size-6" />
          </span>
          <h2 className="font-heading mt-4 text-lg font-semibold">{t('directTitle')}</h2>
          <p className="text-muted-foreground mt-1 text-sm">{t('directBody')}</p>
          <a
            href={`mailto:${brand.supportEmail}`}
            className="text-brand mt-4 inline-block text-sm font-medium break-all underline-offset-4 hover:underline"
          >
            {brand.supportEmail}
          </a>
        </aside>
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <ContactForm />
        </div>
      </section>
    </>
  );
}
