import { expect, test } from 'vitest';

import { renderWithIntl } from '../../../tests/utils/render';
import { SecurityScore } from './security-score';

test('summarises the protections that are enabled', async () => {
  const screen = await renderWithIntl(
    <SecurityScore emailVerified twoFactorEnabled={false} passkeyCount={1} />,
  );

  await expect.element(screen.getByText('2 of 3 protections enabled')).toBeVisible();
  await expect.element(screen.getByRole('progressbar')).toHaveAttribute('value', '2');
  await expect.element(screen.getByRole('progressbar')).toHaveAttribute('max', '3');
});
