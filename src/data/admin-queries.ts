import { and, count, desc, eq, or, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';

import { session, user } from '@/db/schema';
import type { DbLike } from '@/db/types';

const escapeLike = (value: string) => value.replaceAll(/[!%_]/gu, (character) => `!${character}`);

export async function searchUsers(
  database: DbLike,
  {
    search,
    page = 1,
    pageSize = 20,
    role,
    banned,
  }: {
    search?: string;
    page?: number;
    pageSize?: number;
    role?: 'admin' | 'user';
    banned?: boolean;
  } = {},
) {
  const pattern = search ? `%${escapeLike(search)}%` : undefined;
  const textMatch = pattern
    ? or(
        sql`${user.email} ILIKE ${pattern} ESCAPE '!'`,
        sql`${user.name} ILIKE ${pattern} ESCAPE '!'`,
      )
    : undefined;
  const conditions: SQL[] = [];
  if (textMatch) {
    conditions.push(textMatch);
  }
  if (role === 'admin') {
    conditions.push(eq(user.role, 'admin'));
  }
  if (role === 'user') {
    conditions.push(sql`${user.role} is distinct from 'admin'`);
  }
  if (banned === true) {
    conditions.push(eq(user.banned, true));
  }
  if (banned === false) {
    conditions.push(sql`${user.banned} is not true`);
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1;
  const safePageSize = Number.isFinite(pageSize)
    ? Math.max(1, Math.min(100, Math.floor(pageSize)))
    : 20;

  const [items, totals] = await Promise.all([
    database
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        banned: user.banned,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(where)
      .orderBy(desc(user.createdAt))
      .limit(safePageSize)
      .offset((safePage - 1) * safePageSize),
    database.select({ total: count() }).from(user).where(where),
  ]);
  return { items, total: Number(totals[0]?.total ?? 0) };
}

export async function findUserById(database: DbLike, id: string) {
  const [row] = await database
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
      banReason: user.banReason,
      emailVerified: user.emailVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.id, id));
  return row;
}

/** Sessions are listed without their secret tokens. */
export function listSessionsForUser(database: DbLike, userId: string) {
  return database
    .select({
      id: session.id,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      updatedAt: session.updatedAt,
      expiresAt: session.expiresAt,
      impersonatedBy: session.impersonatedBy,
    })
    .from(session)
    .where(eq(session.userId, userId))
    .orderBy(desc(session.updatedAt));
}
