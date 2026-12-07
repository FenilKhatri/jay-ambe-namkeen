import type { Request } from 'express';
import { Types } from 'mongoose';
import type { Permission } from '@jan/shared';
import { env } from '../../config/env';
import { randomToken, sha256 } from '../../lib/crypto';
import { AppError } from '../../lib/errors';
import { clientIp, userAgent } from '../../lib/http';
import { logger } from '../../lib/logger';
import { signAccessToken } from '../../lib/tokens';
import { Role, Session, User, type ISession, type IUser } from '../../models/user';
import type { AuthContext } from '../../types/express';
import { realtime } from '../realtime/emitter';
import { recordAudit } from '../audit/audit.service';

const MAX_ROTATED_HASHES = 20;

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
}

export async function createSession(user: Pick<IUser, '_id'>, req: Request, mfaVerified: boolean): Promise<IssuedTokens> {
  const secret = randomToken(32);
  const session = await Session.create({
    userId: user._id,
    tokenHash: sha256(secret),
    mfaVerified,
    userAgent: userAgent(req),
    ip: clientIp(req),
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 3600 * 1000),
  });
  const sessionId = session._id.toString();
  return { accessToken: signAccessToken(user._id.toString(), sessionId), refreshToken: `${sessionId}.${secret}`, sessionId };
}

function parseRefreshToken(token: string | undefined): { sessionId: string; secret: string } | null {
  if (!token) return null;
  const [sessionId, secret] = token.split('.');
  if (!sessionId || !secret || !Types.ObjectId.isValid(sessionId) || secret.length < 32) return null;
  return { sessionId, secret };
}

/**
 * Refresh-token rotation with reuse detection. A token that was already rotated being
 * presented again means it leaked: the whole session is revoked immediately.
 */
export async function rotateSession(token: string | undefined, req: Request): Promise<IssuedTokens> {
  const parsed = parseRefreshToken(token);
  if (!parsed) throw new AppError('UNAUTHENTICATED', 'Session expired. Please sign in again.');
  const hash = sha256(parsed.secret);
  const session = await Session.findById(parsed.sessionId).lean<ISession>();
  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    throw new AppError('UNAUTHENTICATED', 'Session expired. Please sign in again.');
  }

  if (session.tokenHash !== hash) {
    if (session.rotatedHashes.includes(hash)) {
      await revokeSession(session._id.toString(), 'refresh_token_reuse');
      logger.warn({ sessionId: session._id.toString(), userId: session.userId.toString() }, 'Refresh token reuse detected');
      await recordAudit(null, {
        action: 'security.refresh_token_reuse',
        targetType: 'session',
        targetId: session._id.toString(),
        summary: 'Refresh token reuse detected; session revoked',
        metadata: { userId: session.userId.toString() },
        req,
      });
    }
    throw new AppError('UNAUTHENTICATED', 'Session expired. Please sign in again.');
  }

  const user = await User.findById(session.userId).lean<IUser>();
  if (!user || user.status !== 'active') {
    await revokeSession(session._id.toString(), 'account_inactive');
    throw new AppError('ACCOUNT_SUSPENDED', 'This account is not active');
  }

  const nextSecret = randomToken(32);
  // Conditional update: two concurrent refreshes with the same token cannot both succeed.
  const updated = await Session.findOneAndUpdate(
    { _id: session._id, tokenHash: hash, revokedAt: null },
    {
      $set: { tokenHash: sha256(nextSecret), lastUsedAt: new Date(), ip: clientIp(req), userAgent: userAgent(req) },
      $push: { rotatedHashes: { $each: [hash], $slice: -MAX_ROTATED_HASHES } },
    },
    { returnDocument: 'after' },
  ).lean<ISession>();
  if (!updated) throw new AppError('UNAUTHENTICATED', 'Session expired. Please sign in again.');

  const sessionId = updated._id.toString();
  return { accessToken: signAccessToken(user._id.toString(), sessionId), refreshToken: `${sessionId}.${nextSecret}`, sessionId };
}

export async function revokeSession(sessionId: string, reason: string): Promise<void> {
  await Session.updateOne({ _id: sessionId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: reason } });
  realtime.disconnectSession(sessionId);
}

export async function revokeAllUserSessions(userId: string | Types.ObjectId, reason: string, exceptSessionId?: string): Promise<void> {
  const filter: Record<string, unknown> = { userId, revokedAt: null };
  if (exceptSessionId) filter._id = { $ne: new Types.ObjectId(exceptSessionId) };
  const sessions = await Session.find(filter).select('_id').lean<{ _id: Types.ObjectId }[]>();
  if (sessions.length === 0) return;
  await Session.updateMany({ _id: { $in: sessions.map((s) => s._id) } }, { $set: { revokedAt: new Date(), revokedReason: reason } });
  for (const s of sessions) realtime.disconnectSession(s._id.toString());
}

export async function resolvePermissions(user: Pick<IUser, 'kind' | 'roleId'>): Promise<{ permissions: Set<Permission>; roleName: string | null }> {
  if (user.kind !== 'admin' || !user.roleId) return { permissions: new Set(), roleName: null };
  const role = await Role.findById(user.roleId).lean();
  if (!role) return { permissions: new Set(), roleName: null };
  return { permissions: new Set(role.permissions), roleName: role.name };
}

/**
 * Loads the identity behind an access token. Session revocation and account suspension
 * take effect on the very next request, not when the access token expires.
 */
export async function loadAuthContext(userId: string, sessionId: string): Promise<AuthContext | null> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(sessionId)) return null;
  const [session, user] = await Promise.all([
    Session.findOne({ _id: sessionId, userId, revokedAt: null, expiresAt: { $gt: new Date() } }).lean<ISession>(),
    User.findById(userId).lean<IUser>(),
  ]);
  if (!session || !user || user.status !== 'active') return null;
  const { permissions, roleName } = await resolvePermissions(user);
  return { user, session, permissions, roleName };
}
