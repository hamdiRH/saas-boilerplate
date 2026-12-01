import { z } from 'zod';

import { checkSlug } from '@/libs/slug';

const orgName = z
  .string()
  .trim()
  .min(2, { message: 'validation.orgName' })
  .max(60, { message: 'validation.orgName' });

const orgSlug = z.string().superRefine((value, ctx) => {
  const result = checkSlug(value);
  if (result === 'format') {
    ctx.addIssue({ code: 'custom', message: 'validation.slugFormat' });
  }
  if (result === 'reserved') {
    ctx.addIssue({ code: 'custom', message: 'validation.slugReserved' });
  }
});

const orgShape = { name: orgName, slug: orgSlug };

export const createOrgSchema = z.object(orgShape);
export const updateOrgSchema = z.object(orgShape);

export type CreateOrgInput = z.infer<typeof createOrgSchema>;
export type UpdateOrgInput = z.infer<typeof updateOrgSchema>;
