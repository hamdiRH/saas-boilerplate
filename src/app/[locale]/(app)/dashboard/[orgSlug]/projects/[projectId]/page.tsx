import { FolderKanban } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { PageHeader } from '@/components/layout/page-header';
import { Stagger } from '@/components/motion/motion';
import { DeleteProjectButton } from '@/components/org/delete-project-button';
import { Can } from '@/components/org/org-provider';
import { ProjectForm } from '@/components/org/project-form';
import { requirePagePermission } from '@/data/authz';
import { tenantDb } from '@/data/tenant-db';

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string; projectId: string }>;
}) {
  const { locale, orgSlug, projectId } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org } = await requirePagePermission(orgSlug, { project: ['read'] });
  const row = await tenantDb(org.id).projects.get(projectId);
  if (!row) {
    notFound();
  }

  const t = await getTranslations('org.projects');

  return (
    <Stagger className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        icon={FolderKanban}
        tone="info"
        title={row.name}
        description={t('edit')}
        actions={
          <Can request={{ project: ['delete'] }}>
            <DeleteProjectButton orgSlug={orgSlug} id={row.id} />
          </Can>
        }
      />
      <Can
        request={{ project: ['update'] }}
        fallback={<p className="text-muted-foreground text-sm">{row.description}</p>}
      >
        <ProjectForm
          orgSlug={orgSlug}
          project={{
            id: row.id,
            name: row.name,
            description: row.description ?? '',
            status: row.status,
          }}
        />
      </Can>
    </Stagger>
  );
}
