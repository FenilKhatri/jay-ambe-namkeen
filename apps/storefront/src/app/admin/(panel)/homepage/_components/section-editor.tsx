'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { ContentItemDTO, HomepageSectionConfigDTO } from '@jan/shared';
import { ErrorNote } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/choice';
import { Input, Textarea } from '@/components/ui/field';
import { Badge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { cn } from '@/lib/cn';

const LABELS: Record<string, string> = {
  categories: 'Categories',
  featured: 'Featured products',
  best_sellers: 'Best sellers',
  all_products: 'All products',
  why_choose_us: 'Why choose us',
  how_it_works: 'How it works',
  reviews: 'Customer reviews',
  cta: 'Closing banner',
};
const HAS_ITEMS = new Set(['why_choose_us', 'how_it_works']);
const HAS_LIMIT = new Set(['featured', 'best_sellers', 'all_products', 'reviews', 'categories']);
const HAS_CTA = new Set(['cta', 'featured', 'best_sellers', 'all_products', 'categories']);

export function SectionEditor({ section, onSaved }: { section: HomepageSectionConfigDTO; onSaved: () => Promise<void> }) {
  const L = useLabel();
  const t = useTranslations('app.admin.panel.homepage.components.sectionEditor');
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [s, setS] = useState(section);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const patch = (p: Partial<HomepageSectionConfigDTO>) => setS((v) => ({ ...v, ...p }));
  const patchItem = (i: number, p: Partial<ContentItemDTO>) => patch({ items: s.items.map((it, j) => (j === i ? { ...it, ...p } : it)) });

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/admin/homepage/${s.key}`, {
        method: 'PUT',
        body: {
          isVisible: s.isVisible,
          order: s.order,
          eyebrow: s.eyebrow?.trim() || undefined,
          title: s.title?.trim() || undefined,
          accent: s.accent?.trim() || undefined,
          subtitle: s.subtitle?.trim() || undefined,
          limit: s.limit,
          productIds: s.productIds,
          reviewIds: s.reviewIds,
          items: s.items,
          ctaLabel: s.ctaLabel?.trim() || undefined,
          ctaHref: s.ctaHref?.trim() || undefined,
          image: s.image,
        },
      });
      toast({ tone: 'success', title: t('saved', { value: L(LABELS[s.key]) }) });
      await onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-2xl border border-line bg-paper">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-4 text-left">
        <span className="flex size-8 items-center justify-center rounded-full bg-herb font-serif text-[13px] text-gold tabular-nums">{s.order + 1}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-[1.15rem]">{L(LABELS[s.key] ?? s.key)}</span>
          <span className="block truncate text-[13px] text-muted">
            {s.title} {s.accent}
          </span>
        </span>
        {s.isVisible ? (
          <Badge tone="success">
            <Eye className="size-3" />  {t('visible')}</Badge>
        ) : (
          <Badge tone="neutral">
            <EyeOff className="size-3" />  {t('hidden')}</Badge>
        )}
        <ChevronDown className={cn('size-5 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="flex flex-col gap-4 border-t border-line p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Switch label={t('showOnTheHomePage')} checked={s.isVisible} onChange={(isVisible) => patch({ isVisible })} />
            <Input label={t('position')} inputMode="numeric" hint={t('lowerNumbersAppearHigher')} value={String(s.order)} onChange={(e) => patch({ order: Number(e.target.value) || 0 })} />
            <Input label={t('smallHeading')} optional value={s.eyebrow ?? ''} onChange={(e) => patch({ eyebrow: e.target.value })} maxLength={60} />
            <Input label={t('title')} optional value={s.title ?? ''} onChange={(e) => patch({ title: e.target.value })} maxLength={120} />
            <Input label={t('highlightedWords')} optional value={s.accent ?? ''} onChange={(e) => patch({ accent: e.target.value })} maxLength={60} />
            {HAS_LIMIT.has(s.key) && <Input label={t('howManyToShow')} inputMode="numeric" value={String(s.limit)} onChange={(e) => patch({ limit: Number(e.target.value) || 1 })} />}
          </div>
          <Textarea label={t('subtitle')} optional value={s.subtitle ?? ''} onChange={(e) => patch({ subtitle: e.target.value })} maxLength={300} className="min-h-16" />
          {HAS_CTA.has(s.key) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t('buttonText')} optional value={s.ctaLabel ?? ''} onChange={(e) => patch({ ctaLabel: e.target.value })} maxLength={30} />
              <Input label={t('buttonLink')} optional value={s.ctaHref ?? ''} onChange={(e) => patch({ ctaHref: e.target.value })} />
            </div>
          )}
          {HAS_ITEMS.has(s.key) && (
            <div className="flex flex-col gap-3">
              <p className="text-[13px] font-medium text-ink-soft">{t('cards')}</p>
              {s.items.map((it, i) => (
                <div key={i} className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[1fr_2fr]">
                  <Input label={t('cardTitle')} value={it.title} onChange={(e) => patchItem(i, { title: e.target.value })} maxLength={80} />
                  <Input label={t('cardText')} value={it.description} onChange={(e) => patchItem(i, { description: e.target.value })} maxLength={300} />
                </div>
              ))}
            </div>
          )}
          <ErrorNote message={error} />
          <div>
            <Button pill loading={busy} onClick={() => void save()}>
              {t('saveSection')}</Button>
          </div>
        </div>
      )}
    </li>
  );
}
