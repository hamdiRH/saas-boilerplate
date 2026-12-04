import { expect, test } from 'vitest';

import { inviteSchema } from './invitation';

test('accepts email invitations for admin and member roles only', () => {
  expect(inviteSchema.safeParse({ email: 'new@example.com', role: 'member' }).success).toBe(true);
  expect(inviteSchema.safeParse({ email: 'new@example.com', role: 'admin' }).success).toBe(true);
  expect(inviteSchema.safeParse({ email: 'new@example.com', role: 'owner' }).success).toBe(false);
  expect(inviteSchema.safeParse({ email: 'not-an-email', role: 'member' }).success).toBe(false);
});
