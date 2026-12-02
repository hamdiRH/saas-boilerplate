import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { PasswordStrength } from '@/components/auth/password-strength';
import { SocialButtons } from '@/components/auth/social-buttons';
import type { ProviderSummary } from '@/libs/auth-providers';

function Strength({ value }: { value: string }) {
  const form = useForm({ defaultValues: { password: '' } });

  useEffect(() => {
    form.setValue('password', value);
  }, [form, value]);

  return (
    <FormProvider {...form}>
      <div className="w-72">
        <PasswordStrength name="password" />
      </div>
    </FormProvider>
  );
}

const meta = { title: 'Auth/Widgets', component: Strength } satisfies Meta<typeof Strength>;
export default meta;
type Story = StoryObj<typeof meta>;

export const StrengthWeak: Story = { args: { value: 'Password' } };
export const StrengthFair: Story = { args: { value: 'Password123' } };
export const StrengthStrong: Story = { args: { value: 'Str0ng-Passw0rd-Is-Long!' } };

const providers: ProviderSummary[] = [
  { id: 'google', label: 'Google' },
  { id: 'github', label: 'GitHub' },
  { id: 'facebook', label: 'Facebook' },
];

export const SocialAll: Story = {
  args: { value: '' },
  render: () => (
    <div className="w-72">
      <SocialButtons providers={providers} callbackUrl="/dashboard" errorCallbackUrl="/sign-in" />
    </div>
  ),
};

export const SocialGithubOnly: Story = {
  args: { value: '' },
  render: () => (
    <div className="w-72">
      <SocialButtons
        providers={providers.slice(1, 2)}
        callbackUrl="/dashboard"
        errorCallbackUrl="/sign-in"
      />
    </div>
  ),
};
