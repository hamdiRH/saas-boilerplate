'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';

import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRouter } from '@/i18n/navigation';
import { trackEvent } from '@/libs/analytics/client';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';
import { notify } from '@/libs/notify';
import { inviteSchema } from '@/validations/invitation';
import type { InviteInput } from '@/validations/invitation';

type InviteRole = 'admin' | 'member';

export function InviteMemberForm({
  organizationId,
  roles,
}: {
  organizationId: string;
  roles: InviteRole[];
}) {
  const t = useTranslations('org.invitations');
  const tRoles = useTranslations('org.roles');
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', role: 'member' },
  });

  async function onSubmit(values: InviteInput) {
    setFormError(null);
    try {
      const { error } = await authClient.organization.inviteMember({
        ...values,
        organizationId,
      });
      if (error) {
        setFormError(authErrorKey(error));
        if (error.code === 'INVITATION_EMAIL_FAILED') {
          router.refresh();
        }
        return;
      }
    } catch {
      setFormError('errors.internal');
      return;
    }
    trackEvent('member_invited', { role: values.role });
    notify.success(t('sent', { email: values.email }));
    form.reset();
    router.refresh();
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormError messageKey={formError} />
        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <TextField name="email" label={t('email')} type="email" autoComplete="off" />
          <Controller
            control={form.control}
            name="role"
            render={({ field, fieldState }) => {
              function handleRoleChange(value: string | null) {
                if (value) {
                  field.onChange(value);
                }
              }

              return (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="invite-role">{t('role')}</FieldLabel>
                  <Select name={field.name} value={field.value} onValueChange={handleRoleChange}>
                    <SelectTrigger id="invite-role" aria-invalid={fieldState.invalid}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role} value={role}>
                          {tRoles(role)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              );
            }}
          />
        </div>
        <SubmitButton>{t('send')}</SubmitButton>
      </form>
    </FormProvider>
  );
}
