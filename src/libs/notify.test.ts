import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it, vi } from 'vitest';

const ALLOWED = new Set([
  path.join('src', 'libs', 'notify.ts'),
  path.join('src', 'components', 'ui', 'sonner.tsx'),
]);

const sonner = vi.hoisted(() => ({
  loads: 0,
  toast: Object.assign(vi.fn(), {
    dismiss: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
  }),
}));

vi.mock('sonner', () => {
  sonner.loads += 1;
  return { toast: sonner.toast };
});

it('only notify.ts talks to sonner, so every toast behaves the same', () => {
  const files = (readdirSync('src', { recursive: true }) as string[])
    .filter((file) => /\.(?:ts|tsx)$/u.test(file) && !/\.test\.tsx?$/u.test(file))
    .map((file) => path.join('src', file));

  const offenders = files.filter(
    (file) => !ALLOWED.has(file) && /from ['"]sonner['"]/u.test(readFileSync(file, 'utf-8')),
  );
  expect(offenders, `Use notify from '@/libs/notify':\n${offenders.join('\n')}`).toEqual([]);
});

it('loads Sonner only when a toast is requested', async () => {
  vi.resetModules();
  const { notify } = await import('./notify');

  expect(sonner.loads).toBe(0);
  notify.success('Saved');
  notify.info('Update available', { id: 'pwa-update', duration: Infinity });
  notify.dismiss('pwa-update');

  await vi.waitFor(() => {
    expect(sonner.loads).toBe(1);
    expect(sonner.toast.success).toHaveBeenCalledWith('Saved', { duration: 4000 });
    expect(sonner.toast).toHaveBeenCalledWith('Update available', {
      duration: Infinity,
      id: 'pwa-update',
    });
    expect(sonner.toast.dismiss).toHaveBeenCalledWith('pwa-update');
  });
});
