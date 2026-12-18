import { FolderKanban, MailPlus, ShieldCheck, UserPlus } from 'lucide-react';
import { getFormatter, getTranslations } from 'next-intl/server';

import { ActivityTimeline } from '@/components/charts/activity-timeline';
import type { TimelineItem } from '@/components/charts/activity-timeline';
import { ChartCard } from '@/components/charts/chart-card';
import { getOrgActivity } from '@/data/analytics';
import type { OrgActivity } from '@/data/analytics';
import { auditLabelKey } from '@/libs/audit-labels';

const ROLES = new Set(['owner', 'admin', 'member']);
const INVITATION_STATUSES = new Set(['pending', 'accepted', 'canceled', 'rejected']);

export async function OrgActivityCard({
  className,
  includeInvitations,
  includeProjects,
  limit = 6,
  organizationId,
}: {
  className?: string;
  includeInvitations: boolean;
  includeProjects: boolean;
  limit?: number;
  organizationId: string;
}) {
  const [events, t, tOrg, tAudit, format] = await Promise.all([
    getOrgActivity(organizationId, { includeInvitations, includeProjects, limit }),
    getTranslations('org.activity'),
    getTranslations('org'),
    getTranslations('audit.actions'),
    getFormatter(),
  ]);
  const now = new Date();

  const roleLabel = (role: string | null) =>
    role && ROLES.has(role) ? tOrg(`roles.${role as 'owner' | 'admin' | 'member'}`) : (role ?? '');
  const statusLabel = (status: string | null) =>
    status && INVITATION_STATUSES.has(status)
      ? tOrg(`charts.invitations.${status as 'pending' | 'accepted' | 'canceled' | 'rejected'}`)
      : (status ?? '');

  function toItem(event: OrgActivity): TimelineItem {
    const base = { at: event.at, id: event.id, time: format.relativeTime(event.at, now) };
    switch (event.kind) {
      case 'member.joined': {
        return {
          ...base,
          description: t('memberJoinedRole', { role: roleLabel(event.detail) }),
          icon: UserPlus,
          title: t('memberJoined', { name: event.subject }),
          tone: 'success',
        };
      }
      case 'project.created': {
        return {
          ...base,
          icon: FolderKanban,
          title: event.actor
            ? t('projectCreatedBy', { actor: event.actor, name: event.subject })
            : t('projectCreated', { name: event.subject }),
          tone: 'info',
        };
      }
      case 'invitation.sent': {
        return {
          ...base,
          description: t('invitationStatus', { status: statusLabel(event.detail) }),
          icon: MailPlus,
          title: event.actor
            ? t('invitationSentBy', { actor: event.actor, email: event.subject })
            : t('invitationSent', { email: event.subject }),
          tone: 'warning',
        };
      }
      default: {
        const key = auditLabelKey(event.subject);
        const action = key ? tAudit(key) : event.subject;
        return {
          ...base,
          icon: ShieldCheck,
          title: event.actor
            ? t('auditBy', { actor: event.actor, action })
            : t('auditAnon', { action }),
          tone: 'brand',
        };
      }
    }
  }

  return (
    <ChartCard className={className} title={t('title')} description={t('description')}>
      <ActivityTimeline emptyLabel={t('empty')} items={events.map((event) => toItem(event))} />
    </ChartCard>
  );
}
