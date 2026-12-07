import type { BannerDTO, CategoryDTO } from '@jan/shared';
import { CategoryArches } from './category-arches';
import { HeroBanners, type HeroBanner } from './hero-banners';

/** Shown only when admin has no active banners. */
const FALLBACK: HeroBanner = {
  id: 'fallback',
  eyebrow: 'Tradition in Every Bite',
  headline: 'The Authentic Taste of',
  accent: 'Gujarat',
  description: 'A perfect blend of tradition, taste and purity in every delicious bite.',
  image: { url: '/images/hero/hero-2.jpg', alt: 'Brass bowl heaped with Gujarati mixture' } as BannerDTO['image'],
  ctaLabel: 'Explore Our Range',
  ctaHref: '/products',
};

/** Gold pill used for the main calls to action on maroon. */
export const GOLD_PILL =
  'inline-flex h-12 items-center gap-2 rounded-full bg-[linear-gradient(180deg,#EDCB8A,#C9974B)] px-7 text-[15px] font-semibold text-[#3A0A14] shadow-[0_12px_26px_-14px_rgb(0_0_0/0.7)] transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';

/** Faded temple sketch cropped from the story backdrop. */
function TempleSketch({ className, flip = false }: { className: string; flip?: boolean }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute bg-[url('/images/about/our-story.png')] bg-[length:auto_100%] bg-right bg-no-repeat ${flip ? '-scale-x-100' : ''} ${className}`}
    />
  );
}

/** Maroon hero with the bowl on the right, closed by a cream wave that carries the category arches. */
export function HomeHero({ categories, banners }: { categories: CategoryDTO[]; banners: BannerDTO[] }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#4A0C18]">
      <div className="text-paper relative min-h-[520px] md:min-h-[580px] lg:min-h-[620px]">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#4A0C18_0%,rgb(74_12_24/0.85)_30%,transparent_62%)]"
        />
        <TempleSketch
          flip
          className="top-[8%] left-0 -z-10 hidden h-[80%] w-[20%] [mask-image:radial-gradient(closest-side,#000_35%,transparent)] opacity-30 mix-blend-soft-light lg:block"
        />

        <div className="container-page pt-16 pb-40 md:pt-24 md:pb-48 lg:pl-[8%]">
          <HeroBanners banners={banners.length ? banners : [FALLBACK]} ctaClassName={GOLD_PILL} />
        </div>
      </div>

      {/* Cream band: rises to the right under the bowl, then holds the category arches */}
      <div className="relative -mt-28 md:-mt-32">
        <svg
          aria-hidden
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="block h-28 w-full md:h-32"
        >
          <path
            d="M0 96C320 60 720 52 1020 58C1220 62 1340 38 1440 0V160H0Z"
            className="fill-ivory"
          />
        </svg>
        <div className="bg-ivory relative -mt-px pb-14 md:pb-20">
          <TempleSketch
            flip
            className="bottom-0 left-0 h-full w-[14%] [mask-image:radial-gradient(closest-side,#000_35%,transparent)] opacity-35 mix-blend-multiply"
          />
          <TempleSketch className="right-0 bottom-0 h-full w-[14%] [mask-image:radial-gradient(closest-side,#000_35%,transparent)] opacity-35 mix-blend-multiply" />
          <div aria-hidden className="container-page flex items-center justify-center gap-3 pb-8">
            <span className="h-px w-32 bg-[#D2AE73]/70" />
            <span className="size-2 rotate-45 border border-[#C9974B]" />
            <span className="h-px w-32 bg-[#D2AE73]/70" />
          </div>
          <CategoryArches categories={categories} />
        </div>
      </div>
    </section>
  );
}
