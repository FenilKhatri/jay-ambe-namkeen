'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type { PublicSettingsDTO } from '@jan/shared';
import { ErrorNote, Panel, useAdminQuery } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/choice';
import { Input, Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { paise } from './area';

export function DeliverySettings() {
  const t = useTranslations('app.admin.panel.delivery.components.deliverySettings');
  const { toast } = useToast();
  const { data, reload } = useAdminQuery<{ delivery: PublicSettingsDTO['delivery'] }>('/settings/delivery');
  const [enabled, setEnabled] = useState(true);
  const [threshold, setThreshold] = useState('100');
  const [charge, setCharge] = useState('20');
  const [minimum, setMinimum] = useState('0');
  const [eta, setEta] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    const d = data.delivery;
    /* eslint-disable react-hooks/set-state-in-effect */
    setEnabled(d.deliveryEnabled);
    setThreshold(String(d.freeDeliveryThreshold / 100));
    setCharge(String(d.deliveryCharge / 100));
    setMinimum(String(d.minimumOrderAmount / 100));
    setEta(d.estimatedDeliveryText);
    setNote(d.coverageNote);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [data]);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/admin/settings/delivery', { method: 'PUT', body: { deliveryEnabled: enabled, freeDeliveryThreshold: paise(threshold), deliveryCharge: paise(charge), minimumOrderAmount: paise(minimum || '0'), estimatedDeliveryText: eta.trim(), coverageNote: note.trim() } });
      toast({ tone: 'success', title: t('deliverySettingsSaved') });
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={t('deliveryCharge')}>
      <div className="flex flex-col gap-4">
        <Switch label={t('acceptDeliveryOrders')} checked={enabled} onChange={setEnabled} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label={t('freeDeliveryFrom')} inputMode="decimal" hint={t('n0AlwaysFree')} value={threshold} onChange={(e) => setThreshold(e.target.value)} />
          <Input label={t('deliveryCharge2')} inputMode="decimal" value={charge} onChange={(e) => setCharge(e.target.value)} />
          <Input label={t('minimumOrder')} inputMode="decimal" value={minimum} onChange={(e) => setMinimum(e.target.value)} />
        </div>
        <Input label={t('deliveryTimeText')} value={eta} onChange={(e) => setEta(e.target.value)} maxLength={120} />
        <Textarea label={t('coverageNote')} optional value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className="min-h-16" />
        <ErrorNote message={error} />
        <div>
          <Button pill loading={busy} onClick={() => void save()}>
            {t('saveDeliverySettings')}</Button>
        </div>
      </div>
    </Panel>
  );
}
