'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { loginSchema, mfaCodeSchema, type LoginInput, type LoginResult, type MfaCodeInput } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { api, ApiError, errorMessage } from '@/lib/api/client';
import { safeReturnTo } from '@/lib/pending-action';
import { useSession } from '@/providers/session-provider';
import { GoogleButton } from './google-button';

// Re-exported so existing `import { GoogleButton } from './login-form'` callers keep working.
export { GoogleButton };

const OAUTH_ERRORS: Record<string, string> = {
  google_unavailable: 'Google sign-in is not available right now. Please use your email and password.',
  forbidden: 'This Google account cannot be used here.',
  account_suspended: 'This account has been suspended. Please contact support.',
  bad_request: 'Google sign-in could not be completed. Please try again.',
  google_failed: 'Google sign-in could not be completed. Please try again.',
};

type Step = { kind: 'credentials' } | { kind: 'mfa' } | { kind: 'mfa_setup'; secret: string; otpauthUrl: string };

export function LoginForm({ audience = 'customer' }: { audience?: 'customer' | 'admin' }) {
  const t = useTranslations('components.account.loginForm');
  const L = useLabel();
  const params = useSearchParams();
  const router = useRouter();
  const { setUser } = useSession();
  const [step, setStep] = useState<Step>({ kind: 'credentials' });
  const [formError, setFormError] = useState<string | null>(() => L(OAUTH_ERRORS[params.get('error') ?? '']) ?? null);
  const fallback = audience === 'admin' ? '/admin' : '/account';
  const returnTo = safeReturnTo(params.get('returnTo'), fallback);

  const creds = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });
  const mfa = useForm<MfaCodeInput>({ resolver: zodResolver(mfaCodeSchema) });

  const finish = (result: LoginResult) => {
    if (result.status === 'ok') {
      setUser(result.user);
      router.replace(result.user.kind === 'admin' && !returnTo.startsWith('/admin') ? '/admin' : returnTo);
      router.refresh();
    } else if (result.status === 'mfa_required') setStep({ kind: 'mfa' });
    else setStep({ kind: 'mfa_setup', secret: result.secret, otpauthUrl: result.otpauthUrl });
  };

  const onCredentials = creds.handleSubmit(async (values) => {
    setFormError(null);
    try {
      finish(await api<LoginResult>('/auth/login', { method: 'POST', body: values }));
    } catch (err) {
      setFormError(errorMessage(err));
    }
  });

  const onMfa = mfa.handleSubmit(async (values) => {
    setFormError(null);
    try {
      finish(await api<LoginResult>('/auth/mfa/verify', { method: 'POST', body: values }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setStep({ kind: 'credentials' });
      setFormError(errorMessage(err));
    }
  });

  if (step.kind !== 'credentials') {
    return (
      <form onSubmit={onMfa} noValidate className="flex flex-col gap-5">
        {step.kind === 'mfa_setup' ? (
          <div className="rounded-xl border border-line bg-paper p-4 text-[14px] leading-relaxed text-ink-soft">
            <p className="font-medium text-ink">{t('setUpTwoStepVerification')}</p>
            <p className="mt-1">{t('addThisKeyToAn')}</p>
            <p className="mt-3 break-all rounded-lg bg-cream px-3 py-2 font-mono text-[13px] tracking-wider text-ink">{step.secret}</p>
            <a href={step.otpauthUrl} className="mt-2 inline-block text-[13px] underline underline-offset-4">
              {t('openInAuthenticatorApp')}</a>
          </div>
        ) : (
          <p className="text-[15px] text-muted">{t('enterThe6DigitCode')}</p>
        )}
        <Input label={t('verificationCode')} inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus {...mfa.register('code')} error={mfa.formState.errors.code?.message} />
        {formError && <p role="alert" className="rounded-xl bg-terracotta-soft px-3 py-2.5 text-[14px] text-danger">{formError}</p>}
        <Button type="submit" size="lg" pill loading={mfa.formState.isSubmitting}>
          {t('verifyAndSignIn')}</Button>
      </form>
    );
  }

  return (
    <div>
      {audience === 'customer' && returnTo.startsWith('/checkout') && (
        <p role="status" className="bg-herb-soft text-herb-deep mb-5 rounded-[12px] px-4 py-3 text-[14.5px] leading-snug">
          {t('cartIsKept')}
        </p>
      )}
      {audience === 'customer' && <GoogleButton returnTo={returnTo} />}
      <form onSubmit={onCredentials} noValidate className="flex flex-col gap-5">
        <Input label={t('email')} type="email" autoComplete="email" {...creds.register('email')} error={creds.formState.errors.email?.message} />
        <Input
          label={t('password')}
          type="password"
          autoComplete="current-password"
          {...creds.register('password')}
          error={creds.formState.errors.password?.message}
          hint={
            audience === 'customer' ? (
              <Link href="/forgot-password" className="underline underline-offset-4 hover:text-ink">
                {t('forgotYourPassword')}</Link>
            ) : undefined
          }
        />
        {formError && <p role="alert" className="rounded-xl bg-terracotta-soft px-3 py-2.5 text-[14px] text-danger">{formError}</p>}
        <Button type="submit" size="lg" pill loading={creds.formState.isSubmitting}>
          {t('signIn')}</Button>
      </form>
    </div>
  );
}
