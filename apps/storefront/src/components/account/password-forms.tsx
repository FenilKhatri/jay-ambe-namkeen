'use client';

import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { forgotPasswordSchema, passwordSchema, type ForgotPasswordInput } from '@jan/shared';
import { Button, ButtonLink } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { api, errorMessage } from '@/lib/api/client';

export function ForgotPasswordForm() {
  const t = useTranslations('components.account.passwordForms');
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const res = await api<{ message: string }>('/auth/forgot-password', { method: 'POST', body: values });
      setSent(res.message);
    } catch (err) {
      setError(errorMessage(err));
    }
  });

  if (sent) {
    return (
      <div role="status" className="rounded-xl border border-line bg-paper p-6">
        <CheckCircle2 className="size-6 text-success" />
        <p className="mt-3 text-[15px] text-ink">{sent}</p>
        <p className="mt-2 text-[14px] text-muted">{t('theLinkExpiresIn30')}</p>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Input label={t('email')} type="email" autoComplete="email" {...form.register('email')} error={form.formState.errors.email?.message} />
      {error && <p role="alert" className="rounded-xl bg-terracotta-soft px-3 py-2.5 text-[14px] text-danger">{error}</p>}
      <Button type="submit" size="lg" pill loading={form.formState.isSubmitting}>
        {t('sendResetLink')}</Button>
    </form>
  );
}

const resetSchema = z.object({ password: passwordSchema, confirm: z.string() }).refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export function ResetPasswordForm() {
  const t = useTranslations('components.account.passwordForms');
  const token = useSearchParams().get('token') ?? '';
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setError(null);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, password } });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  });

  if (!token) {
    return (
      <p className="text-[15px] text-muted">
        {t.rich('thisResetLinkIsIncomplete', { link0: (c) => <Link href="/forgot-password" className="text-ink underline">{c}</Link> })}</p>
    );
  }
  if (done) {
    return (
      <div role="status" className="flex flex-col gap-5">
        <p className="text-[15px] text-ink">{t('yourPasswordHasBeenChanged')}</p>
        <ButtonLink href="/login" size="lg">
          {t('signIn')}</ButtonLink>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Input label={t('newPassword')} type="password" autoComplete="new-password" {...form.register('password')} error={form.formState.errors.password?.message} hint={t('atLeast10CharactersWith')} />
      <Input label={t('confirmNewPassword')} type="password" autoComplete="new-password" {...form.register('confirm')} error={form.formState.errors.confirm?.message} />
      {error && <p role="alert" className="rounded-xl bg-terracotta-soft px-3 py-2.5 text-[14px] text-danger">{error}</p>}
      <Button type="submit" size="lg" pill loading={form.formState.isSubmitting}>
        {t('setNewPassword')}</Button>
    </form>
  );
}

export function VerifyEmail() {
  const t = useTranslations('components.account.passwordForms');
  const token = useSearchParams().get('token') ?? '';
  const [state, setState] = useState<'working' | 'done' | 'error'>(token ? 'working' : 'error');
  const [message, setMessage] = useState('This verification link is incomplete.');

  useEffect(() => {
    if (!token) return;
    api('/auth/verify-email', { method: 'POST', body: { token } })
      .then(() => setState('done'))
      .catch((err: unknown) => {
        setMessage(errorMessage(err));
        setState('error');
      });
  }, [token]);

  if (state === 'working') return <Spinner className="size-6 text-muted" label={t('verifying')} />;
  return (
    <div role="status" className="flex flex-col gap-5">
      <p className="text-[15px] text-ink">{state === 'done' ? t('thankYouYourEmailAddress') : message}</p>
      <ButtonLink href={state === 'done' ? '/account' : '/login'} size="lg">
        {state === 'done' ? t('goToYourAccount') : t('signIn')}
      </ButtonLink>
    </div>
  );
}
