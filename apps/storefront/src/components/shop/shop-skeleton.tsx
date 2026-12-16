import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/spinner';

/** Same silhouette as the loaded page, so nothing jumps when data arrives. */
export function ShopSkeleton() {
  const t = useTranslations('components.shop.shopSkeleton');
  return (
    <div aria-busy aria-label={t('loadingProducts')}>
      <div className="container-page pt-6 md:pt-10">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-5 h-14 w-72 md:h-16" />
        <div className="mt-8 flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-32 shrink-0 rounded-full" />
          ))}
        </div>
      </div>
      <div className="border-line mt-6 h-16 border-y" />
      <div className="container-page grid grid-cols-2 gap-x-4 gap-y-10 py-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <Skeleton className="aspect-square w-full rounded-[18px]" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
