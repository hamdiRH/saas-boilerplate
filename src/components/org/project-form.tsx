'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';

import { createProject, updateProject } from '@/actions/projects';
import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { TextareaField } from '@/components/forms/textarea-field';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRouter } from '@/i18n/navigation';
import { notify } from '@/libs/notify';
import { applyActionError } from '@/utils/form-errors';
import { projectSchema } from '@/validations/project';
import type { ProjectFormInput } from '@/validations/project';

interface ProjectFormProps {
  orgSlug: string;
  project?: { id: string } & ProjectFormInput;
  onDone?: () => void;
}

export function ProjectForm({ orgSlug, project, onDone }: ProjectFormProps) {
  const t = useTranslations('org.projects');
  const router = useRouter();
  const statusId = useId();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ProjectFormInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: project?.name ?? '',
      description: project?.description ?? '',
      status: project?.status ?? 'active',
    },
  });

  async function onSubmit(values: ProjectFormInput) {
    setFormError(null);
    const result = project
      ? await updateProject({ ...values, orgSlug, id: project.id })
      : await createProject({ ...values, orgSlug });

    if (!result.ok) {
      setFormError(applyActionError(form, result.error));
      return;
    }

    notify.success(project ? t('saved') : t('created'));
    onDone?.();
    if (project) {
      router.refresh();
    } else {
      router.push(`/dashboard/${orgSlug}/projects/${result.data.id}`);
    }
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormError messageKey={formError} />
        <TextField name="name" label={t('name')} autoComplete="off" />
        <TextareaField name="description" label={t('description_field')} rows={4} />
        <Controller
          control={form.control}
          name="status"
          render={({ field, fieldState }) => {
            function handleStatusChange(value: ProjectFormInput['status'] | null) {
              if (value) {
                field.onChange(value);
              }
            }

            return (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={statusId}>{t('status')}</FieldLabel>
                <Select name={field.name} value={field.value} onValueChange={handleStatusChange}>
                  <SelectTrigger id={statusId} aria-invalid={fieldState.invalid}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t('statusActive')}</SelectItem>
                    <SelectItem value="archived">{t('statusArchived')}</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            );
          }}
        />
        <SubmitButton>{project ? t('save') : t('create')}</SubmitButton>
      </form>
    </FormProvider>
  );
}
