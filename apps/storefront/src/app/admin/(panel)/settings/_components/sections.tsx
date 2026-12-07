'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ImageDTO, PublicSettingsDTO } from '@jan/shared';
import { ErrorNote, Panel } from '@/components/admin/kit';
import { ImageField } from '@/components/admin/image-field';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/choice';
import { Input, Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';

function useSave(path: string, done: string, reload: () => Promise<void>) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (body: unknown) => {
    setBusy(true);
    setError(null);
    try {
      await api(`/admin/settings/${path}`, { method: 'PUT', body });
      toast({ tone: 'success', title: done });
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, save };
}

export function StoreSection({ s, reload }: { s: PublicSettingsDTO['store']; reload: () => Promise<void> }) {
  const t = useTranslations('app.admin.panel.settings.components.sections');
  const { busy, error, save } = useSave('store', t('storeDetailsSaved'), reload);
  const [storeName, setName] = useState(s.storeName);
  const [tagline, setTagline] = useState(s.tagline);
  const [description, setDescription] = useState(s.description);
  const [announcement, setAnnouncement] = useState(s.announcement ?? '');
  const [seoTitle, setSeoTitle] = useState(s.seoTitle);
  const [seoDescription, setSeoDesc] = useState(s.seoDescription);
  const [logo, setLogo] = useState<ImageDTO[]>(s.logo ? [s.logo] : []);
  const [favicon, setFavicon] = useState<ImageDTO[]>(s.favicon ? [s.favicon] : []);
  return (
    <Panel title={t('storeDetails')}>
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('storeName')} value={storeName} onChange={(e) => setName(e.target.value)} maxLength={80} />
          <Input label={t('tagline')} optional value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={120} />
        </div>
        <Textarea label={t('aboutTheStore')} optional value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} className="min-h-24" />
        <Input label={t('announcementBar')} optional hint={t('shownAtTheTopOf')} value={announcement} onChange={(e) => setAnnouncement(e.target.value)} maxLength={140} />
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageField label={t('logo')} value={logo} onChange={setLogo} scope="content" max={1} />
          <ImageField label={t('favicon')} value={favicon} onChange={setFavicon} scope="content" max={1} />
        </div>
        <Input label={t('searchTitle')} optional value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={70} />
        <Textarea label={t('searchDescription')} optional value={seoDescription} onChange={(e) => setSeoDesc(e.target.value)} maxLength={170} className="min-h-16" />
        <ErrorNote message={error} />
        <div>
          <Button pill loading={busy} onClick={() => void save({ storeName: storeName.trim(), tagline: tagline.trim(), description: description.trim(), logo: logo[0] ?? null, favicon: favicon[0] ?? null, announcement: announcement.trim() || undefined, seoTitle: seoTitle.trim(), seoDescription: seoDescription.trim(), theme: s.theme })}>
            {t('saveStoreDetails')}</Button>
        </div>
      </div>
    </Panel>
  );
}

export function ContactSection({ c, reload }: { c: PublicSettingsDTO['contact']; reload: () => Promise<void> }) {
  const t = useTranslations('app.admin.panel.settings.components.sections');
  const { busy, error, save } = useSave('contact', t('contactDetailsSaved'), reload);
  const [v, setV] = useState({ phone: c.phone ?? '', whatsapp: c.whatsapp ?? '', email: c.email ?? '', supportHours: c.supportHours ?? '', instagram: c.instagram ?? '', facebook: c.facebook ?? '', youtube: c.youtube ?? '', x: c.x ?? '' });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.value }));
  return (
    <Panel title={t('contactSocial')}>
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('phone')} hint={t('n10DigitMobileNumber')} inputMode="tel" value={v.phone} onChange={set('phone')} />
          <Input label={t('whatsapp')} inputMode="tel" value={v.whatsapp} onChange={set('whatsapp')} />
          <Input label={t('email')} type="email" value={v.email} onChange={set('email')} />
          <Input label={t('supportHours')} value={v.supportHours} onChange={set('supportHours')} maxLength={120} />
          <Input label={t('instagramLink')} optional value={v.instagram} onChange={set('instagram')} />
          <Input label={t('facebookLink')} optional value={v.facebook} onChange={set('facebook')} />
          <Input label={t('youtubeLink')} optional value={v.youtube} onChange={set('youtube')} />
          <Input label={t('xLink')} optional value={v.x} onChange={set('x')} />
        </div>
        <ErrorNote message={error} />
        <div>
          <Button pill loading={busy} onClick={() => void save(Object.fromEntries(Object.entries(v).map(([k, val]) => [k, val.trim()])))}>
            {t('saveContactDetails')}</Button>
        </div>
      </div>
    </Panel>
  );
}

export function PolicySection({ p, reload }: { p: PublicSettingsDTO['policy']; reload: () => Promise<void> }) {
  const t = useTranslations('app.admin.panel.settings.components.sections');
  const { busy, error, save } = useSave('policy', t('returnsPolicySaved'), reload);
  const [allowReturns, setReturns] = useState(p.allowReturns);
  const [allowReplacements, setReplacements] = useState(p.allowReplacements);
  const [requireImagesForDamage, setImages] = useState(p.requireImagesForDamage);
  const [hours, setHours] = useState(String(p.returnWindowHours));
  const [note, setNote] = useState(p.policyNote);
  return (
    <Panel title={t('returnsReplacements')}>
      <div className="flex flex-col gap-4">
        <Switch label={t('allowReturns')} checked={allowReturns} onChange={setReturns} />
        <Switch label={t('allowReplacements')} checked={allowReplacements} onChange={setReplacements} />
        <Switch label={t('requireAPhotoForDamage')} checked={requireImagesForDamage} onChange={setImages} />
        <Input label={t('requestWindowHoursAfterDelivery')} inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value)} />
        <Textarea label={t('policyNoteShownToCustomers')} optional value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className="min-h-24" />
        <ErrorNote message={error} />
        <div>
          <Button pill loading={busy} onClick={() => void save({ allowReturns, allowReplacements, requireImagesForDamage, returnWindowHours: Number(hours) || 0, policyNote: note.trim() })}>
            {t('savePolicy')}</Button>
        </div>
      </div>
    </Panel>
  );
}
