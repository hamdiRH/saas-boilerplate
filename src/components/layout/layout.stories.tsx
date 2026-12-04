import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';

import { ErrorView } from '@/components/layout/error-view';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { PageHeader } from '@/components/layout/page-header';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button } from '@/components/ui/button';

const meta = { title: 'Layout/Pieces', component: PageHeader } satisfies Meta<typeof PageHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

function RetryableError() {
  const [retryRequested, setRetryRequested] = useState(false);

  if (retryRequested) {
    return <output>Retry requested.</output>;
  }

  return <ErrorView digest="abc123" onRetry={() => setRetryRequested(true)} />;
}

export const Header: Story = {
  args: { title: 'Projects', description: 'Work in this organization.' },
};

export const HeaderWithActions: Story = {
  args: {
    title: 'Projects',
    description: 'Work in this organization.',
    actions: <Button>New project</Button>,
  },
  parameters: { layout: 'padded' },
};

export const HeaderLongText: Story = {
  args: {
    title: 'A really long organization name that keeps going and going and going',
    description:
      'Long descriptions must wrap instead of overflowing the layout, even on small screens.',
  },
  parameters: { layout: 'padded' },
};

export const Theme: Story = {
  args: { title: 'Theme toggle' },
  render: () => <ThemeToggle />,
};
export const Locales: Story = {
  args: { title: 'Locale switcher' },
  render: () => <LocaleSwitcher />,
};

export const ErrorWithReference: Story = {
  args: { title: 'Error with reference' },
  render: () => <RetryableError />,
};
export const ErrorPlain: Story = {
  args: { title: 'Error' },
  render: () => <ErrorView />,
};
