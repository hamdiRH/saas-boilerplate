'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';

import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useRouter } from '@/i18n/navigation';
import { trackEvent } from '@/libs/analytics/client';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';
import { notify } from '@/libs/notify';
import { checkSlug, slugify } from '@/libs/slug';
import { createOrgSchema } from '@/validations/org';
import type { CreateOrgInput } from '@/validations/org';

type Availability = 'unknown' | 'available' | 'taken';
interface AvailabilityResult {
  slug: string;
  status: 'available' | 'taken' | 'error';
}

export function CreateOrganizationForm() {
  const t = useTranslations('org.create');
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [availabilityResult, setAvailabilityResult] = useState<AvailabilityResult | null>(null);

  const form = useForm<CreateOrgInput>({
    resolver: zodResolver(createOrgSchema),
    defaultValues: { name: '', slug: '' },
  });

  const slug = useWatch({ control: form.control, name: 'slug' });
  const debouncedSlug = useDebouncedValue(slug);

  const availability: Availability | 'error' =
    checkSlug(slug) === 'ok' && slug === debouncedSlug && availabilityResult?.slug === slug
      ? availabilityResult.status
      : 'unknown';
  const availabilityError = availability === 'error';

  useEffect(() => {
    if (checkSlug(debouncedSlug) !== 'ok') {
      return;
    }
    let active = true;
    async function checkAvailability() {
      try {
        const { data, error } = await authClient.organization.checkSlug({ slug: debouncedSlug });
        if (!active) {
          return;
        }
        if (error?.code === 'ORGANIZATION_SLUG_ALREADY_TAKEN' || data?.status === false) {
          setAvailabilityResult({ slug: debouncedSlug, status: 'taken' });
          return;
        }
        if (error || data?.status !== true) {
          setAvailabilityResult({ slug: debouncedSlug, status: 'error' });
          return;
        }
        setAvailabilityResult({ slug: debouncedSlug, status: 'available' });
      } catch {
        if (active) {
          setAvailabilityResult({ slug: debouncedSlug, status: 'error' });
        }
      }
    }
    void checkAvailability();
    return () => {
      active = false;
    };
  }, [debouncedSlug]);

  async function onSubmit(values: CreateOrgInput) {
    setFormError(null);
    const { data, error } = await authClient.organization.create(values);
    if (error || !data) {
      setFormError(authErrorKey(error));
      return;
    }

    const { error: activeError } = await authClient.organization.setActive({
      organizationId: data.id,
    });
    if (activeError) {
      notify.error(t('activeFailed'));
    } else {
      notify.success(t('created'));
    }
    trackEvent('org_created', { via: 'form' });
    router.push(`/dashboard/${data.slug}`);
    router.refresh();
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormError messageKey={formError} />
        <TextField
          name="name"
          label={t('name')}
          autoComplete="organization"
          onInput={(event) => {
            if (!slugTouched) {
              const suggestedSlug = slugify(event.currentTarget.value);
              form.setValue('slug', suggestedSlug, { shouldValidate: suggestedSlug.length > 0 });
            }
          }}
        />
        <div className="space-y-1">
          <TextField
            name="slug"
            label={t('slug')}
            autoComplete="off"
            onInput={() => setSlugTouched(true)}
          />
          <p className="text-muted-foreground text-xs" aria-live="polite">
            {availabilityError ? (
              <span className="text-destructive">{t('slugCheckFailed')}</span>
            ) : null}
            {availability === 'available' ? (
              <span className="text-primary">{t('slugAvailable')}</span>
            ) : null}
            {availability === 'taken' ? (
              <span className="text-destructive">{t('slugTaken')}</span>
            ) : null}
            {availability === 'unknown' && !availabilityError
              ? t('slugHint', { slug: slug || '…' })
              : null}
          </p>
        </div>
        <SubmitButton disabled={availability === 'taken'}>{t('submit')}</SubmitButton>
      </form>
    </FormProvider>
  );
}
