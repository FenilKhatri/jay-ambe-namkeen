import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import type { CategoryDTO } from '@jan/shared';
import { SectionHeading } from './section-heading';

/** Every category as a photo tile. Scrolls sideways on phones, one row on wide screens. */
export function CategoryStrip({ title, categories }: { title: string; categories: CategoryDTO[] }) {
  const t = useTranslations('components.home.categoryStrip');
  if (categories.length === 0) return null;
  return (
    <section aria-labelledby="home-categories" className="pt-16 pb-6 md:pt-24">
      <div className="container-page">
        <SectionHeading
          id="home-categories"
          title={title || t('shopByCategory')}
          action={{ href: '/products', label: t('allSnacks') }}
        />
      </div>
      <ul className="no-scrollbar container-page mt-8 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto pb-2 md:mt-10 md:scroll-px-8 lg:grid lg:grid-cols-5 lg:gap-6 lg:overflow-visible">
        {categories.map((c) => (
          <li key={c.id} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-auto">
            <Link
              href={`/categories/${c.slug}`}
              className="group block rounded-[18px] focus-visible:outline-offset-4"
            >
              <span className="bg-cream relative block aspect-square overflow-hidden rounded-[18px]">
                {c.image && (
                  <Image
                    src={c.image.url}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 44vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
                  />
                )}
              </span>
              <span className="text-ink group-hover:text-herb mt-3 block text-[17px] leading-snug font-semibold">
                {c.name}
              </span>
              <span className="text-muted mt-0.5 block text-[14px]">
                {t('snackCount', { count: c.productCount })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
