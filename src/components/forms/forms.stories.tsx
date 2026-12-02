import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { PasswordField } from '@/components/forms/password-field';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';

type FormField = 'email' | 'password';

function FormShell({
  children,
  error,
}: {
  children: ReactNode;
  error?: { field: FormField; message: string };
}) {
  const form = useForm<{ email: string; password: string }>({
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (error) {
      form.setError(error.field, { message: error.message });
    }
  }, [error, form]);

  return (
    <FormProvider {...form}>
      <form
        aria-label="Form fields preview"
        className="w-80 space-y-4"
        onSubmit={(event) => event.preventDefault()}
      >
        {children}
      </form>
    </FormProvider>
  );
}

const meta = { title: 'Forms/Fields', component: FormShell } satisfies Meta<typeof FormShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {
  args: { children: null },
  render: () => (
    <FormShell>
      <TextField name="email" label="Email" type="email" />
    </FormShell>
  ),
};

export const TextWithError: Story = {
  args: { children: null },
  render: () => (
    <FormShell error={{ field: 'email', message: 'validation.email' }}>
      <TextField name="email" label="Email" type="email" />
    </FormShell>
  ),
};

export const Password: Story = {
  args: { children: null },
  render: () => (
    <FormShell>
      <PasswordField name="password" label="Password" />
    </FormShell>
  ),
};

export const PasswordWithError: Story = {
  args: { children: null },
  render: () => (
    <FormShell error={{ field: 'password', message: 'validation.passwordComplexity' }}>
      <PasswordField name="password" label="Password" />
    </FormShell>
  ),
};

export const Submit: Story = {
  args: { children: null },
  render: () => (
    <FormShell>
      <SubmitButton>Create account</SubmitButton>
    </FormShell>
  ),
};
