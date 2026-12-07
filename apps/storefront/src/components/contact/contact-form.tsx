'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Send } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { CONTACT_TOPIC_LABELS, CONTACT_TOPICS, contactMessageSchema, type ContactTopic } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/ui/dropdown';
import { Input, Textarea } from '@/components/ui/field';
import { api, ApiError, errorMessage } from '@/lib/api/client';

type FormIn = z.input<typeof contactMessageSchema>;
type FormOut = z.output<typeof contactMessageSchema>;

export function ContactForm() {
  const L = useLabel();
  const tl = useTranslations('components.contact.contactForm');
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(contactMessageSchema), defaultValues: { topic: 'general' } });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await api('/contact', { method: 'POST', body: values });
      setSent(true);
      form.reset({ topic: 'general' });
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [field, message] of Object.entries(err.fields)) {
          if (field in contactMessageSchema.shape) form.setError(field as keyof FormIn, { message });
        }
      }
      setFormError(errorMessage(err));
    }
  });

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 py-6">
        <span className="flex size-14 items-center justify-center rounded-full bg-herb-soft text-herb">
          <CheckCircle2 className="size-7" />
        </span>
        <h3 className="font-serif text-3xl">{tl('messageSent')}</h3>
        <p className="max-w-sm text-[15px] text-ink-soft">{tl('thankYouForWritingTo')}</p>
        <Button variant="outline" pill onClick={() => setSent(false)}>
          {tl('sendAnotherMessage')}</Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Input label={tl('yourName')} autoComplete="name" {...form.register('name')} error={errors.name?.message} />
      <Input label={tl('email')} type="email" autoComplete="email" {...form.register('email')} error={errors.email?.message} />
      <Input label={tl('mobileNumber')} type="tel" inputMode="tel" autoComplete="tel-national" optional {...form.register('phone')} error={errors.phone?.message} />
      <Controller
        control={form.control}
        name="topic"
        render={({ field }) => (
          <Dropdown<ContactTopic> label={tl('topic')} value={field.value} onChange={field.onChange} options={CONTACT_TOPICS.map((t) => ({ value: t, label: L(CONTACT_TOPIC_LABELS[t]) }))} error={errors.topic?.message} />
        )}
      />
      <Textarea label={tl('message')} wrapperClassName="sm:col-span-2" className="min-h-36" placeholder={tl('tellUsHowWeCan')} {...form.register('message')} error={errors.message?.message} />
      {formError && (
        <p role="alert" className="rounded-lg bg-terracotta-soft px-3 py-2.5 text-[14px] text-danger sm:col-span-2">
          {formError}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
        <p className="text-[13px] text-muted">{tl('weOnlyUseYourDetails')}</p>
        <Button type="submit" size="lg" pill loading={form.formState.isSubmitting} iconRight={<Send className="size-4" />}>
          {tl('sendMessage')}</Button>
      </div>
    </form>
  );
}
