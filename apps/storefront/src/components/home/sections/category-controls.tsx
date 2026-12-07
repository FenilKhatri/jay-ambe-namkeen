'use client';

import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { FOCUS, type Section } from './theme';
import { RoundButton } from './buttons';

/** Previous/next arrows with one dot per category. */
export function CategoryControls({
  categories,
  current,
  onStep,
  onPick,
}: {
  categories: Section<'categories'>['categories'];
  current: number;
  onStep: (direction: 1 | -1) => void;
  onPick: (index: number) => void;
}) {
  const t = useTranslations('components.home.sections.categoryControls');
  return (
    <div className="container-page relative mt-6 flex items-center justify-center gap-5">
      <RoundButton label={t('previousCategory')} onClick={() => onStep(-1)}>
        <ArrowLeft className="size-5" strokeWidth={1.5} />
      </RoundButton>
      <div className="flex max-w-[55vw] flex-wrap items-center justify-center">
        {categories.map((category, i) => (
          <button
            key={category.id}
            type="button"
            aria-label={t('show', { name: category.name })}
            aria-pressed={i === current}
            onClick={() => onPick(i)}
            className={cn('grid h-11 cursor-pointer place-items-center px-[9px]', FOCUS)}
          >
            <span
              className={cn(
                'block h-1.5 rounded-full transition-all duration-500',
                i === current ? 'w-8 bg-[#F3DDA6]' : 'w-1.5 bg-[#F3DDA6]/35',
              )}
            />
          </button>
        ))}
      </div>
      <RoundButton label={t('nextCategory')} onClick={() => onStep(1)}>
        <ArrowRight className="size-5" strokeWidth={1.5} />
      </RoundButton>
    </div>
  );
}
