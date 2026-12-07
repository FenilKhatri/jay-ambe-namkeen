'use client';

import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { passwordSchema } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, ApiError, errorMessage } from '@/lib/api/client';
import { useSession } from '@/providers/session-provider';

const passwordFormSchema = z
  .object({ currentPassword: z.string(), newPassword: passwordSchema, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export function PasswordCard() {
  const t = useTranslations('app.store.account.components.passwordCard');
  const { user } = useSession();
  const { toast } = useToast();
  const form = useForm<z.infer<typeof passwordFormSchema>>({ resolver: zodResolver(passwordFormSchema) });
  const onSubmit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await api('/auth/change-password', { method: 'POST', body: { currentPassword: currentPassword || '-', newPassword } });
      form.reset();
      toast({ tone: 'success', title: t('passwordUpdated'), description: t('otherDevicesHaveBeenSigned') });
    } catch (err) {
      if (err instanceof ApiError && err.fields.currentPassword) form.setError('currentPassword', { message: err.fields.currentPassword });
      toast({ tone: 'error', title: t('passwordNotChanged'), description: errorMessage(err) });
    }
  });
  return (
    <section className="rounded-2xl border border-line bg-paper p-6 md:p-8">
      <h2 className="text-2xl">{user?.hasPassword ? t('changePassword') : t('setAPassword')}</h2>
      {!user?.hasPassword && <p className="mt-1 text-[14px] text-muted">{t('youSignInWithGoogle')}</p>}
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-5 sm:grid-cols-2">
        {user?.hasPassword && <Input label={t('currentPassword')} type="password" autoComplete="current-password" {...form.register('currentPassword')} error={form.formState.errors.currentPassword?.message} wrapperClassName="sm:col-span-2" />}
        <Input label={t('newPassword')} type="password" autoComplete="new-password" {...form.register('newPassword')} error={form.formState.errors.newPassword?.message} />
        <Input label={t('confirmNewPassword')} type="password" autoComplete="new-password" {...form.register('confirm')} error={form.formState.errors.confirm?.message} />
        <div className="sm:col-span-2">
          <Button type="submit" variant="outline" loading={form.formState.isSubmitting}>
            {t('updatePassword')}</Button>
        </div>
      </form>
    </section>
  );
}
