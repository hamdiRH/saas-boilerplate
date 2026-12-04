import { randomUUID } from 'node:crypto';

import type { invitation, member, organization, project } from '@/db/schema';

import { defineFactory, faker } from './factory';

export const orgFactory = defineFactory<typeof organization.$inferInsert>((n) => ({
  id: randomUUID(),
  name: faker.company.name(),
  slug: `org-${n}-${faker.string.alphanumeric(5).toLowerCase()}`,
}));

type MemberInsert = typeof member.$inferInsert;
export const memberFactory = (
  input: Pick<MemberInsert, 'organizationId' | 'userId'> & Partial<MemberInsert>,
): MemberInsert => ({
  id: randomUUID(),
  role: 'member',
  ...input,
});

type ProjectInsert = typeof project.$inferInsert;
export const projectFactory = (
  input: Pick<ProjectInsert, 'organizationId'> & Partial<ProjectInsert>,
): ProjectInsert => ({
  id: randomUUID(),
  name: faker.commerce.productName(),
  ...input,
});

type InvitationInsert = typeof invitation.$inferInsert;
export const invitationFactory = (
  input: Pick<InvitationInsert, 'organizationId' | 'inviterId'> & Partial<InvitationInsert>,
): InvitationInsert => ({
  id: randomUUID(),
  email: faker.internet.email().toLowerCase(),
  role: 'member',
  status: 'pending',
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  ...input,
});
