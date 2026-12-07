import { Types } from 'mongoose';
import { SOCKET_EVENTS, type NotificationCounts, type NotificationDTO, type NotificationType, type Permission } from '@jan/shared';
import { logger } from '../../lib/logger';
import { Notification, type INotification } from '../../models/engagement';
import { Role, User } from '../../models/user';
import { realtime } from '../realtime/emitter';

export interface NotificationEvent {
  type: NotificationType;
  title: string;
  message: string;
  link?: string | null;
  /** Stable identifier of the business event, e.g. `order_placed:<orderId>`. */
  dedupeKey: string;
  meta?: Record<string, string>;
}

export function toNotificationDTO(n: Pick<INotification, '_id' | 'type' | 'title' | 'message' | 'link' | 'readAt' | 'starred' | 'createdAt'>): NotificationDTO {
  return {
    id: n._id.toString(),
    type: n.type,
    title: n.title,
    message: n.message,
    link: n.link,
    read: n.readAt != null,
    starred: n.starred,
    createdAt: n.createdAt.toISOString(),
  };
}

export async function getCounts(recipientId: string | Types.ObjectId): Promise<NotificationCounts> {
  const id = new Types.ObjectId(recipientId.toString());
  const [row] = await Notification.aggregate<NotificationCounts>([
    { $match: { recipientId: id, deletedAt: null } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        unread: { $sum: { $cond: [{ $eq: ['$readAt', null] }, 1, 0] } },
        starred: { $sum: { $cond: ['$starred', 1, 0] } },
      },
    },
    { $project: { _id: 0, total: 1, unread: 1, starred: 1, read: { $subtract: ['$total', '$unread'] } } },
  ]);
  return row ?? { total: 0, unread: 0, read: 0, starred: 0 };
}

export async function pushCounts(recipientId: string): Promise<void> {
  realtime.toUser(recipientId, SOCKET_EVENTS.notificationCounts, await getCounts(recipientId));
}

/** Idempotent: the same dedupeKey for the same recipient is stored at most once. */
export async function notifyUser(
  recipientId: string | Types.ObjectId,
  audience: 'customer' | 'admin',
  event: NotificationEvent,
  campaignId: Types.ObjectId | null = null,
): Promise<void> {
  try {
    const result = await Notification.updateOne(
      { recipientId, dedupeKey: event.dedupeKey },
      {
        $setOnInsert: {
          recipientId,
          audience,
          type: event.type,
          title: event.title,
          message: event.message,
          link: event.link ?? null,
          dedupeKey: event.dedupeKey,
          campaignId,
          meta: event.meta ?? {},
          readAt: null,
          starred: false,
          deletedAt: null,
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );
    if (result.upsertedId) {
      const doc = await Notification.findById(result.upsertedId).lean<INotification>();
      const id = recipientId.toString();
      if (doc) realtime.toUser(id, SOCKET_EVENTS.notificationNew, toNotificationDTO(doc));
      await pushCounts(id);
    }
  } catch (err) {
    logger.error({ err, dedupeKey: event.dedupeKey }, 'Failed to create notification');
  }
}

async function adminRecipients(permissions: Permission[]): Promise<Types.ObjectId[]> {
  const roles = await Role.find({ permissions: { $all: permissions } }).select('_id').lean();
  if (roles.length === 0) return [];
  const admins = await User.find({ kind: 'admin', status: 'active', roleId: { $in: roles.map((r) => r._id) } })
    .select('_id')
    .lean();
  return admins.map((a) => a._id);
}

/**
 * Fans an event out to every active admin who can use the notification centre *and*
 * holds the domain permission for the related data (e.g. orders.read for order events).
 */
export async function notifyAdmins(event: NotificationEvent, domainPermission?: Permission): Promise<void> {
  const required: Permission[] = ['notifications.read'];
  if (domainPermission) required.push(domainPermission);
  const recipients = await adminRecipients(required);
  await Promise.all(recipients.map((id) => notifyUser(id, 'admin', event)));
}
