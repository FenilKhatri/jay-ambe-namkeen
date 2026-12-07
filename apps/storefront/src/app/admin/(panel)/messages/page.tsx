'use client';

import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { Mail, Phone } from 'lucide-react';
import { CONTACT_TOPIC_LABELS, type ContactTopic } from '@jan/shared';
import { ErrorNote, PageHeader, Pagination, Panel, useAdminQuery, useListState, type Paged } from '@/components/admin/kit';
import { ToggleChip } from '@/components/ui/choice';
import { Badge, EmptyState } from '@/components/ui/misc';

interface Msg {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  topic: ContactTopic;
  message: string;
  status: 'new' | 'read' | 'archived';
  createdAt: string;
}

export default function AdminMessagesPage() {
  const F = useFormat();
  const L = useLabel();
  const t = useTranslations('app.admin.panel.messages.page');
  const { filters, page, setPage, set, params } = useListState<{ status: 'new' | 'read' | 'archived' | 'all' }>({ status: 'all' });
  const { data, loading, error } = useAdminQuery<Paged<Msg>>('/contact-messages', params);

  return (
    <>
      <PageHeader title={t('contact')} accent="messages" description={t('enquiriesSentFromTheContact')} />
      <div className="mb-4 flex flex-wrap gap-2">
        {(['all', 'new', 'read', 'archived'] as const).map((s) => (
          <ToggleChip key={s} pressed={filters.status === s} onClick={() => set({ status: s })}>
            {s === 'all' ? t('all') : s[0]!.toUpperCase() + s.slice(1)}
          </ToggleChip>
        ))}
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        {loading && !data ? (
          <p className="p-5 text-muted">{t('loading')}</p>
        ) : !data || data.items.length === 0 ? (
          <div className="p-5">
            <EmptyState title={t('noMessages')} description={t('newEnquiriesFromTheContact')} />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {data.items.map((m) => (
              <li key={m.id} className="flex flex-col gap-2 px-5 py-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{m.name}</span>
                  <Badge tone="neutral">{L(CONTACT_TOPIC_LABELS[m.topic])}</Badge>
                  <Badge tone={m.status === 'new' ? 'saffron' : 'neutral'}>{m.status}</Badge>
                  <span className="text-[13px] text-muted">{F.dateTime(m.createdAt)}</span>
                </div>
                <p className="whitespace-pre-line text-[14.5px] text-ink-soft">{m.message}</p>
                <div className="flex flex-wrap gap-4 text-[13.5px]">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: your message to Jay Ambe Namkeen')}`} className="inline-flex items-center gap-1.5 text-herb underline underline-offset-4">
                    <Mail className="size-3.5" /> {m.email}
                  </a>
                  {m.phone && (
                    <a href={`tel:+91${m.phone}`} className="inline-flex items-center gap-1.5 text-herb underline underline-offset-4">
                      <Phone className="size-3.5" /> +91 {m.phone}
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
