'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { SUPPORT_PRIORITIES, SUPPORT_STATUSES, type SupportPriority, type SupportStatus, type TicketDetailDTO } from '@jan/shared';
import { Can, Panel } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/ui/dropdown';
import { Textarea } from '@/components/ui/field';
import { api } from '@/lib/api/client';
import type { PatchTicket, RunAction } from './types';

export function TicketSidebar({
  id,
  ticket,
  run,
  patch,
  busy,
  canAssign,
  assignees,
}: {
  id: string;
  ticket: TicketDetailDTO;
  run: RunAction;
  patch: PatchTicket;
  busy: boolean;
  canAssign: boolean;
  assignees: { id: string; name: string }[];
}) {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.support.id.components.ticketSidebar');
  const [note, setNote] = useState('');
  return (
    <div className="flex flex-col gap-6">
      <Can permission="support.reply">
        <Panel title={t('handle')}>
          <div className="flex flex-col gap-4">
            <Dropdown<SupportStatus> label={t('status')} value={ticket.status} onChange={(status) => void patch({ status }, t('statusUpdated'))} options={SUPPORT_STATUSES.map((s) => ({ value: s, label: t(`supportStatus.${s}`) }))} />
            <Dropdown<SupportPriority> label={t('priority')} value={ticket.priority} onChange={(priority) => void patch({ priority }, t('priorityUpdated'))} options={SUPPORT_PRIORITIES.map((p) => ({ value: p, label: t(`supportPriority.${p}`) }))} />
            {canAssign && (
              <Dropdown<string>
                label={t('assignedTo')}
                value={ticket.assignee?.id ?? 'none'}
                onChange={(v) => void patch({ assigneeId: v === 'none' ? null : v }, t('assignmentUpdated'))}
                options={[{ value: 'none', label: t('unassigned') }, ...assignees.map((a) => ({ value: a.id, label: a.name }))]}
              />
            )}
          </div>
        </Panel>
      </Can>
      <Panel title={t('context')}>
        <dl className="flex flex-col gap-2 text-[14px]">
          {ticket.customer && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t('customer')}</dt>
              <dd className="text-right">
                <Link href={`/admin/customers/${ticket.customer.id}`} className="text-herb underline underline-offset-4">
                  {ticket.customer.name}
                </Link>
              </dd>
            </div>
          )}
          {ticket.order && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t('order')}</dt>
              <dd>
                <Link href={`/admin/orders/${ticket.order.id}`} className="text-herb underline underline-offset-4">
                  {ticket.order.orderNumber}
                </Link>
              </dd>
            </div>
          )}
          {ticket.product && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t('product')}</dt>
              <dd>{ticket.product.name}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t('opened')}</dt>
            <dd>{F.dateTime(ticket.createdAt)}</dd>
          </div>
        </dl>
      </Panel>
      <Panel title={t('internalNotes')}>
        <div className="flex flex-col gap-3">
          {(ticket.internalNotes ?? []).length === 0 ? (
            <p className="text-[13.5px] text-muted">{t('onlyYourTeamSeesThese')}</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {ticket.internalNotes?.map((n) => (
                <li key={n.id} className="rounded-xl bg-gold-soft/50 px-3.5 py-2.5 text-[13.5px]">
                  <p className="whitespace-pre-line">{n.body}</p>
                  <p className="mt-1 text-[12px] text-muted">
                    {n.authorName} · {F.dateTime(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Can permission="support.reply">
            <Textarea label={t('addANote')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} className="min-h-16" />
            <div>
              <Button
                size="sm"
                pill
                variant="outline"
                loading={busy}
                onClick={() => {
                  if (!note.trim()) return;
                  void run(async () => {
                    await api(`/admin/support/tickets/${id}/notes`, { method: 'POST', body: { body: note.trim() } });
                    setNote('');
                  }, t('noteAdded'));
                }}
              >
                {t('saveNote')}</Button>
            </div>
          </Can>
        </div>
      </Panel>
    </div>
  );
}
