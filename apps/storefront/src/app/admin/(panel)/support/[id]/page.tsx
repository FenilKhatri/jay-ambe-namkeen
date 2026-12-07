'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { SUPPORT_CATEGORY_LABELS, type TicketDetailDTO } from '@jan/shared';
import { ErrorNote, PageHeader, useAdminQuery, usePermission } from '@/components/admin/kit';
import { Badge } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { Conversation } from './_components/conversation';
import { TicketSidebar } from './_components/ticket-sidebar';

export default function AdminTicketPage() {
  const L = useLabel();
  const t = useTranslations('app.admin.panel.support.id.page');
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const canAssign = usePermission('support.assign');
  const { data, loading, error, reload } = useAdminQuery<{ ticket: TicketDetailDTO }>(`/support/tickets/${id}`);
  const assignees = useAdminQuery<{ items: { id: string; name: string }[] }>(canAssign ? '/support/assignees' : null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const ticket = data?.ticket;

  const run = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setFormError(null);
    try {
      await fn();
      if (done) toast({ tone: 'success', title: done });
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const patch = (body: Record<string, unknown>, done: string) => run(() => api(`/admin/support/tickets/${id}`, { method: 'PATCH', body }), done);

  if (loading && !ticket) return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (!ticket) return <ErrorNote message={error ?? t('conversationNotFound')} />;

  return (
    <>
      <Link href="/admin/support" className="mb-4 inline-flex items-center gap-2 text-[13px] text-muted hover:text-herb">
        <ArrowLeft className="size-4" />  {t('allConversations')}</Link>
      <PageHeader
        title={ticket.subject}
        description={`${ticket.ticketNumber} · ${L(SUPPORT_CATEGORY_LABELS[ticket.category])} · ${ticket.customer?.name ?? 'Customer'}`}
        actions={<Badge tone={ticket.status === 'resolved' ? 'success' : 'saffron'}>{ticket.status}</Badge>}
      />
      <ErrorNote message={formError} />
      <div className="mt-4 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Conversation id={id} ticket={ticket} run={run} busy={busy} />
        <TicketSidebar id={id} ticket={ticket} run={run} patch={patch} busy={busy} canAssign={canAssign} assignees={assignees.data?.items ?? []} />
      </div>
    </>
  );
}
