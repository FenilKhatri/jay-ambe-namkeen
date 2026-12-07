import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/spinner';

export default function Loading() {
  const t = useTranslations('app.store.loading');
  return (
    <div className="container-page flex flex-col gap-6 py-16" aria-busy aria-label={t('loading')}>
      <Skeleton className="h-14 w-1/2" />
      <Skeleton className="h-5 w-1/3" />
      <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/5]" />
        ))}
      </div>
    </div>
  );
}
