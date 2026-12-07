'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { Send } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import type { TicketDetailDTO } from '@jan/shared';
import { Can, Panel } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/field';
import { api } from '@/lib/api/client';
import { cn } from '@/lib/cn';
import type { RunAction } from './types';

export function Conversation({ id, ticket, run, busy }: { id: string; ticket: TicketDetailDTO; run: RunAction; busy: boolean }) {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.support.id.components.conversation');
  const [reply, setReply] = useState('');
  return (
    <Panel title={t('conversation')} flush>
      <ul className="flex flex-col gap-4 p-5">
        {ticket.messages.map((m) => (
          <li key={m.id} className={cn('flex flex-col gap-1.5', m.senderKind === 'admin' ? 'items-end' : 'items-start')}>
            <div className={cn('max-w-[85%] rounded-2xl px-4 py-3 text-[14.5px]', m.senderKind === 'admin' ? 'bg-herb text-paper' : 'bg-cream text-ink')}>
              <p className="whitespace-pre-line">{m.body}</p>
              {m.attachments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {m.attachments.map((a) => (
                    <a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer" className="relative size-20 overflow-hidden rounded-lg">
                      <Image src={a.url} alt={a.alt || t('attachment')} fill sizes="80px" className="object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </div>
            <span className="text-[12px] text-muted">
              {m.senderName} · {F.dateTime(m.createdAt)}
            </span>
          </li>
        ))}
      </ul>
      <Can permission="support.reply">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reply.trim()) return;
            void run(async () => {
              await api(`/admin/support/tickets/${id}/messages`, { method: 'POST', body: { body: reply.trim(), attachments: [] } });
              setReply('');
            }, t('replySent'));
          }}
          className="flex flex-col gap-3 border-t border-line p-5"
        >
          <Textarea label={t('replyToTheCustomer')} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={4000} className="min-h-24" />
          <div>
            <Button type="submit" pill loading={busy} icon={<Send className="size-4" />}>
              {t('sendReply')}</Button>
          </div>
        </form>
      </Can>
    </Panel>
  );
}
