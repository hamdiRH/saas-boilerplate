import { FolderPlus } from 'lucide-react';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { EmptyState } from './empty-state';
import { ListSkeleton } from './skeletons';

test('an empty state explains the next step', async () => {
  const screen = await render(
    <EmptyState
      icon={FolderPlus}
      title="No projects yet"
      description="Create one."
      action={<button type="button">Create</button>}
    />,
  );
  await expect.element(screen.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
  await expect.element(screen.getByRole('button', { name: 'Create' })).toBeVisible();
});

test('a skeleton is announced once to assistive technology', async () => {
  const screen = await render(<ListSkeleton label="Loading…" />);
  await expect.element(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  await expect.element(screen.getByText('Loading…')).toBeInTheDocument();
});
