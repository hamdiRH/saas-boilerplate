import { Settings } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PageHeader } from '@/components/layout/page-header';
import { Stagger } from '@/components/motion/motion';
import { DeleteOrganizationForm } from '@/components/org/delete-organization-form';
import { OrgSettingsForm } from '@/components/org/org-settings-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { requirePagePermission } from '@/data/authz';
import { hasPermission } from '@/libs/permissions';

export const instant = false;

export default async function OrgSettingsPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org, member } = await requirePagePermission(orgSlug, { organization: ['update'] });
  const t = await getTranslations('org.settings');

  return (
    <Stagger className="mx-auto max-w-3xl space-y-6">
      <PageHeader icon={Settings} tone="teal" title={t('title')} />
      <Card>
        <CardHeader>
          <CardTitle>{t('general')}</CardTitle>
        </CardHeader>
        <CardContent>
          <OrgSettingsForm org={org} />
        </CardContent>
      </Card>

      {hasPermission(member.role, { organization: ['delete'] }) ? (
        <Card variant="danger">
          <CardHeader>
            <CardTitle>{t('danger.title')}</CardTitle>
            <CardDescription>{t('danger.description')}</CardDescription>
          </CardHeader>
          <CardContent>
            <DeleteOrganizationForm orgSlug={org.slug} orgName={org.name} />
          </CardContent>
        </Card>
      ) : null}
    </Stagger>
  );
}
