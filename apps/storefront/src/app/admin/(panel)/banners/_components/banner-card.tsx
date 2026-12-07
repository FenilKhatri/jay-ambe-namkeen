'use client';

import { useTranslations } from 'next-intl';
import { Pencil, Trash2 } from 'lucide-react';
import Image from 'next/image';
import type { BannerDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/misc';

export function BannerCard({ b, onEdit, onDelete }: { b: BannerDTO; onEdit: () => void; onDelete: () => void }) {
  const t = useTranslations('app.admin.panel.banners.components.bannerCard');
  return (
    <li className="overflow-hidden rounded-2xl border border-line bg-paper">
      <div className="relative aspect-[16/7] bg-cream">
        <Image src={b.image.url} alt={b.image.alt || b.headline} fill sizes="(min-width: 1280px) 30vw, 50vw" className="object-cover" />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-serif text-[1.15rem]">
              {b.headline} {b.accent && <em className="text-gold-deep">{b.accent}</em>}
            </p>
            <p className="text-[13px] text-muted">
              {t('order', { sortOrder: b.sortOrder, ctaHref: b.ctaHref })}</p>
          </div>
          <Badge tone={b.isActive ? 'success' : 'neutral'}>{b.isActive ? t('live') : t('hidden')}</Badge>
        </div>
        <div className="flex gap-2">
          <Button size="sm" pill variant="outline" icon={<Pencil className="size-3.5" />} onClick={onEdit}>
            {t('edit')}</Button>
          <Button size="sm" pill variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={onDelete}>
            {t('delete')}</Button>
        </div>
      </div>
    </li>
  );
}
