'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { Can, DataTable, ErrorNote, PageHeader, Panel, useAdminQuery } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { CategoryDialog, DeleteCategoryDialog } from './_components/category-dialogs';
import { useCategoryColumns } from './_components/columns';
import { useCategoryEditor, type Cat } from './_components/use-category-editor';

export default function AdminCategoriesPage() {
  const t = useTranslations('app.admin.panel.categories.page');
  const { data, loading, error, reload } = useAdminQuery<{ items: Cat[] }>('/categories');
  const ed = useCategoryEditor(data?.items, reload);
  const columns = useCategoryColumns(ed.open, ed.askDelete);

  return (
    <>
      <PageHeader
        title={t('product')}
        accent="categories"
        description={t('groupSnacksIntoShelvesCustomers')}
        actions={
          <Can permission="catalog.write">
            <Button pill icon={<Plus className="size-4" />} onClick={() => ed.open('new')}>
              {t('newCategory')}</Button>
          </Can>
        }
      />
      <ErrorNote message={error} />
      <Panel flush>
        <DataTable columns={columns} rows={data?.items} rowKey={(c) => c.id} loading={loading} />
      </Panel>

      <CategoryDialog ed={ed} />
      <DeleteCategoryDialog ed={ed} />
    </>
  );
}
