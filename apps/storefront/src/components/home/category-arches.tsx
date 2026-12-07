import { useTranslations } from 'next-intl';
import { useId } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { CategoryDTO } from '@jan/shared';

/*
 * Cusped niche arch, traced from the design. 1 unit = 1px at full desktop size.
 * Each side: pointed tip, broad crown, two small notches, a knob, then a straight wall.
 */
const ARCH =
  'M84,1 C82,3.6 78,5.6 73.5,7.8 C68,10.5 62,12 56.5,14.4 C41.1,21.3 24.6,30.9 18.4,47.5 ' +
  'C10.8,51.4 11.2,52.5 11.1,60.6 C3.5,70.2 6.7,67.5 3,78.1 C3,79.6 5.25,81 5.25,87 V123 ' +
  'H162.75 V87 C162.75,81 165,79.6 165,78.1 C161.3,67.5 164.5,70.2 156.9,60.6 ' +
  'C156.8,52.5 157.2,51.4 149.6,47.5 C143.4,30.9 126.9,21.3 111.5,14.4 C106,12 100,10.5 94.5,7.8 ' +
  'C90,5.6 86,3.6 84,1 Z';
/** The floor line runs a touch past both walls. */
const LEDGE = 'M3.5,123 H164.5';

const GOLD = '#E3B584';

/** Thin ornamental rule above the row. */
function Divider({ fadeId }: { fadeId: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 12" className="mx-auto block h-3 w-full max-w-[360px]">
      <linearGradient id={fadeId} gradientUnits="userSpaceOnUse" x1="0" x2="360">
        <stop offset="0" stopColor={GOLD} stopOpacity="0" />
        <stop offset="0.25" stopColor={GOLD} />
        <stop offset="0.75" stopColor={GOLD} />
        <stop offset="1" stopColor={GOLD} stopOpacity="0" />
      </linearGradient>
      <path d="M0,6 H165 M195,6 H360" stroke={`url(#${fadeId})`} />
      <g fill="#C98B45">
        <path d="M180,1 L185,6 L180,11 L175,6 Z M180,4 L178,6 L180,8 L182,6 Z" fillRule="evenodd" />
        <circle cx="169.5" cy="6" r="1.8" />
        <circle cx="190.5" cy="6" r="1.8" />
        <circle cx="83" cy="6" r="1.4" />
        <circle cx="277" cy="6" r="1.4" />
        <path d="M76,3 L79,6 L76,9 L73,6 Z M284,3 L287,6 L284,9 L281,6 Z" />
      </g>
    </svg>
  );
}

/** A row of category photos framed in cusped niches, set on the cream band under the hero. */
export function CategoryArches({ categories }: { categories: CategoryDTO[] }) {
  const t = useTranslations('components.home.categoryArches');
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `category-arch-${id}`;

  if (!categories.length) return null;

  return (
    <nav aria-label={t('shopByCategory')} className="container-page relative">
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <clipPath id={clipId} clipPathUnits="objectBoundingBox">
          <path d={ARCH} transform={`scale(${1 / 168} ${1 / 124})`} />
        </clipPath>
      </svg>

      <Divider fadeId={`category-rule-${id}`} />

      <ul className="no-scrollbar mx-auto mt-[15px] flex max-w-[1320px] snap-x gap-4 overflow-x-auto py-1 md:justify-center lg:gap-[48px]">
        {categories.slice(0, 5).map((category) => (
          <li
            key={category.id}
            className="w-[184px] shrink-0 snap-start md:w-auto md:max-w-[236px] md:min-w-0 md:flex-1 md:shrink"
          >
            <Link
              href={`/categories/${category.slug}`}
              className="group flex flex-col items-center rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#B08D57]"
            >
              <span className="relative block aspect-[168/124] w-full">
                {/* The photo fills the niche and is clipped by the same path as the outline. */}
                <span className="absolute inset-0" style={{ clipPath: `url(#${clipId})` }}>
                  {category.image ? (
                    <Image
                      src={category.image.url}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 236px, 184px"
                      className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
                    />
                  ) : (
                    <span className="grid size-full place-items-center font-serif text-4xl text-[#C98B45] italic">
                      {category.name.charAt(0)}
                    </span>
                  )}
                </span>

                <svg
                  aria-hidden="true"
                  viewBox="0 0 168 124"
                  className="pointer-events-none absolute inset-0 size-full overflow-visible"
                >
                  <path
                    d={`${ARCH} ${LEDGE}`}
                    fill="none"
                    stroke={GOLD}
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <g fill={GOLD}>
                    <circle cx="84" cy="1.4" r="1.2" />
                    <circle cx="3.4" cy="78.6" r="1.3" />
                    <circle cx="164.6" cy="78.6" r="1.3" />
                  </g>
                </svg>
              </span>

              <span className="mt-5 text-center font-sans text-[15px] leading-6 font-semibold text-[#5B342E] transition-colors group-hover:text-[#9A6530] md:text-[18px]">
                {category.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
