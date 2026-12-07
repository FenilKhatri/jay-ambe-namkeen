'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ErrorNote, PageHeader, useAdminQuery } from '@/components/admin/kit';
import { ToggleChip } from '@/components/ui/choice';
import { Admins } from './_components/admins';
import { Roles } from './_components/roles';
import type { RoleRow } from './_components/types';

export default function AdminTeamPage() {
  const t = useTranslations('app.admin.panel.team.page');
  const [tab, setTab] = useState<'admins' | 'roles'>('admins');
  const roles = useAdminQuery<{ items: RoleRow[] }>('/roles');
  return (
    <>
      <PageHeader title={t('admins')} accent="roles" description={t('decideWhoCanSignIn')} />
      <div className="mb-5 flex gap-2">
        <ToggleChip pressed={tab === 'admins'} onClick={() => setTab('admins')}>
          {t('admins2')}</ToggleChip>
        <ToggleChip pressed={tab === 'roles'} onClick={() => setTab('roles')}>
          {t('roles')}</ToggleChip>
      </div>
      <ErrorNote message={roles.error} />
      {tab === 'admins' ? <Admins roles={roles.data?.items ?? []} /> : <Roles roles={roles.data?.items ?? []} reload={roles.reload} />}
    </>
  );
}
