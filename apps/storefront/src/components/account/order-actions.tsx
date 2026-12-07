'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { FeedbackKind, OrderDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { StarRatingInput } from '@/components/ui/choice';
import { Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';

export { ReturnDialog } from './return-dialog';

type Done = (order: OrderDTO) => void;

export function CancelOrderDialog({ order, open, onClose, onDone }: { order: OrderDTO; open: boolean; onClose: () => void; onDone: Done }) {
  const t = useTranslations('components.account.orderActions');
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      const res = await api<{ order: OrderDTO }>(`/account/orders/${order.id}/cancel`, { method: 'POST', body: { reason } });
      onDone(res.order);
      toast({ tone: 'success', title: t('orderCancelled') });
      onClose();
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotCancel'), description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onClose={onClose} title={t('cancel', { orderNumber: order.orderNumber })} description={t('cancelledOrdersCanTBe')} size="sm">
      <Textarea label={t('reason')} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('orderedByMistakeNeedTo')} maxLength={500} />
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          {t('keepOrder')}</Button>
        <Button variant="danger" loading={busy} disabled={reason.trim().length < 3} onClick={() => void submit()}>
          {t('cancelOrder')}</Button>
      </div>
    </Dialog>
  );
}

export function InstructionsDialog({ order, open, onClose, onDone }: { order: OrderDTO; open: boolean; onClose: () => void; onDone: Done }) {
  const t = useTranslations('components.account.orderActions');
  const { toast } = useToast();
  const [text, setText] = useState(order.instructions ?? '');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      const res = await api<{ order: OrderDTO }>(`/account/orders/${order.id}/instructions`, { method: 'PUT', body: { instructions: text.trim() } });
      onDone(res.order);
      toast({ tone: 'success', title: t('instructionsUpdated'), description: t('ourTeamHasBeenNotified') });
      onClose();
    } catch (err) {
      toast({ tone: 'error', title: t('notUpdated'), description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onClose={onClose} title={t('deliveryInstructions')} size="sm">
      <Textarea label={t('notesForOurTeam')} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} hint={`${text.length}/1000`} />
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          {t('close')}</Button>
        <Button loading={busy} onClick={() => void submit()}>
          {t('save')}</Button>
      </div>
    </Dialog>
  );
}

const FEEDBACK_COPY: Record<FeedbackKind, { title: string; prompt: string }> = {
  order: { title: 'Rate this order', prompt: 'How was your overall experience?' },
  seller: { title: 'Rate the seller', prompt: 'Product quality, freshness and packaging.' },
  delivery: { title: 'Rate the delivery', prompt: 'Timeliness and courtesy of our delivery team.' },
};

export function FeedbackDialog({ order, kind, onClose, onDone }: { order: OrderDTO; kind: FeedbackKind | null; onClose: () => void; onDone: Done }) {
  const L = useLabel();
  const t = useTranslations('components.account.orderActions');
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  if (!kind) return null;
  const submit = async () => {
    setBusy(true);
    try {
      const res = await api<{ order: OrderDTO }>(`/account/orders/${order.id}/feedback`, { method: 'POST', body: { kind, rating, comment: comment.trim() || undefined } });
      onDone(res.order);
      toast({ tone: 'success', title: t('thankYouForTheFeedback') });
      setRating(0);
      setComment('');
      onClose();
    } catch (err) {
      toast({ tone: 'error', title: t('notSubmitted'), description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} title={L(FEEDBACK_COPY[kind].title)} description={L(FEEDBACK_COPY[kind].prompt)} size="sm">
      <div className="mb-5">
        <StarRatingInput value={rating} onChange={setRating} label={t('yourRating')} size="lg" />
      </div>
      <Textarea label={t('comments')} optional value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1500} />
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          {t('cancel2')}</Button>
        <Button loading={busy} disabled={rating === 0} onClick={() => void submit()}>
          {t('submit')}</Button>
      </div>
    </Dialog>
  );
}
