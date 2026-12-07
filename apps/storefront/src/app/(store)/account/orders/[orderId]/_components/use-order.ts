'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { SOCKET_EVENTS, type OrderDTO } from '@jan/shared';
import { useToast } from '@/components/ui/toast';
import { api, ApiError, errorMessage } from '@/lib/api/client';
import { useSocketEvent } from '@/providers/realtime-provider';
import { useShop } from '@/providers/shop-provider';

export function useOrder(orderId: string) {
  const router = useRouter();
  const { toast } = useToast();
  const { reloadCart } = useShop();
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [missing, setMissing] = useState(false);
  const [reordering, setReordering] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrder((await api<{ order: OrderDTO }>(`/account/orders/${orderId}`)).order);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setMissing(true);
    }
  }, [orderId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch on mount; state is set after the await, not synchronously
    void load();
  }, [load]);

  // Live status/payment updates pushed by the store team.
  useSocketEvent(SOCKET_EVENTS.orderUpdated, (payload) => {
    if (typeof payload === 'object' && payload && 'orderId' in payload && payload.orderId === orderId) void load();
  });

  const reorder = async (itemId?: string) => {
    setReordering(true);
    try {
      const res = await api<{ added: number; skipped: string[] }>(`/account/orders/${orderId}/reorder`, { method: 'POST', body: itemId ? { itemId } : {} });
      await reloadCart();
      if (res.added > 0) {
        toast({ tone: 'success', title: `${res.added} item${res.added === 1 ? '' : 's'} added to cart`, description: res.skipped.length ? `Unavailable: ${res.skipped.join(', ')}` : undefined });
        if (!itemId) router.push('/cart');
      } else toast({ tone: 'error', title: 'Nothing could be added', description: 'These items are currently unavailable.' });
    } catch (err) {
      toast({ tone: 'error', title: 'Could not reorder', description: errorMessage(err) });
    } finally {
      setReordering(false);
    }
  };

  return { order, setOrder, missing, reordering, reorder };
}
