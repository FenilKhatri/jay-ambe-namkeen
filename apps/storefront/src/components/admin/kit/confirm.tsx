'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

/** Asks before a destructive action. Render `dialog` once; call `ask(title, action)` from the trigger. */
export function useConfirm() {
  const t = useTranslations('components.admin.kit.confirm');
  const [pending, setPending] = useState<{ title: string; action: () => Promise<void> } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await pending.action();
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const dialog = (
    <Dialog open={pending !== null} onClose={() => !busy && setPending(null)} title={pending?.title ?? ''} description={t('thisCannotBeUndone')} size="sm">
      <div className="mt-2 flex justify-end gap-2">
        <Button variant="outline" pill disabled={busy} onClick={() => setPending(null)}>
          {t('cancel')}</Button>
        <Button variant="danger" pill loading={busy} onClick={() => void run()}>
          {t('delete')}</Button>
      </div>
    </Dialog>
  );

  return { ask: (title: string, action: () => Promise<void>) => setPending({ title, action }), dialog };
}
