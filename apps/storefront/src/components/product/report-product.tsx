'use client';

import { useTranslations } from 'next-intl';
import { Flag } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { loginUrl } from '@/lib/pending-action';
import { useSession } from '@/providers/session-provider';

export function ReportProductButton({ productId, productName, slug }: { productId: string; productName: string; slug: string }) {
  const t = useTranslations('components.product.reportProduct');
  const { user } = useSession();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api('/support/tickets', { method: 'POST', body: { category: 'product_report', productId, subject: subject.trim() || `Report: ${productName}`.slice(0, 140), message } });
      toast({ tone: 'success', title: t('thanksForLettingUsKnow'), description: t('ourTeamWillLookInto') });
      setOpen(false);
      setMessage('');
    } catch (err) {
      toast({ tone: 'error', title: t('reportNotSent'), description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => (user ? setOpen(true) : window.location.assign(loginUrl(`/products/${slug}`)))}
        className="inline-flex w-fit items-center gap-2 text-[13px] text-muted hover:text-ink"
      >
        <Flag className="size-4" />  {t('reportAProblemWithThis')}</button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('reportAProduct')} description={productName} size="sm">
        <div className="flex flex-col gap-5">
          <Input label={t('subject')} optional value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={140} placeholder={t('eGWrongLabelQuality')} />
          <Textarea label={t('whatSWrong')} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={4000} />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('cancel')}</Button>
            <Button loading={busy} disabled={message.trim().length < 5} onClick={() => void submit()}>
              {t('sendReport')}</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
