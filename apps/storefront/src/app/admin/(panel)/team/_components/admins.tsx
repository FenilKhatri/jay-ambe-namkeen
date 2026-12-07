'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { DataTable, ErrorNote, Panel, useAdminQuery, type Column } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Dropdown } from '@/components/ui/dropdown';
import { Input } from '@/components/ui/field';
import { Badge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import type { AdminRow, RoleRow } from './types';

export function Admins({ roles }: { roles: RoleRow[] }) {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.team.components.admins');
  const { toast } = useToast();
  const { data, loading, error, reload } = useAdminQuery<{ items: AdminRow[] }>('/admins');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setFormError(null);
    try {
      await api('/admin/admins', { method: 'POST', body: { name: name.trim(), email: email.trim(), password, roleId } });
      toast({ tone: 'success', title: t('adminCreatedTheySetUp') });
      setOpen(false);
      setName('');
      setEmail('');
      setPassword('');
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const update = async (a: AdminRow, body: Record<string, string>) => {
    try {
      await api(`/admin/admins/${a.id}`, { method: 'PATCH', body });
      toast({ tone: 'success', title: t('adminUpdated') });
      await reload();
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotUpdate'), description: errorMessage(err) });
    }
  };

  const columns: Column<AdminRow>[] = [
    {
      key: 'n',
      header: t('admin'),
      cell: (a) => (
        <span>
          <span className="block font-medium">{a.name}</span>
          <span className="text-[12.5px] text-muted">{a.email}</span>
        </span>
      ),
    },
    {
      key: 'r',
      header: t('role'),
      cell: (a) => <Dropdown<string> ariaLabel={`Role for ${a.name}`} size="sm" appearance="inline" value={a.roleId ?? ''} onChange={(v) => v !== a.roleId && void update(a, { roleId: v })} options={roles.map((r) => ({ value: r.id, label: r.name }))} />,
    },
    { key: 'm', header: '2-step', cell: (a) => <Badge tone={a.mfaEnabled ? 'success' : 'saffron'}>{a.mfaEnabled ? t('on') : t('notYet')}</Badge> },
    { key: 'l', header: t('lastSignIn'), cell: (a) => <span className="text-muted">{a.lastLoginAt ? F.dateTime(a.lastLoginAt) : t('never')}</span> },
    { key: 's', header: t('status'), cell: (a) => <Badge tone={a.status === 'active' ? 'success' : 'danger'}>{a.status}</Badge> },
    {
      key: 'a',
      header: '',
      align: 'right',
      cell: (a) => (
        <Button size="xs" pill variant="outline" onClick={() => void update(a, { status: a.status === 'active' ? 'suspended' : 'active' })}>
          {a.status === 'active' ? t('suspend') : t('reactivate')}
        </Button>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button pill icon={<Plus className="size-4" />} onClick={() => setOpen(true)}>
          {t('addAdmin')}</Button>
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        <DataTable columns={columns} rows={data?.items} rowKey={(a) => a.id} loading={loading} />
      </Panel>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('addAnAdmin')}>
        <div className="flex flex-col gap-4">
          <Input label={t('name')} value={name} onChange={(e) => setName(e.target.value)} />
          <Input label={t('email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label={t('temporaryPassword')} type="password" autoComplete="new-password" hint={t('atLeast10CharactersWith')} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Dropdown<string> label={t('role')} value={roleId} onChange={setRoleId} placeholder={t('chooseARole')} options={roles.map((r) => ({ value: r.id, label: r.name }))} />
          <ErrorNote message={formError} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" pill onClick={() => setOpen(false)}>
              {t('cancel')}</Button>
            <Button pill loading={busy} onClick={() => void create()}>
              {t('createAdmin')}</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
