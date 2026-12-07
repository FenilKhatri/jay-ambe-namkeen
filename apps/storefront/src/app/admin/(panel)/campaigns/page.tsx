'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { Send } from 'lucide-react';
import { useState } from 'react';
import type { CampaignDTO } from '@jan/shared';
import { DataTable, ErrorNote, PageHeader, Pagination, Panel, useAdminQuery, useListState, type Column, type Paged } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { RadioGroup } from '@/components/ui/choice';
import { Input, Textarea } from '@/components/ui/field';
import { Badge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';

export default function AdminCampaignsPage() {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.campaigns.page');
  const { toast } = useToast();
  const { page, setPage, params } = useListState<Record<string, never>>({});
  const { data, loading, error, reload } = useAdminQuery<Paged<CampaignDTO>>('/campaigns', params);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [category, setCategory] = useState<'announcement' | 'promotion'>('announcement');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setFormError(null);
    try {
      await api('/admin/campaigns', { method: 'POST', body: { title: title.trim(), message: message.trim(), category, link: link.trim() || undefined, audience: 'all', userIds: [] } });
      toast({ tone: 'success', title: t('broadcastIsBeingSentTo') });
      setTitle('');
      setMessage('');
      setLink('');
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<CampaignDTO>[] = [
    {
      key: 't',
      header: t('broadcast'),
      cell: (c) => (
        <span>
          <span className="block font-medium">{c.title}</span>
          <span className="line-clamp-1 text-[12.5px] text-muted">{c.message}</span>
        </span>
      ),
      className: 'max-w-[320px]',
    },
    { key: 'c', header: t('type'), cell: (c) => <Badge tone={c.category === 'promotion' ? 'saffron' : 'herb'}>{c.category}</Badge> },
    { key: 'd', header: t('delivered'), cell: (c) => `${c.createdCount} / ${c.targetedCount}` },
    { key: 'r', header: t('read'), cell: (c) => c.readCount },
    { key: 's', header: t('status'), cell: (c) => <Badge tone={c.status === 'completed' ? 'success' : c.status === 'failed' ? 'danger' : 'saffron'}>{c.status}</Badge> },
    { key: 'w', header: t('sent'), cell: (c) => <span className="text-muted">{F.dateTime(c.createdAt)}</span> },
  ];

  return (
    <>
      <PageHeader title={t('customer')} accent="broadcasts" description={t('sendAnAnnouncementOrOffer')} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Panel title={t('newBroadcast')}>
          <div className="flex flex-col gap-4">
            <RadioGroup<'announcement' | 'promotion'> name="campaign-category" legend={t('type')} variant="chip" value={category} onChange={setCategory} options={[{ value: 'announcement', label: t('announcement') }, { value: 'promotion', label: t('offer') }]} />
            <Input label={t('title')} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
            <Textarea label={t('message')} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={600} className="min-h-28" />
            <Input label={t('link')} optional hint={t('whereTheNotificationOpensE')} value={link} onChange={(e) => setLink(e.target.value)} />
            <ErrorNote message={formError} />
            <Button pill loading={busy} icon={<Send className="size-4" />} onClick={() => void send()}>
              {t('sendToAllCustomers')}</Button>
            <p className="text-[12.5px] text-muted">{t('thisReachesEveryActiveCustomer')}</p>
          </div>
        </Panel>
        <div>
          <ErrorNote message={error} />
          <Panel title={t('sentBroadcasts')} flush>
            <DataTable columns={columns} rows={data?.items} rowKey={(c) => c.id} loading={loading} />
            {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
          </Panel>
        </div>
      </div>
    </>
  );
}
