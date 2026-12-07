'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Can, DataTable, ErrorNote, PageHeader, Pagination, Panel, SearchInput, useAdminQuery, useListState, type Paged } from '@/components/admin/kit';
import { ButtonLink } from '@/components/ui/button';
import { ToggleChip } from '@/components/ui/choice';
import { Dropdown } from '@/components/ui/dropdown';
import { useProductColumns, type Row } from './_components/columns';

type Filters = { q: string; status: 'active' | 'inactive' | 'archived' | 'all'; stock: 'low' | 'out' | 'all'; category: string };

export default function AdminProductsPage() {
  const t = useTranslations('app.admin.panel.products.page');
  const productColumns = useProductColumns();
  const router = useRouter();
  const { filters, page, setPage, set, params } = useListState<Filters>({ q: '', status: 'all', stock: 'all', category: 'all' });
  const { data, loading, error } = useAdminQuery<Paged<Row>>('/products', params);
  const cats = useAdminQuery<{ items: { id: string; name: string }[] }>('/categories');

  return (
    <>
      <PageHeader
        title={t('your')}
        accent="products"
        description={t('addSnacksSetPackSizes')}
        actions={
          <Can permission="catalog.write">
            <ButtonLink href="/admin/products/new" pill icon={<Plus className="size-4" />}>
              {t('newProduct')}</ButtonLink>
          </Can>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={filters.q} onChange={(q) => set({ q })} placeholder={t('searchProducts')} />
        <Dropdown<string> ariaLabel="Filter by category" size="sm" appearance="inline" value={filters.category} onChange={(category) => set({ category })} options={[{ value: 'all', label: t('allCategories') }, ...(cats.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
        <div className="flex flex-wrap gap-2">
          {(['all', 'active', 'inactive', 'archived'] as const).map((s) => (
            <ToggleChip key={s} pressed={filters.status === s} onClick={() => set({ status: s })}>
              {s === 'all' ? t('anyStatus') : s[0]!.toUpperCase() + s.slice(1)}
            </ToggleChip>
          ))}
          {(['low', 'out'] as const).map((s) => (
            <ToggleChip key={s} pressed={filters.stock === s} onClick={() => set({ stock: filters.stock === s ? 'all' : s })}>
              {s === 'low' ? t('lowStock') : t('outOfStock')}
            </ToggleChip>
          ))}
        </div>
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        <DataTable columns={productColumns} rows={data?.items} rowKey={(p) => p.id} loading={loading} onRowClick={(p) => router.push(`/admin/products/${p.id}`)} />
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>
      <p className="mt-4 text-[13px] text-muted">
        {t.rich('productsAreArchivedRatherThan', { link0: (c) => <Link href="/admin/categories" className="text-herb underline underline-offset-4">{c}</Link> })}</p>
    </>
  );
}
