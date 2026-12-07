'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { SOCKET_EVENTS, type NotificationCounts, type NotificationDTO, type NotificationType, type PublicSettingsDTO } from '@jan/shared';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { useRealtime, useSocketEvent } from '@/providers/realtime-provider';

type Filter = 'all' | 'unread' | 'read' | 'starred';
type BulkAction = 'read' | 'unread' | 'star' | 'unstar' | 'delete';
interface Page {
  items: NotificationDTO[];
  nextCursor: string | null;
  counts: NotificationCounts;
}

/** Filters, paging, selection and read/star/delete actions for the notification centre. */
export function useNotificationCenter() {
  const router = useRouter();
  const { toast } = useToast();
  const { setCounts } = useRealtime();
  const [filter, setFilter] = useState<Filter>('all');
  const [type, setType] = useState<NotificationType | ''>('');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [data, setData] = useState<Page | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loadingMore, setLoadingMore] = useState(false);
  const [theme, setTheme] = useState<PublicSettingsDTO['store']['theme'] | null>(null);

  useEffect(() => {
    void api<PublicSettingsDTO>('/storefront/settings').then((s) => setTheme(s.store.theme)).catch(() => undefined);
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const query = useCallback(
    (cursor?: string) => {
      const p = new URLSearchParams({ filter, limit: '20' });
      if (type) p.set('type', type);
      if (debouncedQ) p.set('q', debouncedQ);
      if (cursor) p.set('cursor', cursor);
      return api<Page>(`/notifications?${p.toString()}`);
    },
    [debouncedQ, filter, type],
  );

  const reload = useCallback(async () => {
    const page = await query();
    setData(page);
    setCounts(page.counts);
    setSelected(new Set());
  }, [query, setCounts]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch on mount; state is set after the await, not synchronously
    void reload();
  }, [reload]);
  useSocketEvent(SOCKET_EVENTS.notificationNew, () => void reload());

  const loadMore = async () => {
    if (!data?.nextCursor) return;
    setLoadingMore(true);
    try {
      const page = await query(data.nextCursor);
      setData({ ...page, items: [...data.items, ...page.items] });
    } finally {
      setLoadingMore(false);
    }
  };

  const patch = async (n: NotificationDTO, body: { read?: boolean; starred?: boolean }) => {
    try {
      const res = await api<{ notification: NotificationDTO }>(`/notifications/${n.id}`, { method: 'PATCH', body });
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === n.id ? res.notification : x)) } : d));
      const counts = await api<NotificationCounts>('/notifications/counts');
      setCounts(counts);
      setData((d) => (d ? { ...d, counts } : d));
    } catch (err) {
      toast({ tone: 'error', title: 'Not updated', description: errorMessage(err) });
    }
  };

  const bulk = async (action: BulkAction, ids = [...selected]) => {
    if (ids.length === 0) return;
    try {
      await api('/notifications/bulk', { method: 'POST', body: { ids, action } });
      await reload();
    } catch (err) {
      toast({ tone: 'error', title: 'Action failed', description: errorMessage(err) });
    }
  };

  const markAll = async () => {
    await api('/notifications/read-all', { method: 'POST' });
    await reload();
  };

  const open = async (n: NotificationDTO) => {
    if (!n.read) await patch(n, { read: true });
    if (n.link) router.push(n.link);
  };

  return { filter, setFilter, type, setType, q, setQ, debouncedQ, data, selected, setSelected, loadingMore, theme, loadMore, patch, bulk, markAll, open };
}
