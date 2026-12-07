'use client';

import { useTranslations } from 'next-intl';
import { ImagePlus, Paperclip, Send, X } from 'lucide-react';
import Image from 'next/image';
import { useState, type FormEvent } from 'react';
import type { ImageDTO, TicketMessageDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { uploadImages } from '@/lib/upload';

/** Reply box for a support thread: text, up to 4 photo attachments, Ctrl/Cmd+Enter to send. */
export function ThreadComposer({ ticketId, postPath, onSent }: { ticketId: string; postPath: string; onSent: (message: TicketMessageDTO) => void }) {
  const t = useTranslations('components.support.threadComposer');
  const { toast } = useToast();
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState<ImageDTO[]>([]);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    try {
      const res = await api<{ message: TicketMessageDTO }>(postPath, { method: 'POST', body: { body: body.trim(), attachments } });
      setBody('');
      setAttachments([]);
      onSent(res.message);
    } catch (err) {
      toast({ tone: 'error', title: t('messageNotSent'), description: errorMessage(err) });
    } finally {
      setSending(false);
    }
  };

  const attach = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const uploaded = await uploadImages([...files].slice(0, 4 - attachments.length), 'support');
      setAttachments((a) => [...a, ...uploaded].slice(0, 4));
    } catch (err) {
      toast({ tone: 'error', title: t('uploadFailed'), description: errorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={(e) => void send(e)} className="mt-4 rounded-2xl border border-line-strong/70 bg-paper focus-within:border-herb">
      <label htmlFor={`reply-${ticketId}`} className="sr-only">
        {t('writeAMessage')}</label>
      <textarea
        id={`reply-${ticketId}`}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void send(e);
        }}
        rows={3}
        maxLength={4000}
        placeholder={t('writeAMessage2')}
        className="w-full resize-none bg-transparent px-4 py-3 text-[15px] outline-none"
      />
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 pb-2">
          {attachments.map((a) => (
            <span key={a.url} className="relative size-14 overflow-hidden rounded-lg bg-cream">
              <Image src={a.url} alt={t('attachmentPreview')} fill sizes="56px" className="object-cover" />
              <button type="button" aria-label={t('removeAttachment')} onClick={() => setAttachments((x) => x.filter((y) => y.url !== a.url))} className="absolute right-0.5 top-0.5 rounded-full bg-paper/90 p-0.5">
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-line px-2 py-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl px-2 py-1.5 text-[13px] text-muted hover:bg-cream hover:text-ink">
          {uploading ? <Paperclip className="size-4 animate-pulse" /> : <ImagePlus className="size-4" />}  {t('photo')}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" disabled={uploading || attachments.length >= 4} onChange={(e) => void attach(e.target.files)} />
        </label>
        <Button type="submit" size="sm" icon={<Send className="size-3.5" />} loading={sending} disabled={!body.trim() || uploading}>
          {t('send')}</Button>
      </div>
    </form>
  );
}
