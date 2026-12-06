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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { trackEvent } from '@/libs/analytics/client';
import { authClient } from '@/libs/auth-client';
import { authErrorKey } from '@/libs/auth-error-keys';
import { backupCodeSchema, totpSchema } from '@/validations/security';
import type { BackupCodeInput, TotpInput } from '@/validations/security';

type Mode = 'totp' | 'backup' | 'email';
interface Props {
  callbackUrl: string;
  emailOtpEnabled?: boolean;
}

function TextFieldLite({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor="otp-code">{label}</Label>
      <Input
        id="otp-code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={value}
        onChange={(event) => onChange(event.target.value.replaceAll(/\D/gu, ''))}
      />
    </div>
  );
}

function EmailOtpForm({ callbackUrl }: { callbackUrl: string }) {
  const t = useTranslations('auth.twoFactor');
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setError(null);
    setBusy(true);
    const { error: failure } = await authClient.twoFactor.sendOtp();
    setBusy(false);
    if (failure) {
      return setError(authErrorKey(failure));
    }
    setSent(true);
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const { error: failure } = await authClient.twoFactor.verifyOtp({ code });
    setBusy(false);
    if (failure) {
      return setError(authErrorKey(failure, 'auth.errors.invalidCode'));
    }
    trackEvent('user_signed_in', { method: 'two_factor' });
    router.push(callbackUrl as Route);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <FormError messageKey={error} />
      {sent ? (
        <form onSubmit={verify} className="space-y-4">
          <p className="text-muted-foreground text-sm">{t('emailSent')}</p>
          <TextFieldLite value={code} onChange={setCode} label={t('code')} />
          <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
            {t('submit')}
          </Button>
        </form>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">{t('emailDescription')}</p>
          <Button type="button" className="w-full" disabled={busy} onClick={send}>
            {t('sendEmail')}
          </Button>
        </>
      )}
    </div>
  );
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

      trackEvent('user_signed_in', { method: 'two_factor' });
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

    trackEvent('user_signed_in', { method: 'two_factor' });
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

export function TwoFactorForm({ callbackUrl, emailOtpEnabled = false }: Props) {
  const t = useTranslations('auth.twoFactor');
  const [mode, setMode] = useState<Mode>('totp');

  return (
    <div className="space-y-2">
      {mode === 'totp' ? <TotpForm callbackUrl={callbackUrl} /> : null}
      {mode === 'backup' ? <BackupForm callbackUrl={callbackUrl} /> : null}
      {mode === 'email' ? <EmailOtpForm callbackUrl={callbackUrl} /> : null}

      {mode === 'totp' ? null : (
        <Button type="button" variant="ghost" className="w-full" onClick={() => setMode('totp')}>
          {t('useApp')}
        </Button>
      )}
      {mode === 'backup' ? null : (
        <Button type="button" variant="ghost" className="w-full" onClick={() => setMode('backup')}>
          {t('useBackup')}
        </Button>
      )}
      {emailOtpEnabled && mode !== 'email' ? (
        <Button type="button" variant="ghost" className="w-full" onClick={() => setMode('email')}>
          {t('useEmail')}
        </Button>
      ) : null}
    </div>
  );
}
