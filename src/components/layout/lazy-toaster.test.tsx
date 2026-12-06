import { expect, test, vi } from 'vitest';

import { LazyToaster } from '@/components/layout/lazy-toaster';
import { notify } from '@/libs/notify';

import { renderWithIntl } from '../../../tests/utils/render';

vi.mock('next/dynamic', async () => {
  const { default: dynamicMock } = await import('../../../tests/utils/next-dynamic-mock');
  return { __esModule: true, default: dynamicMock };
});

test('displays a notification after loading the toaster', async () => {
  const screen = await renderWithIntl(<LazyToaster />);
  notify.success('Saved successfully');
  await expect.element(screen.getByText('Saved successfully')).toBeVisible();
});
