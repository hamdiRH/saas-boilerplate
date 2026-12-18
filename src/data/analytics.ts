import 'server-only';
import { db } from '@/db/client';
import { cumulative, fillDays, windowStart } from '@/libs/chart-series';

import {
  auditActionCounts,
  invitationStatusCounts,
  memberCountBefore,
  memberJoinsPerDay,
  organizationsPerDay,
  platformTotals,
  recentOrgAudit,
  recentOrgInvitations,
  recentOrgJoins,
  recentPlatformAudit,
  signInMethodCounts,
  signupsPerDay,
  topOrganizations,
  usersBefore,
} from './analytics-queries';
import { tenantDb } from './tenant-db';

const ANALYTICS_DAYS = 30;
const ACTIVITY_SOURCE_LIMIT = 8;

type OrgActivityKind = 'audit' | 'invitation.sent' | 'member.joined' | 'project.created';

export interface OrgActivity {
  at: Date;
  detail: string | null;
  id: string;
  kind: OrgActivityKind;
  actor: string | null;
  subject: string;
}

export async function getOrgAnalytics(organizationId: string, canSeeProjects: boolean) {
  const now = new Date();
  const since = windowStart(ANALYTICS_DAYS, now);
  const tenant = tenantDb(organizationId);
  const [joins, membersBefore, projectDays, projectsBefore, projectStatus, invitations] =
    await Promise.all([
      memberJoinsPerDay(db, organizationId, since),
      memberCountBefore(db, organizationId, since),
      canSeeProjects ? tenant.projects.createdPerDay(since) : [],
      canSeeProjects ? tenant.projects.countBefore(since) : 0,
      canSeeProjects ? tenant.projects.statusCounts() : { active: 0, archived: 0 },
      invitationStatusCounts(db, organizationId),
    ]);

  const days = fillDays(joins, ANALYTICS_DAYS, now);
  const projectsPerDay = fillDays(projectDays, ANALYTICS_DAYS, now);
  const joinValues = days.map((row) => row.value);
  const projectValues = projectsPerDay.map((row) => row.value);

  return {
    days: days.map((row) => row.day),
    invitations,
    joinsPerDay: joinValues,
    membersTotal: cumulative(joinValues, membersBefore),
    projectsPerDay: projectValues,
    projectsTotal: cumulative(projectValues, projectsBefore),
    projectStatus,
  };
}

export async function getOrgActivity(
  organizationId: string,
  options: { includeInvitations: boolean; includeProjects: boolean; limit: number },
): Promise<OrgActivity[]> {
  const [joins, projects, invitations, audits] = await Promise.all([
    recentOrgJoins(db, organizationId, ACTIVITY_SOURCE_LIMIT),
    options.includeProjects ? tenantDb(organizationId).projects.recent(ACTIVITY_SOURCE_LIMIT) : [],
    options.includeInvitations
      ? recentOrgInvitations(db, organizationId, ACTIVITY_SOURCE_LIMIT)
      : [],
    options.includeInvitations ? recentOrgAudit(db, organizationId, ACTIVITY_SOURCE_LIMIT) : [],
  ]);

  const events: OrgActivity[] = [
    ...joins.map((row) => ({
      actor: null,
      at: row.createdAt,
      detail: row.role,
      id: `member-${row.id}`,
      kind: 'member.joined' as const,
      subject: row.name || row.email,
    })),
    ...projects.map((row) => ({
      actor: row.creator,
      at: row.createdAt,
      detail: null,
      id: `project-${row.id}`,
      kind: 'project.created' as const,
      subject: row.name,
    })),
    ...invitations.map((row) => ({
      actor: row.inviter,
      at: row.createdAt,
      detail: row.status,
      id: `invitation-${row.id}`,
      kind: 'invitation.sent' as const,
      subject: row.email,
    })),
    ...audits.map((row) => ({
      actor: row.actor,
      at: row.createdAt,
      detail: null,
      id: `audit-${row.id}`,
      kind: 'audit' as const,
      subject: row.action,
    })),
  ];

  return events.toSorted((a, b) => b.at.getTime() - a.at.getTime()).slice(0, options.limit);
}

export async function getPlatformAnalytics() {
  const now = new Date();
  const since = windowStart(ANALYTICS_DAYS, now);
  const [totals, signups, usersBeforeWindow, orgDays, methods, orgs, actions, audits] =
    await Promise.all([
      platformTotals(db, now),
      signupsPerDay(db, since),
      usersBefore(db, since),
      organizationsPerDay(db, since),
      signInMethodCounts(db),
      topOrganizations(db, 5),
      auditActionCounts(db, since),
      recentPlatformAudit(db, 8),
    ]);

  const signupDays = fillDays(signups, ANALYTICS_DAYS, now);
  const signupValues = signupDays.map((row) => row.value);
  const orgValues = fillDays(orgDays, ANALYTICS_DAYS, now).map((row) => row.value);

  return {
    actions,
    audits,
    days: signupDays.map((row) => row.day),
    methods,
    orgsPerDay: orgValues,
    signupsPerDay: signupValues,
    topOrganizations: orgs,
    totals,
    usersTotal: cumulative(signupValues, usersBeforeWindow),
  };
}
