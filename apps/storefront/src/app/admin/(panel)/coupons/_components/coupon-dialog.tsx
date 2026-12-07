'use client';

import { useTranslations } from 'next-intl';
import { ErrorNote } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { RadioGroup, Switch } from '@/components/ui/choice';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/field';
import type { Form } from './coupon-form';

export function CouponDialog({
  open,
  isNew,
  form,
  patch,
  busy,
  formError,
  onClose,
  onSave,
}: {
  open: boolean;
  isNew: boolean;
  form: Form;
  patch: (p: Partial<Form>) => void;
  busy: boolean;
  formError: string | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const t = useTranslations('app.admin.panel.coupons.components.couponDialog');
  return (
    <Dialog open={open} onClose={onClose} title={isNew ? t('newCoupon') : t('editCoupon')}>
      <div className="flex flex-col gap-4">
        <Input label={t('code')} value={form.code} onChange={(e) => patch({ code: e.target.value.toUpperCase() })} maxLength={24} />
        <Input label={t('description')} optional value={form.description} onChange={(e) => patch({ description: e.target.value })} maxLength={200} />
        <RadioGroup<'percentage' | 'fixed'> name="coupon-type" legend={t('discountType')} variant="chip" value={form.discountType} onChange={(discountType) => patch({ discountType })} options={[{ value: 'percentage', label: t('percentage') }, { value: 'fixed', label: t('fixedAmount') }]} />
        <div className="grid grid-cols-2 gap-3">
          <Input label={form.discountType === 'percentage' ? t('percentOff') : t('amountOff')} inputMode="decimal" value={form.value} onChange={(e) => patch({ value: e.target.value })} />
          {form.discountType === 'percentage' && <Input label={t('maxDiscount')} optional inputMode="decimal" value={form.maxDiscount} onChange={(e) => patch({ maxDiscount: e.target.value })} />}
          <Input label={t('minimumOrder')} inputMode="decimal" value={form.minOrder} onChange={(e) => patch({ minOrder: e.target.value })} />
          <Input label={t('expiresOn')} optional type="date" value={form.expires} onChange={(e) => patch({ expires: e.target.value })} />
          <Input label={t('totalUses')} optional inputMode="numeric" hint={t('blankUnlimited')} value={form.usageLimit} onChange={(e) => patch({ usageLimit: e.target.value })} />
          <Input label={t('usesPerCustomer')} inputMode="numeric" value={form.perUser} onChange={(e) => patch({ perUser: e.target.value })} />
        </div>
        <Switch label={t('active')} checked={form.isActive} onChange={(isActive) => patch({ isActive })} />
        <ErrorNote message={formError} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" pill onClick={onClose}>
            {t('cancel')}</Button>
          <Button pill loading={busy} onClick={onSave}>
            {t('saveCoupon')}</Button>
        </div>
      </div>
    </Dialog>
  );
}
