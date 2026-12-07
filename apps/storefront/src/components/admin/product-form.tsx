'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ImageDTO } from '@jan/shared';
import { ErrorNote, Panel, useAdminQuery } from '@/components/admin/kit';
import { ImageField } from '@/components/admin/image-field';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/choice';
import { Dropdown } from '@/components/ui/dropdown';
import { Input, Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, ApiError, errorMessage } from '@/lib/api/client';
import { blankVariant, commas, lines, rupees, toPaise, type AdminProduct, type VariantForm } from './product-form-model';
import { ProductVariantsPanel } from './product-variants-panel';

export type { AdminProduct } from './product-form-model';

export function ProductForm({ product }: { product?: AdminProduct }) {
  const t = useTranslations('components.admin.productForm');
  const router = useRouter();
  const { toast } = useToast();
  const cats = useAdminQuery<{ items: { id: string; name: string }[] }>('/categories');
  const [name, setName] = useState(product?.name ?? '');
  const [shortDescription, setShort] = useState(product?.shortDescription ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? '');
  const [images, setImages] = useState<ImageDTO[]>(product?.images ?? []);
  const [ingredients, setIngredients] = useState(product?.ingredients.join(', ') ?? '');
  const [highlights, setHighlights] = useState(product?.highlights.join('\n') ?? '');
  const [storage, setStorage] = useState(product?.storage ?? '');
  const [shelfLife, setShelfLife] = useState(product?.shelfLife ?? '');
  const [tags, setTags] = useState(product?.tags.join(', ') ?? '');
  const [isActive, setActive] = useState(product ? product.status === 'active' : true);
  const [isFeatured, setFeatured] = useState(product?.isFeatured ?? false);
  const [isBestSeller, setBest] = useState(product?.isBestSeller ?? false);
  const [showOnHomepage, setHome] = useState(product?.showOnHomepage ?? false);
  const [sortOrder, setSort] = useState(String(product?.sortOrder ?? 0));
  const [seoTitle, setSeoTitle] = useState(product?.seo.title ?? '');
  const [seoDesc, setSeoDesc] = useState(product?.seo.description ?? '');
  const [variants, setVariants] = useState<VariantForm[]>(
    product?.variants.map((v) => ({ _id: v._id, sku: v.sku, value: String(v.packSize.value), unit: v.packSize.unit, price: rupees(v.price), salePrice: v.salePrice ? rupees(v.salePrice) : '', stock: String(v.stock), low: String(v.lowStockThreshold), isActive: v.isActive })) ?? [blankVariant()],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    const body = {
      name: name.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      categoryId,
      images,
      ingredients: commas(ingredients),
      highlights: lines(highlights),
      storage: storage.trim() || undefined,
      shelfLife: shelfLife.trim() || undefined,
      tags: commas(tags),
      isActive,
      isFeatured,
      isBestSeller,
      showOnHomepage,
      homepageOrder: product?.homepageOrder ?? 0,
      sortOrder: Number(sortOrder) || 0,
      seo: { title: seoTitle.trim() || undefined, description: seoDesc.trim() || undefined },
      variants: variants.map((v) => ({
        _id: v._id,
        sku: v.sku.trim(),
        packSize: { value: Number(v.value), unit: v.unit },
        price: toPaise(v.price),
        salePrice: v.salePrice.trim() ? toPaise(v.salePrice) : null,
        stock: Number(v.stock) || 0,
        lowStockThreshold: Number(v.low) || 0,
        isActive: v.isActive,
      })),
    };
    try {
      if (product) await api(`/admin/products/${product.id}`, { method: 'PUT', body });
      else await api('/admin/products', { method: 'POST', body });
      toast({ tone: 'success', title: product ? t('productUpdated') : t('productCreated') });
      router.push('/admin/products');
    } catch (err) {
      const fields = err instanceof ApiError ? Object.entries(err.fields).map(([k, v]) => `${k}: ${v}`).join(' · ') : '';
      setError(errorMessage(err) + (fields ? ` (${fields})` : ''));
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-6">
        <Panel title={t('basics')}>
          <div className="flex flex-col gap-4">
            <Input label={t('productName')} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
            <Textarea label={t('shortDescription')} value={shortDescription} onChange={(e) => setShort(e.target.value)} maxLength={220} className="min-h-16" />
            <Textarea label={t('fullDescription')} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} className="min-h-32" />
            <Dropdown<string> label={t('category')} value={categoryId} onChange={setCategoryId} placeholder={t('chooseACategory')} options={(cats.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }))} />
          </div>
        </Panel>

        <ProductVariantsPanel variants={variants} setVariants={setVariants} />

        <Panel title={t('details')}>
          <div className="flex flex-col gap-4">
            <Input label={t('ingredients')} hint={t('separateWithCommas')} value={ingredients} onChange={(e) => setIngredients(e.target.value)} />
            <Textarea label={t('highlights')} hint={t('onePerLine')} optional value={highlights} onChange={(e) => setHighlights(e.target.value)} className="min-h-20" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t('storage')} optional value={storage} onChange={(e) => setStorage(e.target.value)} />
              <Input label={t('shelfLife')} optional value={shelfLife} onChange={(e) => setShelfLife(e.target.value)} />
            </div>
            <Input label={t('tags')} hint={t('separateWithCommasUsedBy')} optional value={tags} onChange={(e) => setTags(e.target.value)} />
          </div>
        </Panel>

        <Panel title={t('searchAppearance')}>
          <div className="flex flex-col gap-4">
            <Input label={t('seoTitle')} optional maxLength={70} value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
            <Textarea label={t('seoDescription')} optional maxLength={170} value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} className="min-h-16" />
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-6 xl:sticky xl:top-24 xl:self-start">
        <Panel title={t('photos')}>
          <ImageField label={t('firstPhotoIsTheCover')} value={images} onChange={setImages} max={8} />
        </Panel>
        <Panel title={t('visibility')}>
          <div className="flex flex-col gap-4">
            <Switch label={t('visibleInTheShop')} checked={isActive} onChange={setActive} />
            <Switch label={t('featured')} checked={isFeatured} onChange={setFeatured} />
            <Switch label={t('bestSeller')} checked={isBestSeller} onChange={setBest} />
            <Switch label={t('showOnHomepage')} checked={showOnHomepage} onChange={setHome} />
            <Input label={t('sortOrder')} hint={t('lowerNumbersAppearFirst')} inputMode="numeric" value={sortOrder} onChange={(e) => setSort(e.target.value)} />
          </div>
        </Panel>
        <ErrorNote message={error} />
        <div className="flex gap-3">
          <Button type="submit" size="lg" pill loading={busy} className="flex-1">
            {product ? t('saveChanges') : t('createProduct')}
          </Button>
          <Button type="button" size="lg" pill variant="outline" onClick={() => router.push('/admin/products')}>
            {t('cancel')}</Button>
        </div>
      </div>
    </form>
  );
}
