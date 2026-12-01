'use server';

import { headers } from 'next/headers';
import { z } from 'zod';

import { requirePermission } from '@/data/authz';
import { getSessionOrThrow, requireFreshSession } from '@/data/session';
import { auth } from '@/libs/auth';
import { mapAuthApiError } from '@/libs/auth-api-errors';
import { ValidationError } from '@/libs/errors';
import { createAction } from '@/utils/action';

const deleteOrganizationSchema = z.object({
  orgSlug: z.string().min(1),
  confirm: z.string(),
});

const handleDeleteOrganization = createAction(
  deleteOrganizationSchema,
  async ({ confirm, orgSlug }) => {
    await requireFreshSession();
    const { org } = await requirePermission(orgSlug, { organization: ['delete'] });

    if (confirm.trim() !== org.name) {
      throw new ValidationError({ fieldErrors: { confirm: ['validation.confirmPhrase'] } });
    }

    try {
      await auth.api.deleteOrganization({
        body: { organizationId: org.id },
        headers: await headers(),
      });
    } catch (error) {
      throw mapAuthApiError(error);
    }

    return { deleted: true as const };
  },
  { guard: getSessionOrThrow },
);

export async function deleteOrganization(input: unknown) {
  return await handleDeleteOrganization(input);
}
