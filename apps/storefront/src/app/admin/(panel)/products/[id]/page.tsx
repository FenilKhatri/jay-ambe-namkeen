'use client';

import { useTranslations } from 'next-intl';
import { Archive, ArchiveRestore, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Can, ErrorNote, PageHeader, useAdminQuery } from '@/components/admin/kit';
import { ProductForm, type AdminProduct } from '@/components/admin/product-form';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';

export default function EditProductPage() {
  const t = useTranslations('app.admin.panel.products.id.page');
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data, loading, error, reload } = useAdminQuery<{ product: AdminProduct }>(`/products/${id}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const product = data?.product;

  if (loading && !product) return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (!product) return <ErrorNote message={error ?? t('productNotFound')} />;
  const archived = product.status === 'archived';

  const toggleArchive = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api(`/admin/products/${id}/archive`, { method: 'POST', body: { archived: !archived } });
      toast({ tone: 'success', title: archived ? t('productRestoredHiddenUntilYou') : t('productArchived') });
      await reload();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-2 text-[13px] text-muted hover:text-herb">
        <ArrowLeft className="size-4" />  {t('allProducts')}</Link>
      <PageHeader
        title={t('edit')}
        accent={product.name}
        description={t('products', { slug: product.slug })}
        actions={
          <Can permission="catalog.write">
            <Button pill variant="outline" size="sm" loading={busy} onClick={() => void toggleArchive()} icon={archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}>
              {archived ? t('restore') : t('archive')}
            </Button>
          </Can>
        }
      />
      <ErrorNote message={err} />
      <ProductForm key={product.id + product.status} product={product} />
    </>
  );
}
