'use client';

import { useState } from 'react';
import type { ImageDTO } from '@jan/shared';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';

export interface Cat {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: ImageDTO | null;
  sortOrder: number;
  isActive: boolean;
  seo: { title?: string; description?: string };
  productCount: number;
  activeProductCount: number;
}

/** Edit + delete dialog state for the categories screen. */
export function useCategoryEditor(items: Cat[] | undefined, reload: () => Promise<void>) {
  const { toast } = useToast();
  const [editing, setEditing] = useState<Cat | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Cat | null>(null);
  const [reassign, setReassign] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<ImageDTO[]>([]);
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const open = (c: Cat | 'new') => {
    setEditing(c);
    setFormError(null);
    setName(c === 'new' ? '' : c.name);
    setDescription(c === 'new' ? '' : c.description);
    setImage(c === 'new' || !c.image ? [] : [c.image]);
    setSortOrder(c === 'new' ? String((items?.length ?? 0) + 1) : String(c.sortOrder));
    setActive(c === 'new' ? true : c.isActive);
  };

  const askDelete = (c: Cat) => {
    setDeleting(c);
    setReassign('');
    setFormError(null);
  };

  const save = async () => {
    setBusy(true);
    setFormError(null);
    const body = { name: name.trim(), description: description.trim(), image: image[0] ?? null, sortOrder: Number(sortOrder) || 0, isActive };
    try {
      if (editing === 'new') await api('/admin/categories', { method: 'POST', body });
      else if (editing) await api(`/admin/categories/${editing.id}`, { method: 'PUT', body: { ...body, seo: editing.seo } });
      toast({ tone: 'success', title: 'Category saved' });
      setEditing(null);
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setFormError(null);
    try {
      await api(`/admin/categories/${deleting.id}${deleting.productCount > 0 ? `?reassignTo=${reassign}` : ''}`, { method: 'DELETE' });
      toast({ tone: 'success', title: 'Category deleted' });
      setDeleting(null);
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return {
    items,
    editing,
    setEditing,
    deleting,
    setDeleting,
    reassign,
    setReassign,
    name,
    setName,
    description,
    setDescription,
    image,
    setImage,
    sortOrder,
    setSortOrder,
    isActive,
    setActive,
    busy,
    formError,
    open,
    askDelete,
    save,
    remove,
  };
}

export type CategoryEditor = ReturnType<typeof useCategoryEditor>;
