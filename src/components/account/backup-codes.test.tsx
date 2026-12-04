import { expect, test, vi } from 'vitest';

import { BackupCodes } from '@/components/account/backup-codes';

import { renderWithIntl } from '../../../tests/utils/render';

const codes = ['aaaaa-bbbbb', 'ccccc-ddddd', 'eeeee-fffff'];

test('requires confirmation that the codes were saved before finishing', async () => {
  const onDone = vi.fn();
  const screen = await renderWithIntl(<BackupCodes codes={codes} onDone={onDone} />);

  await Promise.all(codes.map((code) => expect.element(screen.getByText(code)).toBeVisible()));
  const done = screen.getByRole('button', { name: 'Done' });
  await expect.element(done).toBeDisabled();

  await screen.getByText('I have saved my backup codes').click({ force: true });
  await expect.element(done).toBeEnabled();
  await done.click();
  expect(onDone).toHaveBeenCalledOnce();
});
