import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

export function LegalPage({ eyebrow, title, accent, updated, children }: { eyebrow: string; title: string; accent: string; updated?: string; children: ReactNode }) {
  const t = useTranslations('components.layout.legalPage');
  return (
    <article className="container-page max-w-3xl pb-24 pt-10 md:pt-16">
      <p className="eyebrow mb-3">{eyebrow}</p>
      <h1 className="text-5xl leading-[1.02] md:text-6xl">
        {title} <em className="text-herb">{accent}</em>
      </h1>
      {updated && <p className="mt-4 text-[13px] text-muted">{t('lastUpdated', { updated })}</p>}
      <div className="mt-12 flex flex-col gap-8 text-[16px] leading-[1.75] text-ink-soft [&_h2]:mb-2 [&_h2]:text-2xl [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">{children}</div>
    </article>
  );
}
