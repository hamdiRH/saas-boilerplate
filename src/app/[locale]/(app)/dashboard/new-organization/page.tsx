import { getTranslations, setRequestLocale } from 'next-intl/server';

import { CreateOrganizationForm } from '@/components/org/create-organization-form';
import { requireSession } from '@/data/session';

export default async function NewOrganizationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  await requireSession();
  const t = await getTranslations('org.create');

  return (
    <div className="mx-auto max-w-md space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground text-sm">{t('description')}</p>
      </header>
      <CreateOrganizationForm />
    </div>
  );
}
