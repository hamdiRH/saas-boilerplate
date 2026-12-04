import { expect, it } from 'vitest';

import { signUpSchema } from './auth';
import { contactSchema } from './contact';
import { createOrgSchema } from './org';
import { projectSchema } from './project';

it('rejects PostgreSQL-incompatible null bytes in user-provided text fields', () => {
  const project = { name: 'Project\0name', description: 'Description', status: 'active' };
  expect(projectSchema.safeParse(project).success).toBe(false);
  expect(
    projectSchema.safeParse({
      ...project,
      name: 'Project name',
      description: 'Description\0text',
    }).success,
  ).toBe(false);

  expect(createOrgSchema.safeParse({ name: 'Org\0name', slug: 'valid-org' }).success).toBe(false);

  expect(
    signUpSchema.safeParse({
      confirmPassword: 'Str0ng-Passw0rd-123!',
      email: 'test@example.com',
      name: 'Test\0user',
      password: 'Str0ng-Passw0rd-123!',
    }).success,
  ).toBe(false);

  expect(
    contactSchema.safeParse({
      email: 'test@example.com',
      message: 'A sufficiently long message\0',
      name: 'Test User',
    }).success,
  ).toBe(false);
  expect(
    contactSchema.safeParse({
      email: 'test@example.com',
      message: 'A sufficiently long message',
      name: 'Test\0user',
    }).success,
  ).toBe(false);
});
