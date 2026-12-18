import { and, count, desc, eq, gte, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

import { account, auditLog, invitation, member, organization, session, user } from '@/db/schema';
import type { DbLike } from '@/db/types';

export interface DayRow {
  day: string;
  value: number;
}

const dayOf = (column: AnyPgColumn): SQL<string> =>
  sql<string>`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD')`;

export async function memberJoinsPerDay(
  database: DbLike,
  organizationId: string,
  since: Date,
): Promise<DayRow[]> {
  const day = dayOf(member.createdAt);
  const rows = await database
    .select({ day, value: count() })
    .from(member)
    .where(and(eq(member.organizationId, organizationId), gte(member.createdAt, since)))
    .groupBy(day);
  return rows.map((row) => ({ day: row.day, value: Number(row.value) }));
}

export async function memberCountBefore(
  database: DbLike,
  organizationId: string,
  before: Date,
): Promise<number> {
  const [row] = await database
    .select({ total: count() })
    .from(member)
    .where(and(eq(member.organizationId, organizationId), sql`${member.createdAt} < ${before}`));
  return Number(row?.total ?? 0);
}

export async function invitationStatusCounts(database: DbLike, organizationId: string) {
  const rows = await database
    .select({ status: invitation.status, total: count() })
    .from(invitation)
    .where(eq(invitation.organizationId, organizationId))
    .groupBy(invitation.status);
  const get = (status: string) => Number(rows.find((row) => row.status === status)?.total ?? 0);
  return {
    accepted: get('accepted'),
    canceled: get('canceled'),
    pending: get('pending'),
    rejected: get('rejected'),
  };
}

export function recentOrgInvitations(database: DbLike, organizationId: string, limit: number) {
  return database
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      status: invitation.status,
      createdAt: invitation.createdAt,
      inviter: user.name,
    })
    .from(invitation)
    .leftJoin(user, eq(invitation.inviterId, user.id))
    .where(eq(invitation.organizationId, organizationId))
    .orderBy(desc(invitation.createdAt))
    .limit(limit);
}

export function recentOrgJoins(database: DbLike, organizationId: string, limit: number) {
  return database
    .select({
      id: member.id,
      name: user.name,
      email: user.email,
      role: member.role,
      createdAt: member.createdAt,
    })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(eq(member.organizationId, organizationId))
    .orderBy(desc(member.createdAt))
    .limit(limit);
}

export function recentOrgAudit(database: DbLike, organizationId: string, limit: number) {
  return database
    .select({
      id: auditLog.id,
      action: auditLog.action,
      actor: user.name,
      createdAt: auditLog.createdAt,
    })
    .from(auditLog)
    .leftJoin(user, eq(auditLog.actorUserId, user.id))
    .where(eq(auditLog.organizationId, organizationId))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit);
}

export async function platformTotals(database: DbLike, now: Date = new Date()) {
  const [users] = await database
    .select({
      total: count(),
      verified: sql<number>`count(*) filter (where ${user.emailVerified})::int`,
      banned: sql<number>`count(*) filter (where ${user.banned})::int`,
      admins: sql<number>`count(*) filter (where ${user.role} = 'admin')::int`,
      twoFactor: sql<number>`count(*) filter (where ${user.twoFactorEnabled})::int`,
    })
    .from(user);
  const [orgs] = await database.select({ total: count() }).from(organization);
  const [sessions] = await database
    .select({ total: count() })
    .from(session)
    .where(sql`${session.expiresAt} > ${now}`);
  return {
    admins: Number(users?.admins ?? 0),
    banned: Number(users?.banned ?? 0),
    organizations: Number(orgs?.total ?? 0),
    sessions: Number(sessions?.total ?? 0),
    totalUsers: Number(users?.total ?? 0),
    twoFactor: Number(users?.twoFactor ?? 0),
    verified: Number(users?.verified ?? 0),
  };
}

export async function usersBefore(database: DbLike, before: Date): Promise<number> {
  const [row] = await database
    .select({ total: count() })
    .from(user)
    .where(sql`${user.createdAt} < ${before}`);
  return Number(row?.total ?? 0);
}

export async function signupsPerDay(database: DbLike, since: Date): Promise<DayRow[]> {
  const day = dayOf(user.createdAt);
  const rows = await database
    .select({ day, value: count() })
    .from(user)
    .where(gte(user.createdAt, since))
    .groupBy(day);
  return rows.map((row) => ({ day: row.day, value: Number(row.value) }));
}

export async function organizationsPerDay(database: DbLike, since: Date): Promise<DayRow[]> {
  const day = dayOf(organization.createdAt);
  const rows = await database
    .select({ day, value: count() })
    .from(organization)
    .where(gte(organization.createdAt, since))
    .groupBy(day);
  return rows.map((row) => ({ day: row.day, value: Number(row.value) }));
}

export async function signInMethodCounts(database: DbLike) {
  const rows = await database
    .select({ provider: account.providerId, total: count() })
    .from(account)
    .groupBy(account.providerId)
    .orderBy(desc(count()));
  return rows.map((row) => ({ provider: row.provider, total: Number(row.total) }));
}

export async function topOrganizations(database: DbLike, limit: number) {
  const members = count(member.id);
  const rows = await database
    .select({ id: organization.id, name: organization.name, slug: organization.slug, members })
    .from(organization)
    .leftJoin(member, eq(member.organizationId, organization.id))
    .groupBy(organization.id)
    .orderBy(desc(members), organization.name)
    .limit(limit);
  return rows.map((row) => ({ ...row, members: Number(row.members) }));
}

export async function auditActionCounts(database: DbLike, since: Date) {
  const rows = await database
    .select({ action: auditLog.action, total: count() })
    .from(auditLog)
    .where(gte(auditLog.createdAt, since))
    .groupBy(auditLog.action)
    .orderBy(desc(count()));
  return rows.map((row) => ({ action: row.action, total: Number(row.total) }));
}

export function recentPlatformAudit(database: DbLike, limit: number) {
  return database
    .select({
      id: auditLog.id,
      action: auditLog.action,
      actor: user.name,
      createdAt: auditLog.createdAt,
      organizationId: auditLog.organizationId,
    })
    .from(auditLog)
    .leftJoin(user, eq(auditLog.actorUserId, user.id))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit);
}
