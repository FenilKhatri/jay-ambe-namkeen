'use client';

import { useTranslations } from 'next-intl';
import { ErrorNote } from '@/components/admin/kit';
import { ImageField } from '@/components/admin/image-field';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/choice';
import { Dialog } from '@/components/ui/dialog';
import { Dropdown } from '@/components/ui/dropdown';
import { Input, Textarea } from '@/components/ui/field';
import type { CategoryEditor } from './use-category-editor';

export function CategoryDialog({ ed }: { ed: CategoryEditor }) {
  const t = useTranslations('app.admin.panel.categories.components.categoryDialogs');
  const { editing, setEditing, name, setName, description, setDescription, image, setImage, sortOrder, setSortOrder, isActive, setActive, busy, formError, save } = ed;
  return (
    <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? t('newCategory') : t('editCategory')}>
      <div className="flex flex-col gap-4">
        <Input label={t('name')} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        <Textarea label={t('description')} optional value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} className="min-h-20" />
        <ImageField label={t('image')} value={image} onChange={setImage} max={1} />
        <Input label={t('sortOrder')} inputMode="numeric" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        <Switch label={t('visibleInTheShop')} checked={isActive} onChange={setActive} />
        <ErrorNote message={formError} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" pill onClick={() => setEditing(null)}>
            {t('cancel')}</Button>
          <Button pill loading={busy} onClick={() => void save()}>
            {t('save')}</Button>
        </div>
      </div>
    </Dialog>
  );
}

export function DeleteCategoryDialog({ ed }: { ed: CategoryEditor }) {
  const t = useTranslations('app.admin.panel.categories.components.categoryDialogs');
  const { items, deleting, setDeleting, reassign, setReassign, busy, formError, remove } = ed;
  return (
    <Dialog open={deleting !== null} onClose={() => setDeleting(null)} title={t('delete', { value: deleting?.name ?? '' })} size="sm">
      <div className="flex flex-col gap-4">
        {deleting && deleting.productCount > 0 ? (
          <>
            <p className="text-[14px] text-ink-soft">{t('thisCategoryHasProductS', { productCount: deleting.productCount })}</p>
            <Dropdown<string> label={t('moveProductsTo')} value={reassign} onChange={setReassign} placeholder={t('chooseACategory')} options={(items ?? []).filter((c) => c.id !== deleting.id).map((c) => ({ value: c.id, label: c.name }))} />
          </>
        ) : (
          <p className="text-[14px] text-ink-soft">{t('thisCannotBeUndone')}</p>
        )}
        <ErrorNote message={formError} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" pill onClick={() => setDeleting(null)}>
            {t('cancel')}</Button>
          <Button variant="danger" pill loading={busy} disabled={Boolean(deleting && deleting.productCount > 0 && !reassign)} onClick={() => void remove()}>
            {t('delete2')}</Button>
        </div>
      </div>
    </Dialog>
  );
}
