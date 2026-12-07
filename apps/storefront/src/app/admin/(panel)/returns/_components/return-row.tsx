import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { RETURN_REASON_LABELS, type ReturnRequestDTO, type ReturnStatus } from '@jan/shared';
import { Can } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/misc';

const TONE: Record<ReturnStatus, 'saffron' | 'herb' | 'danger' | 'success'> = { requested: 'saffron', approved: 'herb', rejected: 'danger', completed: 'success' };

export function ReturnRow({ r, onDecide }: { r: ReturnRequestDTO; onDecide: () => void }) {
  const F = useFormat();
  const L = useLabel();
  const t = useTranslations('app.admin.panel.returns.components.returnRow');
  return (
    <li className="flex flex-col gap-3 px-5 py-5 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <Link href={`/admin/orders/${r.orderId}`} className="font-medium text-herb underline underline-offset-4">
            {r.orderNumber}
          </Link>
          <Badge tone={TONE[r.status]}>{r.status}</Badge>
          <Badge tone="neutral">{r.kind}</Badge>
          <span className="text-[13px] text-muted">
            {r.customer?.name} · {F.dateTime(r.createdAt)}
          </span>
        </p>
        <p className="mt-2 text-[14px]">{L(RETURN_REASON_LABELS[r.reason])}</p>
        {r.details && <p className="mt-1 text-[14px] text-ink-soft">“{r.details}”</p>}
        <p className="mt-2 text-[13px] text-muted">{r.items.map((i) => `${i.name} (${i.packLabel}) × ${i.quantity}`).join(', ')}</p>
        {r.images.length > 0 && (
          <div className="mt-3 flex gap-2">
            {r.images.map((img) => (
              <a key={img.url} href={img.url} target="_blank" rel="noopener noreferrer" className="relative size-16 overflow-hidden rounded-lg bg-cream">
                <Image src={img.url} alt={img.alt || t('customerPhoto')} fill sizes="64px" className="object-cover" />
              </a>
            ))}
          </div>
        )}
        {r.resolutionNote && <p className="mt-2 text-[13px] text-muted">{t('resolution', { resolutionNote: r.resolutionNote })}</p>}
      </div>
      <Can permission="orders.update_status">
        {r.status === 'requested' || r.status === 'approved' ? (
          <Button size="sm" pill variant="outline" onClick={onDecide}>
            {r.status === 'requested' ? t('decide') : t('markComplete')}
          </Button>
        ) : null}
      </Can>
    </li>
  );
}
