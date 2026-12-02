import { afterAll, beforeAll, expect, it } from 'vitest';

import { createAuth } from '@/libs/auth';
import { setEmailTransport } from '@/libs/email';
import { MemoryTransport } from '@/libs/email/memory-transport';

import { createTestDb } from './test-db';
import type { TestDb } from './test-db';
import { buildWorld } from './world';
import type { World } from './world';

let db: TestDb;
let destroy: () => Promise<void>;
let world: World;
const transport = new MemoryTransport();

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
  const auth = createAuth(db);
  setEmailTransport(transport);
  world = await buildWorld({ db, auth, transport });
}, 90_000);

afterAll(() => {
  setEmailTransport(undefined);
  return destroy();
});

it('builds a complete cast: real sessions, two tenants, projects', () => {
  expect(Object.keys(world.people)).toHaveLength(6);
  for (const person of Object.values(world.people)) {
    expect(person.headers.get('cookie')).toContain('session_token');
  }
  expect(world.projects.a).toHaveLength(2);
  expect(world.projects.b).toHaveLength(1);
  expect(world.orgA.slug).toBe('org-a');
});
