'use client';

import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { Bell, CheckCheck, Circle, CircleDot, Search, Star, Trash2 } from 'lucide-react';
import { NOTIFICATION_TYPE_LABELS, type NotificationType } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/choice';
import { Dropdown } from '@/components/ui/dropdown';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { cn } from '@/lib/cn';
import { useNotificationCenter } from './use-notification-center';

/** Token-based (never free-form CSS) text styles chosen in admin settings. */
const TONES = {
  unread: { ink: 'text-ink font-semibold', accent: 'text-herb font-semibold' },
  read: { muted: 'text-muted font-normal', soft: 'text-ink-soft font-normal' },
} as const;

export function NotificationCenter({ types }: { types: readonly NotificationType[] }) {
  const F = useFormat();
  const L = useLabel();
  const tl = useTranslations('components.notifications.notificationCenter');
  const { filter, setFilter, type, setType, q, setQ, debouncedQ, data, selected, setSelected, loadingMore, theme, loadMore, patch, bulk, markAll, open } = useNotificationCenter();

  const counts = data?.counts;
  const unreadClass = TONES.unread[theme?.unreadTone === 'accent' ? 'accent' : 'ink'];
  const readClass = TONES.read[theme?.readTone === 'soft' ? 'soft' : 'muted'];
  const allSelected = Boolean(data?.items.length) && data?.items.every((n) => selected.has(n.id));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={tl('filterNotifications')}>
        {(['all', 'unread', 'read', 'starred'] as const).map((f) => (
          <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={cn('h-9 rounded-full border px-4 text-[13px] capitalize transition-colors', filter === f ? 'border-ink bg-ink text-paper' : 'border-line-strong/70 hover:border-ink')}>
            {f}
            {counts && <span className="ml-1.5 tabular-nums opacity-70">{f === 'all' ? counts.total : counts[f]}</span>}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex h-11 flex-1 items-center gap-2 rounded-2xl border border-line-strong/70 bg-paper px-3.5 focus-within:border-herb">
          <Search className="size-4 text-muted" aria-hidden />
          <span className="sr-only">{tl('searchNotifications')}</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tl('searchNotifications')} className="h-full flex-1 bg-transparent text-[15px] outline-none" />
        </label>
        <Dropdown<NotificationType | 'all'>
          ariaLabel="Notification type"
          className="sm:w-56"
          value={type || 'all'}
          onChange={(v) => setType(v === 'all' ? '' : v)}
          options={[{ value: 'all', label: tl('allTypes') }, ...types.map((t) => ({ value: t, label: L(NOTIFICATION_TYPE_LABELS[t]) }))]}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 text-[13px]">
        <Checkbox label={selected.size > 0 ? tl('selected', { size: selected.size }) : tl('selectAll')} checked={allSelected} onChange={(e) => setSelected(e.target.checked ? new Set(data?.items.map((n) => n.id)) : new Set())} />
        {selected.size > 0 ? (
          <div className="flex flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => void bulk('read')}>{tl('markRead')}</Button>
            <Button size="sm" variant="ghost" onClick={() => void bulk('unread')}>{tl('markUnread')}</Button>
            <Button size="sm" variant="ghost" onClick={() => void bulk('star')}>{tl('star')}</Button>
            <Button size="sm" variant="ghost" onClick={() => void bulk('unstar')}>{tl('unstar')}</Button>
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => void bulk('delete')}>{tl('delete')}</Button>
          </div>
        ) : (
          counts &&
          counts.unread > 0 && (
            <Button size="sm" variant="ghost" icon={<CheckCheck className="size-4" />} onClick={() => void markAll()}>
              {tl('markAllAsRead')}</Button>
          )
        )}
      </div>

      {!data ? (
        <Skeleton className="h-72 w-full" />
      ) : data.items.length === 0 ? (
        <EmptyState icon={<Bell className="size-8" strokeWidth={1.3} />} title={filter === 'all' && !debouncedQ && !type ? tl('youReAllCaughtUp') : tl('noMatchingNotifications')} description={tl('orderUpdatesRepliesAndAnnouncements')} />
      ) : (
        <ul className="divide-y divide-line">
          {data.items.map((n) => (
            <li key={n.id} className={cn('group flex items-start gap-3 py-4', !n.read && 'bg-herb-soft/25')}>
              <Checkbox className="mt-1" hideLabel label={tl('select', { title: n.title })} checked={selected.has(n.id)} onChange={(e) => setSelected((prev) => { const next = new Set(prev); if (e.target.checked) next.add(n.id); else next.delete(n.id); return next; })} />
              <span aria-hidden className={cn('mt-2 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-terracotta')} />
              <button type="button" onClick={() => void open(n)} className="min-w-0 flex-1 text-left">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className={cn('text-[15px]', n.read ? readClass : unreadClass)}>{n.title}</span>
                  <span className="text-[11px] uppercase tracking-[0.1em] text-faint">{L(NOTIFICATION_TYPE_LABELS[n.type])}</span>
                  {!n.read && <span className="sr-only">{tl('unread')}</span>}
                </span>
                <span className={cn('mt-0.5 block text-[14px] leading-snug', n.read ? 'text-muted' : 'text-ink-soft')}>{n.message}</span>
                <span className="mt-1 block text-[12px] text-faint">{F.ago(n.createdAt)}</span>
              </button>
              <div className="flex shrink-0 items-center gap-0.5 sm:opacity-60 sm:group-hover:opacity-100">
                <button type="button" onClick={() => void patch(n, { read: !n.read })} aria-label={n.read ? tl('markAsUnread') : tl('markAsRead')} title={n.read ? tl('markAsUnread') : tl('markAsRead')} className="rounded-full p-2 hover:bg-cream">
                  {n.read ? <CircleDot className="size-4" /> : <Circle className="size-4" />}
                </button>
                <button type="button" onClick={() => void patch(n, { starred: !n.starred })} aria-label={n.starred ? tl('unstar') : tl('star')} aria-pressed={n.starred} className="rounded-full p-2 hover:bg-cream">
                  <Star className={cn('size-4', n.starred && 'fill-saffron text-saffron')} />
                </button>
                <button type="button" onClick={() => void bulk('delete', [n.id])} aria-label={tl('deleteNotification')} className="rounded-full p-2 text-muted hover:bg-cream hover:text-danger">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {data?.nextCursor && (
        <Button variant="outline" loading={loadingMore} onClick={() => void loadMore()} className="self-center">
          {tl('loadMore')}</Button>
      )}
    </div>
  );
}
