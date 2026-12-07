'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { BannerDTO } from '@jan/shared';
import { ErrorNote, PageHeader, Panel, useAdminQuery, useConfirm } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { BannerCard } from './_components/banner-card';
import { BannerDialog } from './_components/banner-dialog';
import { blank, toBody, toForm, type Form } from './_components/banner-form';

export default function AdminBannersPage() {
  const t = useTranslations('app.admin.panel.banners.page');
  const { toast } = useToast();
  const { data, loading, error, reload } = useAdminQuery<{ items: BannerDTO[] }>('/banners');
  const [editing, setEditing] = useState<BannerDTO | 'new' | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));
  const { ask, dialog } = useConfirm();

  const open = (b: BannerDTO | 'new') => {
    setEditing(b);
    setFormError(null);
    setForm(toForm(b, data?.items.length ?? 0));
  };

  const save = async () => {
    if (!form.image[0]) return setFormError(t('uploadTheBannerImage'));
    setBusy(true);
    setFormError(null);
    const body = toBody(form);
    try {
      if (editing === 'new') await api('/admin/banners', { method: 'POST', body });
      else if (editing) await api(`/admin/banners/${editing.id}`, { method: 'PUT', body });
      toast({ tone: 'success', title: t('bannerSaved') });
      setEditing(null);
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (b: BannerDTO) => {
    try {
      await api(`/admin/banners/${b.id}`, { method: 'DELETE' });
      toast({ tone: 'success', title: t('bannerDeleted') });
      await reload();
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotDelete'), description: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader
        title={t('hero')}
        accent="banners"
        description={t('theSlidesAtTheTop')}
        actions={
          <Button pill icon={<Plus className="size-4" />} onClick={() => open('new')}>
            {t('newBanner')}</Button>
        }
      />
      <ErrorNote message={error} />
      {loading && !data ? (
        <p className="text-muted">{t('loading')}</p>
      ) : !data || data.items.length === 0 ? (
        <Panel>
          <EmptyState title={t('noBannersYet')} description={t('addABannerToFill')} />
        </Panel>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((b) => (
            <BannerCard key={b.id} b={b} onEdit={() => open(b)} onDelete={() => ask(t('deleteThisBanner'), () => remove(b))} />
          ))}
        </ul>
      )}

      {dialog}
      {dialog}
      <BannerDialog open={editing !== null} isNew={editing === 'new'} form={form} patch={patch} busy={busy} formError={formError} onClose={() => setEditing(null)} onSave={() => void save()} />
    </>
  );
}
