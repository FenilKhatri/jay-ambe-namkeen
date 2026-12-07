'use client';

import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { registerSchema, type LoginResult } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { api, ApiError, errorMessage } from '@/lib/api/client';
import { safeReturnTo } from '@/lib/pending-action';
import { useSession } from '@/providers/session-provider';
import { GoogleButton } from './login-form';

const formSchema = registerSchema
  .extend({ phone: z.string().trim().optional(), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });
type FormValues = z.input<typeof formSchema>;

export function RegisterForm() {
  const t = useTranslations('components.account.registerForm');
  const params = useSearchParams();
  const router = useRouter();
  const { setUser } = useSession();
  const [formError, setFormError] = useState<string | null>(null);
  const returnTo = safeReturnTo(params.get('returnTo'), '/account');
  const form = useForm<FormValues>({ resolver: zodResolver(formSchema) });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async ({ confirm: _confirm, phone, ...values }) => {
    setFormError(null);
    try {
      const result = await api<LoginResult>('/auth/register', { method: 'POST', body: { ...values, ...(phone ? { phone } : {}) } });
      if (result.status === 'ok') {
        setUser(result.user);
        router.replace(returnTo);
        router.refresh();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [field, message] of Object.entries(err.fields)) {
          if (field === 'name' || field === 'email' || field === 'password' || field === 'phone') form.setError(field, { message });
        }
      }
      setFormError(errorMessage(err));
    }
  });

  return (
    <div>
      <GoogleButton returnTo={returnTo} />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <Input label={t('fullName')} autoComplete="name" {...form.register('name')} error={errors.name?.message} />
        <Input label={t('email')} type="email" autoComplete="email" {...form.register('email')} error={errors.email?.message} />
        <Input label={t('mobileNumber')} type="tel" inputMode="tel" autoComplete="tel-national" optional {...form.register('phone')} error={errors.phone?.message} hint={t('usedOnlyForDeliveryUpdates')} />
        <Input label={t('password')} type="password" autoComplete="new-password" {...form.register('password')} error={errors.password?.message} hint={t('atLeast10CharactersWith')} />
        <Input label={t('confirmPassword')} type="password" autoComplete="new-password" {...form.register('confirm')} error={errors.confirm?.message} />
        {formError && <p role="alert" className="rounded-xl bg-terracotta-soft px-3 py-2.5 text-[14px] text-danger">{formError}</p>}
        <Button type="submit" size="lg" pill loading={form.formState.isSubmitting}>
          {t('createAccount')}</Button>
        <p className="text-[12px] leading-relaxed text-muted">
          {t.rich('byCreatingAnAccountYou', { a0: (c) => <a href="/terms" className="underline">{c}</a>, a1: (c) => <a href="/privacy-policy" className="underline">{c}</a> })}</p>
      </form>
    </div>
  );
}
