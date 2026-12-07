import type { Request } from 'express';
import { Types } from 'mongoose';
import { SOCKET_EVENTS, type BroadcastInput, type CampaignDTO, type PagedResult } from '@jan/shared';
import { badRequest } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { Notification, NotificationCampaign, type INotificationCampaign } from '../../models/engagement';
import { User } from '../../models/user';
import type { AuthContext } from '../../types/express';
import { recordAudit } from '../audit/audit.service';
import { realtime } from '../realtime/emitter';
import { pushCounts } from './notification.service';

const BATCH_SIZE = 500;

async function readStats(campaignIds: Types.ObjectId[]): Promise<Map<string, { read: number; total: number }>> {
  const rows = await Notification.aggregate<{ _id: Types.ObjectId; read: number; total: number }>([
    { $match: { campaignId: { $in: campaignIds } } },
    { $group: { _id: '$campaignId', total: { $sum: 1 }, read: { $sum: { $cond: [{ $ne: ['$readAt', null] }, 1, 0] } } } },
  ]);
  return new Map(rows.map((r) => [r._id.toString(), { read: r.read, total: r.total }]));
}

function toCampaignDTO(c: INotificationCampaign, stats?: { read: number; total: number }): CampaignDTO {
  const created = stats?.total ?? c.createdCount;
  const read = stats?.read ?? 0;
  return {
    id: c._id.toString(),
    title: c.title,
    message: c.message,
    category: c.category,
    link: c.link,
    audience: c.audience,
    targetedCount: c.targetedCount,
    createdCount: created,
    readCount: read,
    unreadCount: created - read,
    status: c.status,
    createdByName: c.createdByName,
    createdAt: c.createdAt.toISOString(),
  };
}

export async function listCampaigns(page: number, limit: number): Promise<PagedResult<CampaignDTO>> {
  const [rows, total] = await Promise.all([
    NotificationCampaign.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<INotificationCampaign[]>(),
    NotificationCampaign.countDocuments(),
  ]);
  const stats = await readStats(rows.map((r) => r._id));
  return { items: rows.map((r) => toCampaignDTO(r, stats.get(r._id.toString()))), page, limit, total, totalPages: Math.ceil(total / limit) };
}

async function deliver(campaign: INotificationCampaign, recipientFilter: Record<string, unknown>): Promise<void> {
  let created = 0;
  let lastId: Types.ObjectId | null = null;
  try {
    for (;;) {
      const filter: Record<string, unknown> = lastId ? { ...recipientFilter, _id: { ...(recipientFilter._id as object | undefined), $gt: lastId } } : recipientFilter;
      const batch: { _id: Types.ObjectId }[] = await User.find(filter).sort({ _id: 1 }).limit(BATCH_SIZE).select('_id').lean();
      if (batch.length === 0) break;
      lastId = batch[batch.length - 1]?._id ?? null;
      const now = new Date();
      const docs = batch.map((u) => ({
        recipientId: u._id,
        audience: 'customer',
        type: campaign.category,
        title: campaign.title,
        message: campaign.message,
        link: campaign.link,
        dedupeKey: `campaign:${campaign._id.toString()}`,
        campaignId: campaign._id,
        readAt: null,
        starred: false,
        deletedAt: null,
        meta: {},
        createdAt: now,
      }));
      try {
        const res = await Notification.insertMany(docs, { ordered: false, rawResult: true });
        created += res.insertedCount;
      } catch (err) {
        // Duplicate keys on retry are expected and harmless (idempotent fan-out).
        const inserted = (err as { insertedDocs?: unknown[] }).insertedDocs?.length ?? 0;
        created += inserted;
      }
      const ids = batch.map((u) => u._id.toString());
      realtime.toUsers(ids, SOCKET_EVENTS.notificationNew, {
        id: campaign._id.toString(),
        type: campaign.category,
        title: campaign.title,
        message: campaign.message,
        link: campaign.link,
        read: false,
        starred: false,
        createdAt: now.toISOString(),
      });
      await Promise.all(ids.map((id) => pushCounts(id)));
      if (batch.length < BATCH_SIZE) break;
    }
    await NotificationCampaign.updateOne({ _id: campaign._id }, { $set: { status: 'completed', createdCount: created, completedAt: new Date() } });
  } catch (err) {
    logger.error({ err, campaignId: campaign._id.toString() }, 'Campaign delivery failed');
    await NotificationCampaign.updateOne({ _id: campaign._id }, { $set: { status: 'failed', createdCount: created } });
  }
}

export async function createCampaign(actor: AuthContext, input: BroadcastInput, req: Request): Promise<CampaignDTO> {
  const base: Record<string, unknown> = { kind: 'customer', status: 'active' };
  const recipientFilter = input.audience === 'all' ? base : { ...base, _id: { $in: input.userIds.map((id) => new Types.ObjectId(id)) } };
  const targetedCount = await User.countDocuments(recipientFilter);
  if (targetedCount === 0) throw badRequest('No active customers match the selected recipients');

  const doc = await NotificationCampaign.create({
    title: input.title,
    message: input.message,
    category: input.category,
    link: input.link ?? null,
    audience: input.audience,
    userIds: input.audience === 'all' ? [] : input.userIds,
    targetedCount,
    createdBy: actor.user._id,
    createdByName: actor.user.name,
  });
  const campaign = doc.toObject<INotificationCampaign>();
  await recordAudit(actor, {
    action: 'notification.broadcast',
    targetType: 'campaign',
    targetId: campaign._id.toString(),
    summary: `Broadcast “${input.title}” to ${targetedCount} customer(s)`,
    metadata: { audience: input.audience, category: input.category },
    req,
  });
  // Delivered in the background in batches; status/metrics are visible on the campaign.
  void deliver(campaign, recipientFilter);
  return toCampaignDTO(campaign, { read: 0, total: 0 });
}
