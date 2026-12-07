'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { addressInputSchema, type AddressDTO, type PublicSettingsDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/choice';
import { Skeleton } from '@/components/ui/spinner';
import { api, ApiError, errorMessage } from '@/lib/api/client';
import { cn } from '@/lib/cn';
import { AddressFields } from './address-fields';
import { toFormValues, type FormIn, type FormOut, type Serviceability } from './address-form-values';

const LocationPicker = dynamic(() => import('./location-picker').then((m) => m.LocationPicker), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full md:h-72" />,
});

interface Props {
  initial?: AddressDTO | null;
  maps: PublicSettingsDTO['maps'];
  onSaved: (address: AddressDTO) => void;
  onCancel?: () => void;
  submitLabel?: string;
}

export function AddressForm({
  initial,
  maps,
  onSaved,
  onCancel,
  submitLabel = 'Save address',
}: Props) {
  const L = useLabel();
  const t = useTranslations('components.checkout.addressForm');
  const [formError, setFormError] = useState<string | null>(null);
  const [service, setService] = useState<Serviceability>({ state: 'idle' });
  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(addressInputSchema),
    defaultValues: toFormValues(initial),
  });
  const pincode = form.watch('pincode');
  const label = form.watch('label');

  useEffect(() => {
    if (!pincode || !/^[1-9]\d{5}$/.test(pincode)) {
      setService({ state: 'idle' });
      return;
    }
    setService({ state: 'checking' });
    const ctrl = new AbortController();
    api<{ serviceable: boolean; localities: string[] }>(
      `/storefront/service-areas/check?pincode=${pincode}`,
      { signal: ctrl.signal },
    )
      .then((r) =>
        setService(r.serviceable ? { state: 'ok', localities: r.localities } : { state: 'no' }),
      )
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [pincode]);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        const res = initial
          ? await api<{ address: AddressDTO }>(`/account/addresses/${initial.id}`, {
              method: 'PUT',
              body: values,
            })
          : await api<{ address: AddressDTO }>('/account/addresses', {
              method: 'POST',
              body: values,
            });
        onSaved(res.address);
      } catch (err) {
        if (err instanceof ApiError) {
          for (const [field, message] of Object.entries(err.fields)) {
            if (field in addressInputSchema.shape)
              form.setError(field as keyof FormIn, { message });
          }
        }
        setFormError(errorMessage(err));
      }
    },
    () => setFormError(t('pleaseCheckTheHighlightedFields')),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <fieldset>
        <legend className="text-ink-soft mb-2 text-[13px] font-medium">{t('saveAs')}</legend>
        <div className="flex gap-2">
          {['Home', 'Work', 'Other'].map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={label === l}
              onClick={() => form.setValue('label', l)}
              className={cn(
                'h-9 rounded-full border px-4 text-[13px] transition-colors',
                label === l
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line-strong/70 hover:border-ink',
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </fieldset>

      <AddressFields form={form} service={service} />

      <div>
        <p className="text-ink-soft mb-2 text-[13px] font-medium">{t('deliveryPin')}</p>
        <Controller
          control={form.control}
          name="location"
          render={({ field }) => (
            <LocationPicker
              value={field.value ?? null}
              onChange={field.onChange}
              defaultCenter={maps.defaultCenter}
              provider={maps.provider}
            />
          )}
        />
      </div>

      <Controller
        control={form.control}
        name="isDefault"
        render={({ field }) => (
          <Checkbox
            label={t('makeThisMyDefaultAddress')}
            checked={Boolean(field.value)}
            onChange={(e) => field.onChange(e.target.checked)}
          />
        )}
      />

      {formError && (
        <p
          role="alert"
          className="bg-terracotta-soft text-danger rounded-2xl px-3 py-2.5 text-[14px]"
        >
          {formError}
        </p>
      )}
      <div className="flex justify-end gap-3">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            {t('cancel')}</Button>
        )}
        <Button type="submit" loading={form.formState.isSubmitting}>
          {L(submitLabel)}
        </Button>
      </div>
    </form>
  );
}
