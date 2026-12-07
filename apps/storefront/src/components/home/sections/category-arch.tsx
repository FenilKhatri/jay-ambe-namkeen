import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/cn';
import { type Section, display } from './theme';

type Category = Section<'categories'>['categories'][number];

/** Photo, shading and label inside one category arch; dimmed unless it is the front card. */
export function CategoryArch({ category, front }: { category: Category; front: boolean }) {
  const t = useTranslations('components.home.sections.categoryArch');
  return (
    <span className="relative block size-full overflow-hidden rounded-t-full bg-[linear-gradient(160deg,#8A2038,#2A0710)]">
      {category.image ? (
        <Image
          src={category.image.url}
          alt={category.image.alt}
          fill
          draggable={false}
          sizes="(min-width: 1024px) 340px, (min-width: 640px) 290px, 64vw"
          className="object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.07] motion-reduce:transition-none"
        />
      ) : (
        <span
          aria-hidden
          className={cn(
            display.className,
            'absolute inset-x-0 top-0 grid h-3/5 place-items-center text-8xl text-[#E3C27C]/40 italic',
          )}
        >
          {category.name.charAt(0)}
        </span>
      )}
      <span
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(0deg,rgb(24_3_10/0.92)_0%,rgb(24_3_10/0.45)_28%,transparent_55%)]"
      />
      <span
        aria-hidden
        className={cn(
          'absolute inset-0 bg-[#1A040B] transition-opacity duration-700',
          front ? 'opacity-0' : 'opacity-55 group-hover:opacity-35',
        )}
      />
      <span
        className={cn(
          'absolute inset-x-0 bottom-0 flex flex-col items-center px-5 pb-7 text-center transition-opacity duration-500',
          !front && 'max-sm:opacity-0',
        )}
      >
        <span
          className={cn(
            display.className,
            'text-[length:calc(var(--card)*0.1)] leading-[1.15] font-medium text-balance text-[#FFF6E4]',
          )}
        >
          {category.name}
        </span>
        <span
          aria-hidden
          className={cn(
            'mt-4 inline-flex items-center gap-2 rounded-full bg-[#F7E3AC] px-5 py-2 text-[14px] font-semibold text-[#2A0710] transition-all duration-500',
            front ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
          )}
        >
          {t('explore')} <ArrowRight className="size-4" />
        </span>
      </span>
    </span>
  );
}
