import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ContactForm } from '@/components/forms/contact-form';
import { PageHeader } from '@/components/layout/page-header';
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
    <section className="mx-auto max-w-xl px-4 py-16">
      <PageHeader title={t('title')} description={t('description')} />
      <ContactForm />
    </section>
  );
}
