import 'server-only';
import { randomUUID } from 'node:crypto';

import { and, count, desc, eq, gte, ilike, sql } from 'drizzle-orm';

import { db } from '@/db/client';
import { project, user } from '@/db/schema';
import type { DbLike } from '@/db/types';

interface ProjectInput {
  name: string;
  description?: string | null;
  status?: 'active' | 'archived';
}

const escapeLike = (value: string) => value.replaceAll(/[\\%_]/gu, (char) => `\\${char}`);

function projectRepo(database: DbLike, organizationId: string) {
  const inOrg = eq(project.organizationId, organizationId);

  return {
    async list({
      search,
      status,
      page = 1,
      pageSize = 10,
    }: {
      search?: string;
      status?: 'active' | 'archived';
      page?: number;
      pageSize?: number;
    } = {}) {
      const where = and(
        inOrg,
        search ? ilike(project.name, `%${escapeLike(search)}%`) : undefined,
        status ? eq(project.status, status) : undefined,
      );
      const [items, totals] = await Promise.all([
        database
          .select()
          .from(project)
          .where(where)
          .orderBy(desc(project.createdAt))
          .limit(pageSize)
          .offset((page - 1) * pageSize),
        database.select({ total: count() }).from(project).where(where),
      ]);
      return { items, total: Number(totals[0]?.total ?? 0) };
    },

    async statusCounts() {
      const rows = await database
        .select({ status: project.status, total: count() })
        .from(project)
        .where(inOrg)
        .groupBy(project.status);
      return {
        active: Number(rows.find((row) => row.status === 'active')?.total ?? 0),
        archived: Number(rows.find((row) => row.status === 'archived')?.total ?? 0),
      };
    },

    async createdPerDay(since: Date) {
      const day = sql<string>`to_char(${project.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;
      const rows = await database
        .select({ day, value: count() })
        .from(project)
        .where(and(inOrg, gte(project.createdAt, since)))
        .groupBy(day);
      return rows.map((row) => ({ day: row.day, value: Number(row.value) }));
    },

    async countBefore(before: Date) {
      const [row] = await database
        .select({ total: count() })
        .from(project)
        .where(and(inOrg, sql`${project.createdAt} < ${before}`));
      return Number(row?.total ?? 0);
    },

    recent(limit: number) {
      return database
        .select({
          id: project.id,
          name: project.name,
          createdAt: project.createdAt,
          creator: user.name,
        })
        .from(project)
        .leftJoin(user, eq(project.createdBy, user.id))
        .where(inOrg)
        .orderBy(desc(project.createdAt))
        .limit(limit);
    },

    async get(id: string) {
      const [row] = await database
        .select()
        .from(project)
        .where(and(inOrg, eq(project.id, id)));
      return row;
    },

    async create(input: ProjectInput, createdBy: string) {
      const [row] = await database
        .insert(project)
        .values({
          id: randomUUID(),
          organizationId,
          name: input.name,
          description: input.description ?? null,
          status: input.status ?? 'active',
          createdBy,
        })
        .returning();
      if (!row) {
        throw new Error('Project creation returned no row');
      }
      return row;
    },

    async update(id: string, patch: Partial<ProjectInput>) {
      const [row] = await database
        .update(project)
        .set({
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.description !== undefined && { description: patch.description }),
          ...(patch.status !== undefined && { status: patch.status }),
        })
        .where(and(inOrg, eq(project.id, id)))
        .returning();
      return row;
    },

    async delete(id: string) {
      const rows = await database
        .delete(project)
        .where(and(inOrg, eq(project.id, id)))
        .returning({ id: project.id });
      return rows.length > 0;
    },
  };
}

export function createTenantDb(database: DbLike, organizationId: string) {
  return { organizationId, projects: projectRepo(database, organizationId) };
}

/**
 * Tenant-scoped repository for organization feature code.
 * @public
 */
export const tenantDb = (organizationId: string) => createTenantDb(db, organizationId);
