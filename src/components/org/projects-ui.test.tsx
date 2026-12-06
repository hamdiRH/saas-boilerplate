import { beforeEach, expect, test, vi } from 'vitest';

import { CreateProjectDialog } from '@/components/org/create-project-dialog';
import { DeleteProjectButton } from '@/components/org/delete-project-button';
import { ProjectForm } from '@/components/org/project-form';

import { renderWithIntl } from '../../../tests/utils/render';

const { createProject, deleteProject, push, refresh, toastError, toastSuccess, updateProject } =
  vi.hoisted(() => ({
    createProject: vi.fn(),
    deleteProject: vi.fn(),
    push: vi.fn(),
    refresh: vi.fn(),
    toastError: vi.fn(),
    toastSuccess: vi.fn(),
    updateProject: vi.fn(),
  }));

vi.mock('@/actions/projects', () => ({ createProject, deleteProject, updateProject }));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock('sonner', () => ({ toast: { error: toastError, success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  createProject.mockResolvedValue({ data: { id: 'project-id' }, ok: true });
  deleteProject.mockResolvedValue({ data: { deleted: true }, ok: true });
  updateProject.mockResolvedValue({ data: { id: 'project-id' }, ok: true });
});

test('validates a blank project name and creates a project', async () => {
  const screen = await renderWithIntl(<ProjectForm orgSlug="acme" />);
  await screen.getByRole('button', { name: 'Create project' }).click();
  await expect.element(screen.getByText('Enter a project name (1–80 characters)')).toBeVisible();
  expect(createProject).not.toHaveBeenCalled();

  await screen.getByLabelText('Name').fill('Website redesign');
  await screen.getByLabelText('Description').fill('Refresh the public website');
  await screen.getByRole('button', { name: 'Create project' }).click();

  await vi.waitFor(() => {
    expect(createProject).toHaveBeenCalledWith({
      description: 'Refresh the public website',
      name: 'Website redesign',
      orgSlug: 'acme',
      status: 'active',
    });
  });
  expect(push).toHaveBeenCalledWith('/dashboard/acme/projects/project-id');
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
});

test('updates a project and refreshes the current page', async () => {
  const screen = await renderWithIntl(
    <ProjectForm
      orgSlug="acme"
      project={{
        description: 'Initial notes',
        id: 'project-id',
        name: 'Website',
        status: 'active',
      }}
    />,
  );
  await screen.getByLabelText('Name').fill('Updated website');
  await screen.getByRole('button', { name: 'Save changes' }).click();

  await vi.waitFor(() => {
    expect(updateProject).toHaveBeenCalledWith({
      description: 'Initial notes',
      id: 'project-id',
      name: 'Updated website',
      orgSlug: 'acme',
      status: 'active',
    });
  });
  expect(refresh).toHaveBeenCalledOnce();
});

test('opens the project form in the create dialog', async () => {
  const screen = await renderWithIntl(<CreateProjectDialog orgSlug="acme" />);
  await screen.getByRole('button', { name: 'New project' }).click();

  await expect.element(screen.getByRole('dialog')).toBeVisible();
  await expect.element(screen.getByLabelText('Name')).toBeVisible();
});

test('requires confirmation before deleting a project', async () => {
  const screen = await renderWithIntl(<DeleteProjectButton orgSlug="acme" id="project-id" />);
  await screen.getByRole('button', { name: 'Delete', exact: true }).click();

  const dialog = screen.getByRole('dialog');
  await expect
    .element(dialog.getByText('Delete this project? This cannot be undone.'))
    .toBeVisible();
  expect(deleteProject).not.toHaveBeenCalled();
});
