'use client';

import { useTranslations } from 'next-intl';
import { Plus, Trash2 } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { PACK_UNITS, type PackUnit } from '@jan/shared';
import { Panel } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/choice';
import { Dropdown } from '@/components/ui/dropdown';
import { Input } from '@/components/ui/field';
import { blankVariant, type VariantForm } from './product-form-model';

export function ProductVariantsPanel({ variants, setVariants }: { variants: VariantForm[]; setVariants: Dispatch<SetStateAction<VariantForm[]>> }) {
  const t = useTranslations('components.admin.productVariantsPanel');
  const patchVariant = (i: number, patch: Partial<VariantForm>) => setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  return (
    <Panel
      title={t('packSizesStock')}
      action={
        <Button type="button" size="xs" pill variant="outline" icon={<Plus className="size-3.5" />} onClick={() => setVariants((vs) => [...vs, blankVariant()])}>
          {t('addPack')}
        </Button>
      }
    >
      <ul className="flex flex-col gap-4">
        {variants.map((v, i) => (
          <li key={v._id ?? i} className="rounded-xl border border-line p-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Input label={t('sku')} value={v.sku} onChange={(e) => patchVariant(i, { sku: e.target.value.toUpperCase() })} optional />
              <Input label={t('packSize')} inputMode="decimal" value={v.value} onChange={(e) => patchVariant(i, { value: e.target.value })} required />
              <Dropdown<PackUnit> label={t('unit')} value={v.unit} onChange={(unit) => patchVariant(i, { unit })} options={PACK_UNITS.map((u) => ({ value: u, label: u }))} />
              <Input label={t('price')} inputMode="decimal" value={v.price} onChange={(e) => patchVariant(i, { price: e.target.value })} required />
              <Input label={t('salePrice')} optional inputMode="decimal" value={v.salePrice} onChange={(e) => patchVariant(i, { salePrice: e.target.value })} />
              <Input label={t('stock')} inputMode="numeric" value={v.stock} onChange={(e) => patchVariant(i, { stock: e.target.value })} />
              <Input label={t('lowStockAlert')} inputMode="numeric" value={v.low} onChange={(e) => patchVariant(i, { low: e.target.value })} />
              <div className="flex items-end justify-between gap-2 pb-2">
                <Switch label={t('active')} checked={v.isActive} onChange={(isActive) => patchVariant(i, { isActive })} />
                {variants.length > 1 && !v._id && (
                  <button type="button" aria-label={t('removePack')} onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))} className="text-muted hover:text-danger">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
