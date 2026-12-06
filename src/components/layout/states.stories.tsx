import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FolderPlus } from 'lucide-react';

import { EmptyState } from '@/components/layout/empty-state';
import { FormSkeleton, ListSkeleton } from '@/components/layout/skeletons';
import { Button } from '@/components/ui/button';

const meta = {
  title: 'Layout/States',
  component: EmptyState,
  parameters: { layout: 'padded' },
  args: { icon: FolderPlus, title: 'No projects yet' },
} satisfies Meta<typeof EmptyState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: {
    icon: FolderPlus,
    title: 'No projects yet',
    description: 'Create the first one to get started.',
  },
};

export const EmptyWithAction: Story = {
  args: {
    icon: FolderPlus,
    title: 'No projects yet',
    action: <Button>Create a project</Button>,
  },
};

export const LoadingList: Story = { render: () => <ListSkeleton label="Loading…" /> };
export const LoadingForm: Story = { render: () => <FormSkeleton label="Loading…" /> };
