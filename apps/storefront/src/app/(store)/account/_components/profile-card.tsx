'use client';

import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { useSession } from '@/providers/session-provider';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  phone: z.string().trim().regex(/^(\+91|0)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number').or(z.literal('')),
  whatsapp: z.string().trim().regex(/^(\+91|0)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number').or(z.literal('')),
});

export function ProfileCard() {
  const t = useTranslations('app.store.account.components.profileCard');
  const { user, reload } = useSession();
  const { toast } = useToast();
  const form = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), values: { name: user?.name ?? '', phone: user?.phone ?? '', whatsapp: user?.whatsapp ?? '' } });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await api('/account/profile', { method: 'PATCH', body: { name: values.name, ...(values.phone ? { phone: values.phone } : {}), ...(values.whatsapp ? { whatsapp: values.whatsapp } : {}) } });
      await reload();
      toast({ tone: 'success', title: t('profileUpdated') });
    } catch (err) {
      toast({ tone: 'error', title: t('profileNotUpdated'), description: errorMessage(err) });
    }
  });
  return (
    <section className="rounded-2xl border border-line bg-paper p-6 md:p-8">
      <h2 className="text-2xl">{t('profile')}</h2>
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-5 sm:grid-cols-2">
        <Input label={t('fullName')} {...form.register('name')} error={form.formState.errors.name?.message} wrapperClassName="sm:col-span-2" />
        <Input label={t('mobile')} type="tel" {...form.register('phone')} error={form.formState.errors.phone?.message} />
        <Input label={t('whatsapp')} type="tel" optional {...form.register('whatsapp')} error={form.formState.errors.whatsapp?.message} />
        <Input label={t('email')} value={user?.email ?? ''} disabled hint={t('contactSupportToChangeYour')} wrapperClassName="sm:col-span-2" />
        <div className="sm:col-span-2">
          <Button type="submit" loading={form.formState.isSubmitting} disabled={!form.formState.isDirty}>
            {t('saveChanges')}</Button>
        </div>
      </form>
    </section>
  );
}
