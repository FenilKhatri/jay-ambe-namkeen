'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PAYMENT_METHOD_LABELS, type AddressDTO, type OrderDTO, type PaymentMethod, type PublicSettingsDTO } from '@jan/shared';
import { ButtonLink } from '@/components/ui/button';
import { RadioGroup } from '@/components/ui/choice';
import { Textarea } from '@/components/ui/field';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { useShop } from '@/providers/shop-provider';
import { AddressForm } from './address-form';
import { CheckoutSummary } from './checkout-summary';
import { SavedAddresses } from './saved-addresses';

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-paper p-5 md:p-8" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="mb-6 flex items-center gap-3 text-[1.7rem] md:text-[2rem]">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-herb font-serif text-[15px] text-gold tabular-nums">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function CheckoutView() {
  const t = useTranslations('components.checkout.checkoutView');
  const L = useLabel();
  const router = useRouter();
  const { toast } = useToast();
  const { cart, cartLoading, reloadCart } = useShop();
  const [settings, setSettings] = useState<PublicSettingsDTO | null>(null);
  const [addresses, setAddresses] = useState<AddressDTO[] | null>(null);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [payment, setPayment] = useState<PaymentMethod | null>(null);
  const [instructions, setInstructions] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One key per checkout attempt: retries/double-clicks can never create a second order.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    void Promise.all([api<PublicSettingsDTO>('/storefront/settings'), api<{ items: AddressDTO[] }>('/account/addresses')]).then(([s, a]) => {
      setSettings(s);
      setAddresses(a.items);
      const preferred = a.items.find((x) => x.isDefault && x.serviceable) ?? a.items.find((x) => x.serviceable);
      setAddressId(preferred?.id ?? null);
      setAdding(a.items.length === 0);
    });
  }, []);

  if (!settings || !addresses || (!cart && cartLoading)) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
        <Skeleton className="h-[480px]" />
        <Skeleton className="h-80" />
      </div>
    );
  }
  if (!cart || cart.items.length === 0) {
    return <EmptyState title={t('yourCartIsEmpty')} description={t('addAFewFavouritesBefore')} action={<ButtonLink href="/products" pill>{t('shopNow')}</ButtonLink>} />;
  }

  const selected = addresses.find((a) => a.id === addressId) ?? null;

  const place = async () => {
    if (!selected) {
      setError(t('chooseADeliveryAddress'));
      return;
    }
    setPlacing(true);
    setError(null);
    try {
      const { order } = await api<{ order: OrderDTO }>('/account/checkout', {
        method: 'POST',
        body: { addressId: selected.id, preferredPaymentMethod: payment, instructions: instructions.trim() || undefined, couponCode: cart.coupon?.code, idempotencyKey },
      });
      await reloadCart();
      router.replace(`/account/orders/${order.id}?placed=1`);
    } catch (err) {
      setError(errorMessage(err));
      toast({ tone: 'error', title: t('orderNotPlaced'), description: errorMessage(err) });
      await reloadCart();
      setPlacing(false);
    }
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
      <div className="flex flex-col gap-6">
        <Step n={1} title={t('deliveryAddress')}>
          {addresses.length > 0 && !adding && <SavedAddresses addresses={addresses} addressId={addressId} onSelect={setAddressId} onAdd={() => setAdding(true)} />}
          {adding && (
            <AddressForm
              maps={settings.maps}
              submitLabel={t('saveAndDeliverHere')}
              onCancel={addresses.length ? () => setAdding(false) : undefined}
              onSaved={(a) => {
                setAddresses((list) => [a, ...(list ?? []).map((x) => (a.isDefault ? { ...x, isDefault: false } : x))]);
                if (a.serviceable) setAddressId(a.id);
                else toast({ tone: 'error', title: t('addressSaved'), description: t('thisPinCodeIsOutside') });
                setAdding(false);
              }}
            />
          )}
          {settings.delivery.coverageNote && <p className="mt-4 text-[13px] text-muted">{settings.delivery.coverageNote}</p>}
        </Step>

        <Step n={2} title={t('paymentOnDelivery')}>
          <p className="mb-4 text-[15px] text-muted">{t('thereSNothingToPay')}</p>
          <RadioGroup<'none' | PaymentMethod>
            name="payment"
            legend={t('preferredPaymentMethod')}
            hideLegend
            variant="card"
            columns={3}
            value={payment ?? 'none'}
            onChange={(v) => setPayment(v === 'none' ? null : v)}
            options={[
              { value: 'none', label: t('decideAtDelivery'), description: t('chooseWhenYourOrderArrives') },
              { value: 'upi_qr', label: L(PAYMENT_METHOD_LABELS.upi_qr), description: t('scanOurQrWithAny') },
              { value: 'cash', label: L(PAYMENT_METHOD_LABELS.cash), description: t('payOurDeliveryTeamIn') },
            ]}
          />
        </Step>

        <Step n={3} title={t('deliveryInstructions')}>
          <Textarea
            label={t('notesForOurTeam')}
            optional
            maxLength={1000}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder={t('eGPleaseCallBefore')}
            hint={`${instructions.length}/1000`}
          />
        </Step>
      </div>

      <CheckoutSummary cart={cart} error={error} placing={placing} disabled={!cart.canCheckout || !selected || adding} onPlace={() => void place()} />
    </div>
  );
}
