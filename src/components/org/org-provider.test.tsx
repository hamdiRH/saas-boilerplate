import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { Can, OrgProvider } from './org-provider';

const org = { id: 'o1', name: 'Acme', slug: 'acme' };

function renderAs(role: string) {
  return render(
    <OrgProvider value={{ org, role }}>
      <Can request={{ project: ['delete'] }} fallback={<p>read only</p>}>
        <button type="button">Delete project</button>
      </Can>
    </OrgProvider>,
  );
}

test('renders the action for roles with permission', async () => {
  const screen = await renderAs('admin');
  await expect.element(screen.getByRole('button', { name: 'Delete project' })).toBeVisible();
});

test('renders the fallback for roles without permission', async () => {
  const screen = await renderAs('member');
  await expect.element(screen.getByText('read only')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Delete project' }).elements()).toHaveLength(0);
});
