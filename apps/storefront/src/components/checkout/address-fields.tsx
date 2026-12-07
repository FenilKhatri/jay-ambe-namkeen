'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Input } from '@/components/ui/field';
import type { FormIn, FormOut, Serviceability } from './address-form-values';

export function AddressFields({
  form,
  service,
}: {
  form: UseFormReturn<FormIn, unknown, FormOut>;
  service: Serviceability;
}) {
  const t = useTranslations('components.checkout.addressFields');
  const { errors } = form.formState;
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Input
        label={t('fullName')}
        autoComplete="name"
        {...form.register('fullName')}
        error={errors.fullName?.message}
        wrapperClassName="sm:col-span-2"
      />
      <Input
        label={t('mobileNumber')}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        {...form.register('phone')}
        error={errors.phone?.message}
      />
      <Input
        label={t('whatsappNumber')}
        type="tel"
        inputMode="tel"
        optional
        {...form.register('whatsapp')}
        error={errors.whatsapp?.message}
      />
      <Input
        label={t('houseFlatBuildingStreet')}
        autoComplete="address-line1"
        {...form.register('line1')}
        error={errors.line1?.message}
        wrapperClassName="sm:col-span-2"
      />
      <Input
        label={t('apartmentSocietyOptional')}
        autoComplete="address-line2"
        optional
        {...form.register('line2')}
        error={errors.line2?.message}
        wrapperClassName="sm:col-span-2"
      />
      <Input
        label={t('pinCode')}
        inputMode="numeric"
        maxLength={6}
        autoComplete="postal-code"
        {...form.register('pincode')}
        error={errors.pincode?.message}
        hint={
          service.state === 'checking' ? (
            t('checkingDelivery')
          ) : service.state === 'ok' ? (
            <span className="text-success">{t('weDeliverHere')}</span>
          ) : service.state === 'no' ? (
            <span className="text-danger">{t('sorryWeDonTDeliver')}</span>
          ) : undefined
        }
      />
      <Input
        label={t('areaLocality')}
        list="service-localities"
        {...form.register('area')}
        error={errors.area?.message}
      />
      <datalist id="service-localities">
        {service.state === 'ok' && service.localities.map((l) => <option key={l} value={l} />)}
      </datalist>
      <Input
        label={t('city')}
        autoComplete="address-level2"
        {...form.register('city')}
        error={errors.city?.message}
      />
      <Input
        label={t('state')}
        autoComplete="address-level1"
        {...form.register('state')}
        error={errors.state?.message}
      />
      <Input
        label={t('landmark')}
        optional
        {...form.register('landmark')}
        error={errors.landmark?.message}
        wrapperClassName="sm:col-span-2"
      />
    </div>
  );
}
