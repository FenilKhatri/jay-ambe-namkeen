'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { SUPPORT_CATEGORIES, SUPPORT_CATEGORY_LABELS, type OrderSummaryDTO, type PagedResult, type SupportCategory, type TicketDetailDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Dropdown } from '@/components/ui/dropdown';
import { Input, Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';

export function NewTicketDialog({ open, onClose, onCreated, presetOrder }: { open: boolean; onClose: () => void; onCreated: (t: TicketDetailDTO) => void; presetOrder: string | null }) {
  const L = useLabel();
  const tl = useTranslations('app.store.account.support.components.newTicketDialog');
  const { toast } = useToast();
  const [orders, setOrders] = useState<OrderSummaryDTO[]>([]);
  const [category, setCategory] = useState<SupportCategory>(presetOrder ? 'order_issue' : 'general');
  const [orderId, setOrderId] = useState(presetOrder ?? '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) void api<PagedResult<OrderSummaryDTO>>('/account/orders?limit=20').then((r) => setOrders(r.items));
  }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const { ticket } = await api<{ ticket: TicketDetailDTO }>('/support/tickets', { method: 'POST', body: { category, subject, message, ...(orderId ? { orderId } : {}) } });
      onCreated(ticket);
      toast({ tone: 'success', title: tl('requestSent'), description: tl('ourTeamWillReplyHere') });
    } catch (err) {
      toast({ tone: 'error', title: tl('notSent'), description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={tl('contactSupport')} description={tl('weUsuallyReplyWithinA')}>
      <div className="flex flex-col gap-5">
        <Dropdown<SupportCategory>
          label={tl('topic')}
          value={category}
          onChange={setCategory}
          options={SUPPORT_CATEGORIES.filter((c) => c !== 'product_report').map((c) => ({ value: c, label: L(SUPPORT_CATEGORY_LABELS[c]) }))}
        />
        <Dropdown
          label={tl('relatedOrder')}
          value={orderId || 'none'}
          onChange={(v) => setOrderId(v === 'none' ? '' : v)}
          options={[{ value: 'none', label: tl('notAboutASpecificOrder') }, ...orders.map((o) => ({ value: o.id, label: o.orderNumber, description: o.firstItemName }))]}
        />
        <Input label={tl('subject')} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={140} />
        <Textarea label={tl('message')} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={4000} />
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {tl('cancel')}</Button>
          <Button loading={busy} disabled={subject.trim().length < 4 || message.trim().length < 5} onClick={() => void submit()}>
            {tl('send')}</Button>
        </div>
      </div>
    </Dialog>
  );
}
