'use client';

import { useTranslations } from 'next-intl';
import type { HomepageSectionConfigDTO } from '@jan/shared';
import { ErrorNote, PageHeader, Panel, useAdminQuery } from '@/components/admin/kit';
import { SectionEditor } from './_components/section-editor';

export default function AdminHomepagePage() {
  const t = useTranslations('app.admin.panel.homepage.page');
  const { data, loading, error, reload } = useAdminQuery<{ items: HomepageSectionConfigDTO[] }>('/homepage');
  return (
    <>
      <PageHeader title={t('homePage')} accent="sections" description={t('chooseWhatAppearsOnThe')} />
      <ErrorNote message={error} />
      {loading && !data ? (
        <Panel>
          <p className="text-muted">{t('loading')}</p>
        </Panel>
      ) : (
        <ul className="flex flex-col gap-3">
          {data?.items.map((s) => (
            <SectionEditor key={s.key} section={s} onSaved={reload} />
          ))}
        </ul>
      )}
    </>
  );
}
