import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/spinner';
import { ShopMasthead } from './shop-masthead';

/** Same silhouette as the loaded page, so nothing jumps when data arrives. */
export function ShopSkeleton() {
  const t = useTranslations('components.shop.shopSkeleton');
  return (
    <div aria-busy aria-label={t('loadingProducts')}>
      <ShopMasthead>
        <div className="bg-herb-deep flex gap-1.5 overflow-hidden rounded-md p-1.5 md:gap-2 md:p-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="bg-herb h-[calc(clamp(7rem,15vh,9rem)+3.5rem)] md:h-[calc(clamp(7.5rem,23vh,14.5rem)+3.5rem)] min-w-[9.25rem] flex-1 animate-pulse motion-reduce:animate-none" />
          ))}
        </div>
      </ShopMasthead>
      <div className="border-line h-16 border-b" />
      <div className="container-page grid grid-cols-2 gap-x-3 gap-y-10 py-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <Skeleton className="aspect-[4/5] w-full rounded-none" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
