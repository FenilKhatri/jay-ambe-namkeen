'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PERMISSION_LABELS, PERMISSIONS, type Permission } from '@jan/shared';
import { ErrorNote, useConfirm } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/choice';
import { Dialog } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/field';
import { Badge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import type { RoleRow } from './types';

export function Roles({ roles, reload }: { roles: RoleRow[]; reload: () => Promise<void> }) {
  const L = useLabel();
  const t = useTranslations('app.admin.panel.team.components.roles');
  const { toast } = useToast();
  const [editing, setEditing] = useState<RoleRow | 'new' | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [perms, setPerms] = useState<Set<Permission>>(new Set());
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { ask, dialog } = useConfirm();

  const open = (r: RoleRow | 'new') => {
    setEditing(r);
    setFormError(null);
    setName(r === 'new' ? '' : r.name);
    setDescription(r === 'new' ? '' : r.description);
    setPerms(new Set(r === 'new' ? [] : r.permissions));
  };

  const save = async () => {
    setBusy(true);
    setFormError(null);
    const body = { name: name.trim(), description: description.trim(), permissions: [...perms] };
    try {
      if (editing === 'new') await api('/admin/roles', { method: 'POST', body });
      else if (editing) await api(`/admin/roles/${editing.id}`, { method: 'PUT', body });
      toast({ tone: 'success', title: t('roleSaved') });
      setEditing(null);
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r: RoleRow) => {
    try {
      await api(`/admin/roles/${r.id}`, { method: 'DELETE' });
      toast({ tone: 'success', title: t('roleDeleted') });
      await reload();
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotDelete'), description: errorMessage(err) });
    }
  };

  const locked = editing !== null && editing !== 'new' && editing.key === 'super_admin';

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button pill icon={<Plus className="size-4" />} onClick={() => open('new')}>
          {t('newRole')}</Button>
      </div>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 font-serif text-[1.2rem]">
                  <ShieldCheck className="size-4 text-herb" /> {r.name}
                </p>
                <p className="text-[13px] text-muted">{r.description || (r.isSystem ? t('builtInRole') : t('customRole'))}</p>
              </div>
              {r.isSystem && <Badge tone="neutral">{t('system')}</Badge>}
            </div>
            <p className="text-[13px] text-ink-soft">
              {t('permissionAdmin', { length: r.permissions.length, value: r.permissions.length === 1 ? '' : 's', memberCount: r.memberCount, value2: r.memberCount === 1 ? '' : 's' })}</p>
            <div className="mt-auto flex gap-2">
              <Button size="sm" pill variant="outline" icon={<Pencil className="size-3.5" />} onClick={() => open(r)}>
                {r.key === 'super_admin' ? t('view') : t('edit')}
              </Button>
              {!r.isSystem && (
                <Button size="sm" pill variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => ask(t('deleteRole', { name: r.name }), () => remove(r))}>
                  {t('delete')}</Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {dialog}
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? t('newRole') : t('role', { name })} size="lg">
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('roleName')} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} disabled={locked} />
            <Textarea label={t('description')} optional value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} className="min-h-12" disabled={locked} />
          </div>
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-ink-soft">{t('whatThisRoleCanDo')}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PERMISSIONS.map((p) => (
                <Checkbox
                  key={p}
                  label={L(PERMISSION_LABELS[p])}
                  checked={perms.has(p)}
                  disabled={locked}
                  onChange={(e) =>
                    setPerms((s) => {
                      const next = new Set(s);
                      if (e.target.checked) next.add(p);
                      else next.delete(p);
                      return next;
                    })
                  }
                />
              ))}
            </div>
          </fieldset>
          <ErrorNote message={formError} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" pill onClick={() => setEditing(null)}>
              {locked ? t('close') : t('cancel')}
            </Button>
            {!locked && (
              <Button pill loading={busy} onClick={() => void save()}>
                {t('saveRole')}</Button>
            )}
          </div>
        </div>
      </Dialog>
    </>
  );
}
