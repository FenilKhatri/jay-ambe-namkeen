'use client';

import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { LifeBuoy, Plus } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { SOCKET_EVENTS, SUPPORT_CATEGORY_LABELS, type TicketDetailDTO, type TicketDTO } from '@jan/shared';
import { Thread } from '@/components/support/thread';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { api } from '@/lib/api/client';
import { cn } from '@/lib/cn';
import { useSocketEvent } from '@/providers/realtime-provider';
import { NewTicketDialog } from './_components/new-ticket-dialog';

export default function SupportPage() {
  const F = useFormat();
  const L = useLabel();
  const tl = useTranslations('app.store.account.support.page');
  const params = useSearchParams();
  const router = useRouter();
  const presetOrder = params.get('order');
  const activeId = params.get('ticket');
  const [tickets, setTickets] = useState<TicketDTO[] | null>(null);
  const [active, setActive] = useState<TicketDetailDTO | null>(null);
  const [creating, setCreating] = useState(Boolean(presetOrder));

  const loadList = useCallback(async () => setTickets((await api<{ items: TicketDTO[] }>('/support/tickets')).items), []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch on mount; state is set after the await, not synchronously
    void loadList();
  }, [loadList]);
  useEffect(() => {
    if (!activeId) return;
    let stale = false;
    void api<{ ticket: TicketDetailDTO }>(`/support/tickets/${activeId}`).then((r) => !stale && setActive(r.ticket));
    // Closing or switching tickets clears the panel and ignores a late response for the old one.
    return () => {
      stale = true;
      setActive(null);
    };
  }, [activeId]);
  useSocketEvent(SOCKET_EVENTS.ticketUpdated, () => void loadList());

  const select = (id: string) => router.replace(`/account/support?ticket=${id}`, { scroll: false });

  return (
    <div>
      <title>{tl('supportJayAmbeNamkeen')}</title>
      <div className="mb-8 flex items-end justify-between gap-4">
        <h1 className="text-4xl md:text-5xl">
          {tl.rich('helpSupport', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
        <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
          {tl('newRequest')}</Button>
      </div>

      {!tickets ? (
        <Skeleton className="h-72 w-full" />
      ) : tickets.length === 0 ? (
        <EmptyState icon={<LifeBuoy className="size-8" strokeWidth={1.3} />} title={tl('noConversationsYet')} description={tl('questionsAboutAnOrderA')} action={<Button onClick={() => setCreating(true)}>{tl('startAConversation')}</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-paper lg:max-h-[70vh] lg:overflow-y-auto">
            {tickets.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => select(t.id)} aria-current={t.id === activeId} className={cn('flex w-full flex-col gap-1 p-4 text-left text-[14px] hover:bg-cream/60', t.id === activeId && 'bg-cream')}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium">{t.subject}</span>
                    {t.unreadCount > 0 && <span className="rounded-full bg-terracotta px-1.5 text-[11px] font-semibold text-paper">{t.unreadCount}</span>}
                  </span>
                  <span className="truncate text-muted">{t.lastMessagePreview}</span>
                  <span className="flex items-center gap-2 text-[12px] text-faint">
                    {t.ticketNumber} · {F.ago(t.lastMessageAt)}
                    <Badge tone={t.status === 'resolved' ? 'success' : t.status === 'pending' ? 'saffron' : 'herb'}>{t.status}</Badge>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <section className="rounded-2xl border border-line bg-paper p-5 md:p-6" aria-label={tl('conversation')}>
            {active ? (
              <>
                <header className="mb-5 border-b border-line pb-4">
                  <p className="eyebrow">{L(SUPPORT_CATEGORY_LABELS[active.category])}</p>
                  <h2 className="mt-1 text-2xl">{active.subject}</h2>
                  <p className="mt-1 text-[13px] text-muted">
                    {active.ticketNumber}
                    {active.order && tl('order', { orderNumber: active.order.orderNumber })}
                  </p>
                </header>
                <Thread ticketId={active.id} messages={active.messages} viewer="customer" postPath={`/support/tickets/${active.id}/messages`} canReply onMessage={() => void loadList()} />
              </>
            ) : (
              <p className="py-16 text-center text-[15px] text-muted">{tl('selectAConversationToRead')}</p>
            )}
          </section>
        </div>
      )}

      <NewTicketDialog
        open={creating}
        presetOrder={presetOrder}
        onClose={() => setCreating(false)}
        onCreated={(t) => {
          setCreating(false);
          void loadList();
          select(t.id);
        }}
      />
    </div>
  );
}
