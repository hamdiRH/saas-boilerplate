import { setRequestLocale } from 'next-intl/server';

import { getDefaultOrganizationSlug } from '@/data/organizations';
import { requireSession } from '@/data/session';
import { redirect } from '@/i18n/navigation';

export const instant = false;

export default async function DashboardRouter({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  await requireSession();
  const slug = await getDefaultOrganizationSlug();
  return redirect({
    href: slug ? `/dashboard/${slug}` : '/dashboard/new-organization',
    locale: locale as 'en' | 'fr',
  });
}
