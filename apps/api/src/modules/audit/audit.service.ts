import type { Request } from 'express';
import { clientIp, userAgent } from '../../lib/http';
import { logger } from '../../lib/logger';
import { AuditLog } from '../../models/engagement';
import type { IUser } from '../../models/user';

export type AuditActor = { user: Pick<IUser, '_id' | 'name' | 'email'> } | null;

export interface AuditEntry {
  action: string;
  targetType: string;
  targetId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  req?: Request;
}

/** Appends an audit record. Failures are logged but never break the business operation. */
export async function recordAudit(actor: AuditActor, entry: AuditEntry): Promise<void> {
  try {
    await AuditLog.create({
      actorId: actor?.user._id ?? null,
      actorName: actor?.user.name ?? 'System',
      actorEmail: actor?.user.email ?? null,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId ?? null,
      summary: entry.summary,
      metadata: entry.metadata ?? {},
      ip: entry.req ? clientIp(entry.req) : null,
      userAgent: entry.req ? userAgent(entry.req) : null,
    });
  } catch (err) {
    logger.error({ err, action: entry.action }, 'Failed to write audit log');
  }
}
