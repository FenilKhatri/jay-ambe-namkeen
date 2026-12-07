'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { SOCKET_EVENTS, type TicketMessageDTO } from '@jan/shared';
import { cn } from '@/lib/cn';
import { useRealtime, useSocketEvent } from '@/providers/realtime-provider';
import { ThreadComposer } from './thread-composer';

interface ThreadProps {
  ticketId: string;
  messages: TicketMessageDTO[];
  viewer: 'customer' | 'admin';
  /** API path that accepts new messages for this viewer. */
  postPath: string;
  canReply: boolean;
  onMessage?: () => void;
}

export function Thread({
  ticketId,
  messages: initial,
  viewer,
  postPath,
  canReply,
  onMessage,
}: ThreadProps) {
  const F = useFormat();
  const t = useTranslations('components.support.thread');
  const { emitWithAck, connected } = useRealtime();
  const [messages, setMessages] = useState(initial);
  const endRef = useRef<HTMLDivElement>(null);

  // A new initial list from the parent replaces local messages, adjusted during render.
  const [seenInitial, setSeenInitial] = useState(initial);
  if (seenInitial !== initial) {
    setSeenInitial(initial);
    setMessages(initial);
  }
  // Braces matter: newer Chrome returns a Promise from scrollIntoView, which React would call as a cleanup and crash.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  // Join this conversation's room (the server verifies ownership/permission first).
  useEffect(() => {
    if (!connected) return;
    void emitWithAck(SOCKET_EVENTS.ticketJoin, { ticketId });
  }, [connected, emitWithAck, ticketId]);

  useSocketEvent(SOCKET_EVENTS.messageNew, (payload) => {
    if (
      typeof payload !== 'object' ||
      !payload ||
      !('ticketId' in payload) ||
      payload.ticketId !== ticketId ||
      !('message' in payload)
    )
      return;
    const message = payload.message as TicketMessageDTO;
    setMessages((m) => (m.some((x) => x.id === message.id) ? m : [...m, message]));
    onMessage?.();
  });

  return (
    <div className="flex flex-col">
      <ol
        className="flex max-h-[55vh] min-h-64 flex-col gap-4 overflow-y-auto pr-1 pb-2"
        aria-live="polite"
      >
        {messages.map((m) => {
          const mine = m.senderKind === viewer;
          return (
            <li
              key={m.id}
              className={cn(
                'flex max-w-[85%] flex-col gap-1',
                mine ? 'items-end self-end' : 'items-start self-start',
              )}
            >
              <div
                className={cn(
                  'rounded-md px-4 py-3 text-[15px] leading-relaxed',
                  mine
                    ? 'bg-ink text-paper rounded-br-xs'
                    : 'border-line bg-paper text-ink rounded-bl-xs border',
                )}
              >
                <p className="break-words whitespace-pre-line">{m.body}</p>
                {m.attachments.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.attachments.map((a) => (
                      <a
                        key={a.url}
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-cream relative block size-20 overflow-hidden rounded-lg"
                      >
                        <Image
                          src={a.url}
                          alt={t('attachment')}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-faint text-[11px]">
                {m.senderName} · {F.dateTime(m.createdAt)}
                {mine && m.readByOther && t('seen')}
              </span>
            </li>
          );
        })}
        <div ref={endRef} />
      </ol>

      {canReply && (
        <ThreadComposer
          ticketId={ticketId}
          postPath={postPath}
          onSent={(message) => {
            setMessages((m) => (m.some((x) => x.id === message.id) ? m : [...m, message]));
            onMessage?.();
          }}
        />
      )}
    </div>
  );
}
