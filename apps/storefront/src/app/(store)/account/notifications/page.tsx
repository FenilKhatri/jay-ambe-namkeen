import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import type { NotificationType } from '@jan/shared';
import { NotificationCenter } from '@/components/notifications/notification-center';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('notifications') };
}

const CUSTOMER_TYPES: NotificationType[] = ['order_status', 'payment_received', 'return_status', 'replacement_status', 'support_reply', 'review_update', 'announcement', 'promotion'];

export default function NotificationsPage() {
  const t = useTranslations('app.store.account.notifications.page');
  return (
    <div>
      <h1 className="mb-8 text-4xl md:text-5xl">
        <em className="text-gold-deep">{t('notifications')}</em>
      </h1>
      <NotificationCenter types={CUSTOMER_TYPES} />
    </div>
  );
}
