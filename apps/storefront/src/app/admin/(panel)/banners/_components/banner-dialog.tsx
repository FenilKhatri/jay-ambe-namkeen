'use client';

import { useTranslations } from 'next-intl';
import { ErrorNote } from '@/components/admin/kit';
import { ImageField } from '@/components/admin/image-field';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/choice';
import { Dialog } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/field';
import type { Form } from './banner-form';

export function BannerDialog({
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
  const t = useTranslations('app.admin.panel.banners.components.bannerDialog');
  return (
    <Dialog open={open} onClose={onClose} title={isNew ? t('newBanner') : t('editBanner')} size="lg">
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('smallHeading')} optional value={form.eyebrow} onChange={(e) => patch({ eyebrow: e.target.value })} maxLength={60} />
          <Input label={t('headline')} value={form.headline} onChange={(e) => patch({ headline: e.target.value })} maxLength={120} />
          <Input label={t('highlightedWords')} optional hint={t('shownInGoldItalics')} value={form.accent} onChange={(e) => patch({ accent: e.target.value })} maxLength={60} />
          <Input label={t('sortOrder')} inputMode="numeric" value={form.sortOrder} onChange={(e) => patch({ sortOrder: e.target.value })} />
        </div>
        <Textarea label={t('description')} optional value={form.description} onChange={(e) => patch({ description: e.target.value })} maxLength={300} className="min-h-20" />
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageField label={t('bannerImageWide')} value={form.image} onChange={(image) => patch({ image })} scope="content" max={1} />
          <ImageField label={t('mobileImageOptional')} value={form.mobileImage} onChange={(mobileImage) => patch({ mobileImage })} scope="content" max={1} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('buttonText')} value={form.ctaLabel} onChange={(e) => patch({ ctaLabel: e.target.value })} maxLength={30} />
          <Input label={t('buttonLink')} value={form.ctaHref} onChange={(e) => patch({ ctaHref: e.target.value })} hint={t('eGProducts')} />
          <Input label={t('secondButtonText')} optional value={form.secondaryCtaLabel} onChange={(e) => patch({ secondaryCtaLabel: e.target.value })} maxLength={30} />
          <Input label={t('secondButtonLink')} optional value={form.secondaryCtaHref} onChange={(e) => patch({ secondaryCtaHref: e.target.value })} />
        </div>
        <Switch label={t('showOnTheHomePage')} checked={form.isActive} onChange={(isActive) => patch({ isActive })} />
        <ErrorNote message={formError} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" pill onClick={onClose}>
            {t('cancel')}</Button>
          <Button pill loading={busy} onClick={onSave}>
            {t('saveBanner')}</Button>
        </div>
      </div>
    </Dialog>
  );
}
