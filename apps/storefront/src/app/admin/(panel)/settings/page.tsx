'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { PublicSettingsDTO } from '@jan/shared';
import { ErrorNote, PageHeader, useAdminQuery } from '@/components/admin/kit';
import { ContactSection, PolicySection, StoreSection } from './_components/sections';

export default function AdminSettingsPage() {
  const t = useTranslations('app.admin.panel.settings.page');
  const { data, error, reload } = useAdminQuery<PublicSettingsDTO>('/settings');
  const [key, setKey] = useState(0);
  const refresh = async () => {
    await reload();
    setKey((k) => k + 1);
  };
  return (
    <>
      <PageHeader title={t('store')} accent="settings" description={t('yourNameContactDetailsAnd')} />
      <ErrorNote message={error} />
      {data && (
        <div key={key} className="flex flex-col gap-6">
          <StoreSection s={data.store} reload={refresh} />
          <ContactSection c={data.contact} reload={refresh} />
          <PolicySection p={data.policy} reload={refresh} />
        </div>
      )}
    </>
  );
}
