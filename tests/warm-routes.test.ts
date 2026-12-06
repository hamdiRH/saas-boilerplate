import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { discoverRoutes } from '../scripts/warm-routes.mjs';

describe('discoverRoutes', () => {
  let appDirectory: string;

  afterEach(async () => {
    if (appDirectory) {
      await rm(path.dirname(appDirectory), { force: true, recursive: true });
    }
  });

  it('finds pages and route handlers, mapping route groups and dynamic segments', async () => {
    appDirectory = path.join(await mkdtemp(path.join(os.tmpdir(), 'route-warming-')), 'app');
    const files = [
      '[locale]/(marketing)/page.tsx',
      '[locale]/(auth)/sign-in/page.tsx',
      '[locale]/(app)/dashboard/[orgSlug]/projects/[projectId]/page.tsx',
      '[locale]/[...rest]/page.tsx',
      'api/health/route.ts',
      'layout.tsx',
      '_private/page.tsx',
      'api/health/route.test.ts',
    ];

    await Promise.all(
      files.map(async (file) => {
        const fullPath = path.join(appDirectory, file);
        await mkdir(path.dirname(fullPath), { recursive: true });
        await writeFile(fullPath, '');
      }),
    );

    await expect(discoverRoutes(appDirectory)).resolves.toEqual([
      '/',
      '/api/health',
      '/dashboard/route-warming/projects/route-warming',
      '/route-warming',
      '/sign-in',
    ]);
  });
});
