import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { ORDER_STATUS_LABELS, type OrderDTO, type OrderStatus } from '@jan/shared';
import { cn } from '@/lib/cn';

const FLOW: OrderStatus[] = ['new', 'confirmed', 'processing', 'packed', 'out_for_delivery', 'delivered'];

/** Visual progress through the standard flow, plus the full history log underneath. */
export function OrderTimeline({ order }: { order: OrderDTO }) {
  const F = useFormat();
  const L = useLabel();
  const t = useTranslations('components.account.orderTimeline');
  const reached = new Map(order.history.map((h) => [h.to, h.at]));
  const off = !FLOW.includes(order.status);
  const currentIndex = off ? FLOW.findLastIndex((s) => reached.has(s)) : FLOW.indexOf(order.status);

  return (
    <div className="flex flex-col gap-8">
      <ol className="grid grid-cols-6 gap-1" aria-label={t('orderProgress')}>
        {FLOW.map((s, i) => {
          const done = i <= currentIndex;
          return (
            <li key={s} className="flex flex-col gap-2" aria-current={i === currentIndex && !off ? 'step' : undefined}>
              <span className={cn('h-1 rounded-full', done ? 'bg-herb' : 'bg-sand')} />
              <span className={cn('hidden text-[12px] leading-tight sm:block', done ? 'text-ink' : 'text-faint')}>{L(ORDER_STATUS_LABELS[s])}</span>
            </li>
          );
        })}
      </ol>

      <ol className="relative flex flex-col gap-5 border-l border-line pl-6">
        {[...order.history].reverse().map((h, i) => (
          <li key={`${h.to}-${h.at}`} className="relative">
            <span className={cn('absolute -left-[31px] top-0.5 flex size-4 items-center justify-center rounded-full', i === 0 ? 'bg-herb text-paper' : 'bg-sand text-muted')}>
              <Check className="size-2.5" strokeWidth={3} />
            </span>
            <p className="text-[15px] font-medium">{L(ORDER_STATUS_LABELS[h.to])}</p>
            <p className="text-[13px] text-muted">
              {F.dateTime(h.at)}
              {h.actorName && ` · ${h.actorName}`}
            </p>
            {h.remarks && <p className="mt-1 text-[14px] text-ink-soft">“{h.remarks}”</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
