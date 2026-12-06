'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { useRouter } from '@/i18n/navigation';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';
import { notify } from '@/libs/notify';
import { updateOrgSchema } from '@/validations/org';
import type { UpdateOrgInput } from '@/validations/org';

export function OrgSettingsForm({ org }: { org: { id: string; name: string; slug: string } }) {
  const t = useTranslations('org.settings');
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<UpdateOrgInput>({
    resolver: zodResolver(updateOrgSchema),
    defaultValues: { name: org.name, slug: org.slug },
  });

  async function onSubmit(values: UpdateOrgInput) {
    setFormError(null);
    const { error } = await authClient.organization.update({
      data: values,
      organizationId: org.id,
    });
    if (error) {
      setFormError(authErrorKey(error));
      return;
    }

    notify.success(t('saved'));
    router.replace(`/dashboard/${values.slug}/settings`);
    router.refresh();
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormError messageKey={formError} />
        <TextField name="name" label={t('name')} autoComplete="organization" />
        <div className="space-y-1">
          <TextField name="slug" label={t('slug')} autoComplete="off" />
          <p className="text-muted-foreground text-xs">{t('slugWarning')}</p>
        </div>
        <SubmitButton>{t('save')}</SubmitButton>
      </form>
    </FormProvider>
  );
}
