'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { EASE, FOCUS, JALI, type Section, sans } from './theme';
import { useInView, useReducedMotion, useSwipe } from './hooks';
import { GoldDust } from './gold-dust';
import { Kicker, Title } from './primitives';
import { CategoryArch } from './category-arch';
import { CategoryControls } from './category-controls';

/* ==========================================================================
 * 1. CATEGORIES: a 3D gallery of arches the visitor can turn
 * ========================================================================== */

/** Shortest signed distance from the front card, so the gallery loops. */
function ringOffset(index: number, active: number, total: number) {
  let offset = index - active;
  if (offset > total / 2) offset -= total;
  if (offset < -total / 2) offset += total;
  return offset;
}

export function CategoriesSection({ section }: { section: Section<'categories'> }) {
  const t = useTranslations('components.home.sections.categories');
  const categories = section.categories;
  const total = categories.length;

  const [active, setActive] = useState(0);
  const [takenOver, setTakenOver] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [stageRef, onScreen, opened] = useInView<HTMLDivElement>(0.3);
  const still = useReducedMotion();

  const step = useCallback(
    (direction: 1 | -1) => {
      setTakenOver(true);
      setActive((current) => (current + direction + total) % total);
    },
    [total],
  );
  const swipe = useSwipe(step);

  // Turns by itself until the visitor takes over.
  useEffect(() => {
    if (still || takenOver || hovering || !onScreen || total < 2) return;
    const timer = window.setInterval(() => setActive((c) => (c + 1) % total), 4200);
    return () => window.clearInterval(timer);
  }, [still, takenOver, hovering, onScreen, total]);

  if (total === 0) return null;
  const current = active % total;

  return (
    <section
      className={cn(
        sans.className,
        'relative isolate overflow-clip bg-[#220710] py-20 text-[#FFF6E4] md:py-28',
      )}
      aria-labelledby="shop-by-category"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-30 bg-[radial-gradient(ellipse_75%_60%_at_50%_62%,#7A1730_0%,#3D0A18_48%,#220710_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-20 [mask-image:radial-gradient(ellipse_at_50%_0%,#000_0%,transparent_65%)] opacity-[0.09]"
        style={{ backgroundImage: JALI }}
      />
      <GoldDust shape="drift" count={130} className="absolute inset-0 -z-10 size-full" />

      <div className="container-page">
        <header className="mx-auto max-w-3xl text-center">
          {section.eyebrow && (
            <Kicker dark center>
              {section.eyebrow}
            </Kicker>
          )}
          <Title
            id="shop-by-category"
            title={section.title}
            accent={section.accent}
            dark
            size="text-[length:clamp(3rem,7.4vw,6.5rem)]"
          />
          {section.subtitle && (
            <p className="mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-[#FFF6E4]/70">
              {section.subtitle}
            </p>
          )}
        </header>
      </div>

      <div
        ref={stageRef}
        {...swipe}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovering(true)}
        onPointerLeave={() => setHovering(false)}
        role="group"
        aria-roledescription={t('carousel')}
        aria-label={t('categories')}
        className="relative mx-auto mt-14 h-[calc(var(--card)*1.46+96px)] touch-pan-y select-none [--card:min(64vw,270px)] [--step:60%] [perspective-origin:50%_58%] [perspective:1500px] sm:[--card:290px] sm:[--step:76%] lg:mt-16 lg:[--card:340px] lg:[--step:86%]"
      >
        {/* Great arches behind the gallery */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[-56px] bottom-24 [mask-image:linear-gradient(#000_55%,transparent_96%)]"
        >
          {[1.55, 2.1, 2.7].map((scale, i) => (
            <span
              key={scale}
              className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-full border border-b-0 border-[#E3C27C]"
              style={{
                width: `calc(var(--card) * ${scale})`,
                height: `calc(var(--card) * ${scale * 0.92})`,
                opacity: 0.24 - i * 0.07,
              }}
            />
          ))}
        </div>

        {/* The list itself ignores the pointer, or in 3D it would cover the cards set further back. */}
        <ul className="pointer-events-none relative h-full [transform-style:preserve-3d]">
          {categories.map((category, i) => {
            const offset = ringOffset(i, current, total);
            const distance = Math.abs(offset);
            const front = offset === 0;
            const hidden = distance > 2;

            return (
              <li
                key={category.id}
                className={cn(
                  'absolute top-0 left-1/2 -ml-[calc(var(--card)/2)] w-[var(--card)] transition-[transform,opacity] duration-[1000ms] motion-reduce:transition-none',
                  EASE,
                )}
                style={{
                  transform: opened
                    ? `translateX(calc(${offset} * var(--step))) translateZ(${-distance * 210}px) rotateY(${offset * -24}deg)`
                    : `translateX(calc(${offset} * 4%)) translateZ(${-distance * 120}px) rotateY(0deg)`,
                  opacity: hidden ? 0 : 1,
                  zIndex: 20 - Math.round(distance),
                  pointerEvents: hidden ? 'none' : 'auto',
                }}
              >
                <Link
                  href={`/categories/${category.slug}`}
                  draggable={false}
                  aria-current={front ? 'true' : undefined}
                  onFocus={(e) => {
                    if (!e.currentTarget.matches(':focus-visible')) return;
                    setTakenOver(true);
                    setActive(i);
                  }}
                  onClick={(e) => {
                    if (front || e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    setTakenOver(true);
                    setActive(i);
                  }}
                  className={cn(
                    'group relative block aspect-[1/1.46] rounded-t-full border p-[7px] transition-colors duration-700 [-webkit-box-reflect:below_8px_linear-gradient(transparent_84%,rgb(0_0_0/0.22))]',
                    front ? 'border-[#F3DDA6]' : 'border-[#E3C27C]/35',
                    FOCUS,
                  )}
                >
                  <CategoryArch category={category} front={front} />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {total > 1 && (
        <CategoryControls
          categories={categories}
          current={current}
          onStep={step}
          onPick={(i) => {
            setTakenOver(true);
            setActive(i);
          }}
        />
      )}
    </section>
  );
}
