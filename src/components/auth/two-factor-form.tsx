'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { Route } from 'next';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form';

import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel } from '@/components/ui/field';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';
import { backupCodeSchema, totpSchema } from '@/validations/security';
import type { BackupCodeInput, TotpInput } from '@/validations/security';

type Mode = 'totp' | 'backup';
interface Props {
  callbackUrl: string;
}

function TrustDevice({
  checked,
  invalid,
  onChange,
}: {
  checked: boolean;
  invalid: boolean;
  onChange: (checked: boolean) => void;
}) {
  const t = useTranslations('auth.twoFactor');

  return (
    <Field orientation="horizontal" data-invalid={invalid}>
      <Checkbox
        id="trust-device"
        checked={checked}
        onCheckedChange={(value) => onChange(value === true)}
        aria-invalid={invalid}
      />
      <FieldLabel htmlFor="trust-device">{t('trustDevice')}</FieldLabel>
    </Field>
  );
}

function TotpForm({ callbackUrl }: Props) {
  const t = useTranslations('auth.twoFactor');
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<TotpInput>({
    resolver: zodResolver(totpSchema),
    defaultValues: { code: '', trustDevice: false },
  });
  const code = useWatch({ control: form.control, name: 'code' });
  const submittedCode = useRef<string | null>(null);
  const {
    formState: { isSubmitting },
    handleSubmit,
    setFocus,
    setValue,
  } = form;

  const onSubmit = useCallback(
    async (values: TotpInput) => {
      setFormError(null);
      const { error } = await authClient.twoFactor.verifyTotp({
        code: values.code,
        trustDevice: values.trustDevice,
      });

      if (error) {
        setFormError(authErrorKey(error, 'auth.errors.invalidCode'));
        setValue('code', '');
        return;
      }

      router.push(callbackUrl as Route);
      router.refresh();
    },
    [callbackUrl, router, setValue],
  );

  useEffect(() => {
    setFocus('code');
  }, [setFocus]);

  useEffect(() => {
    if (code.length !== 6) {
      submittedCode.current = null;
      return;
    }

    if (isSubmitting || submittedCode.current === code) {
      return;
    }

    submittedCode.current = code;
    void handleSubmit(onSubmit)();
  }, [code, handleSubmit, isSubmitting, onSubmit]);

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormError messageKey={formError} />
        <TextField
          name="code"
          label={t('code')}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          disabled={isSubmitting}
        />
        <Controller
          control={form.control}
          name="trustDevice"
          render={({ field, fieldState }) => (
            <TrustDevice
              checked={field.value}
              invalid={fieldState.invalid}
              onChange={(checked) => field.onChange(checked)}
            />
          )}
        />
        <SubmitButton className="w-full">{t('submit')}</SubmitButton>
      </form>
    </FormProvider>
  );
}

function BackupForm({ callbackUrl }: Props) {
  const t = useTranslations('auth.twoFactor');
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<BackupCodeInput>({
    resolver: zodResolver(backupCodeSchema),
    defaultValues: { code: '', trustDevice: false },
  });

  async function onSubmit(values: BackupCodeInput) {
    setFormError(null);
    const { error } = await authClient.twoFactor.verifyBackupCode({
      code: values.code,
      trustDevice: values.trustDevice,
    });

    if (error) {
      setFormError(authErrorKey(error, 'auth.errors.invalidCode'));
      return;
    }

    router.push(callbackUrl as Route);
    router.refresh();
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormError messageKey={formError} />
        <p className="text-muted-foreground text-sm">{t('backupDescription')}</p>
        <TextField name="code" label={t('backupCode')} autoComplete="off" />
        <Controller
          control={form.control}
          name="trustDevice"
          render={({ field, fieldState }) => (
            <TrustDevice
              checked={field.value}
              invalid={fieldState.invalid}
              onChange={(checked) => field.onChange(checked)}
            />
          )}
        />
        <SubmitButton className="w-full">{t('submit')}</SubmitButton>
      </form>
    </FormProvider>
  );
}

export function TwoFactorForm({ callbackUrl }: Props) {
  const t = useTranslations('auth.twoFactor');
  const [mode, setMode] = useState<Mode>('totp');

  return (
    <div className="space-y-4">
      {mode === 'totp' ? (
        <TotpForm callbackUrl={callbackUrl} />
      ) : (
        <BackupForm callbackUrl={callbackUrl} />
      )}
      <Button
        type="button"
        variant="ghost"
        className="w-full"
        onClick={() => setMode(mode === 'totp' ? 'backup' : 'totp')}
      >
        {mode === 'totp' ? t('useBackup') : t('useApp')}
      </Button>
    </div>
  );
}
