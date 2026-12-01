import { expect, it } from 'vitest';

import { createOrgSchema, updateOrgSchema } from './org';

const messages = (input: unknown) => {
  const result = createOrgSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

it('accepts a valid organization', () => {
  expect(createOrgSchema.safeParse({ name: 'Acme Inc', slug: 'acme-inc' }).success).toBe(true);
});

it('returns translation keys for each validation failure', () => {
  expect(messages({ name: 'A', slug: 'acme' })).toEqual(['validation.orgName']);
  expect(messages({ name: 'Acme', slug: 'Acme Inc' })).toEqual(['validation.slugFormat']);
  expect(messages({ name: 'Acme', slug: 'admin' })).toEqual(['validation.slugReserved']);
});

it('applies the same validation rules when updating an organization', () => {
  expect(updateOrgSchema.parse({ name: '  Acme Inc  ', slug: 'acme-inc' })).toEqual({
    name: 'Acme Inc',
    slug: 'acme-inc',
  });
  expect(updateOrgSchema.safeParse({ name: 'Acme Inc', slug: 'dashboard' }).success).toBe(false);
});
