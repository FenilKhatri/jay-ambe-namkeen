'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PageHeader } from '@/components/admin/kit';
import { ToggleChip } from '@/components/ui/choice';
import { Feedback } from './_components/feedback';
import { Reviews } from './_components/reviews';

export default function AdminReviewsPage() {
  const t = useTranslations('app.admin.panel.reviews.page');
  const [tab, setTab] = useState<'reviews' | 'feedback'>('reviews');
  return (
    <>
      <PageHeader title={t('reviews')} accent="feedback" description={t('approveProductReviewsBeforeThey')} />
      <div className="mb-5 flex gap-2">
        <ToggleChip pressed={tab === 'reviews'} onClick={() => setTab('reviews')}>
          {t('productReviews')}</ToggleChip>
        <ToggleChip pressed={tab === 'feedback'} onClick={() => setTab('feedback')}>
          {t('orderFeedback')}</ToggleChip>
      </div>
      {tab === 'reviews' ? <Reviews /> : <Feedback />}
    </>
  );
}
