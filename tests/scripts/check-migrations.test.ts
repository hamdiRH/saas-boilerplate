import { expect, it } from 'vitest';

import { findDestructive } from '../../scripts/check-migrations';

it('allows additive migrations', () => {
  expect(
    findDestructive(
      'CREATE TABLE "task" ("id" uuid PRIMARY KEY);\n--> statement-breakpoint\nALTER TABLE "task" ADD COLUMN "title" text;',
    ),
  ).toEqual([]);
  expect(findDestructive('CREATE INDEX "task_org_idx" ON "task" ("organization_id");')).toEqual([]);
});

it('flags the changes that break the previous version of the code', () => {
  expect(findDestructive('ALTER TABLE "user" DROP COLUMN "legacy";')).toEqual(['DROP COLUMN']);
  expect(findDestructive('DROP TABLE "old";')).toEqual(['DROP TABLE']);
  expect(findDestructive('ALTER TABLE "user" ALTER COLUMN "name" SET NOT NULL;')).toEqual([
    'SET NOT NULL',
  ]);
  expect(findDestructive('ALTER TABLE "user" RENAME COLUMN "a" TO "b";')).toContain('RENAME');
  expect(findDestructive('DELETE FROM "session";')).toEqual(['DELETE without WHERE']);
});

it('ignores commented-out SQL', () => {
  expect(findDestructive('-- DROP TABLE "x";\nSELECT 1;')).toEqual([]);
});

it('allows a DELETE that has a WHERE clause', () => {
  expect(findDestructive('DELETE FROM "session" WHERE "expires_at" < now();')).toEqual([]);
});
