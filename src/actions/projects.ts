'use server';

import { withOrgPermission } from '@/data/authz';
import { getSessionOrThrow } from '@/data/session';
import { tenantDb } from '@/data/tenant-db';
import { trackServer } from '@/libs/analytics/server';
import { NotFoundError } from '@/libs/errors';
import { createAction } from '@/utils/action';
import type {
  CreateProjectInput,
  DeleteProjectInput,
  UpdateProjectInput,
} from '@/validations/project';
import {
  createProjectSchema,
  deleteProjectSchema,
  updateProjectSchema,
} from '@/validations/project';

const handleCreate = createAction(
  createProjectSchema,
  withOrgPermission(
    { project: ['create'] },
    async (input: CreateProjectInput, { org, session }) => {
      const row = await tenantDb(org.id).projects.create(
        { name: input.name, description: input.description || null, status: input.status },
        session.user.id,
      );
      if (!session.session.impersonatedBy) {
        await trackServer(session.user.id, 'project_created', { status: input.status });
      }
      return { id: row.id };
    },
  ),
  { guard: getSessionOrThrow },
);

const handleUpdate = createAction(
  updateProjectSchema,
  withOrgPermission({ project: ['update'] }, async (input: UpdateProjectInput, { org }) => {
    const row = await tenantDb(org.id).projects.update(input.id, {
      name: input.name,
      description: input.description || null,
      status: input.status,
    });
    if (!row) {
      throw new NotFoundError();
    }
    return { id: row.id };
  }),
  { guard: getSessionOrThrow },
);

const handleDelete = createAction(
  deleteProjectSchema,
  withOrgPermission({ project: ['delete'] }, async (input: DeleteProjectInput, { org }) => {
    if (!(await tenantDb(org.id).projects.delete(input.id))) {
      throw new NotFoundError();
    }
    return { deleted: true as const };
  }),
  { guard: getSessionOrThrow },
);

export async function createProject(input: unknown) {
  return await handleCreate(input);
}

export async function updateProject(input: unknown) {
  return await handleUpdate(input);
}

export async function deleteProject(input: unknown) {
  return await handleDelete(input);
}
