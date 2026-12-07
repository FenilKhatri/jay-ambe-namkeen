import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { z } from 'zod';
import { objectIdSchema, SOCKET_EVENTS } from '@jan/shared';
import { env } from '../../config/env';
import { logger } from '../../lib/logger';
import { verifySocketTicket } from '../../lib/tokens';
import { SupportTicket } from '../../models/engagement';
import { loadAuthContext } from '../auth/session.service';
import type { AuthContext } from '../../types/express';
import { realtime, rooms } from './emitter';

interface SocketData {
  userId: string;
  sessionId: string;
  kind: 'customer' | 'admin';
  canReadSupport: boolean;
  tokens: number;
  lastRefill: number;
}

const ticketPayload = z.strictObject({ ticketId: objectIdSchema });
const RATE_CAPACITY = 20;
const RATE_REFILL_PER_SEC = 2;
const REAUTH_INTERVAL_MS = 60_000;

function allowEvent(data: SocketData): boolean {
  const now = Date.now();
  data.tokens = Math.min(RATE_CAPACITY, data.tokens + ((now - data.lastRefill) / 1000) * RATE_REFILL_PER_SEC);
  data.lastRefill = now;
  if (data.tokens < 1) return false;
  data.tokens -= 1;
  return true;
}

function requiresMfa(ctx: AuthContext): boolean {
  return ctx.user.kind === 'admin' && (env.adminMfaRequired || ctx.user.mfaEnabled) && !ctx.session.mfaVerified;
}

/**
 * Socket.IO is authenticated with a short-lived ticket (fetched over the cookie-authenticated
 * API). Rooms are derived from the server-side identity; clients can never name a room.
 */
export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: env.origins, credentials: true },
    maxHttpBufferSize: 16 * 1024,
    connectionStateRecovery: { maxDisconnectionDuration: 60_000, skipMiddlewares: false },
  });

  io.use(async (socket, next) => {
    try {
      const raw: unknown = socket.handshake.auth?.ticket;
      if (typeof raw !== 'string' || raw.length > 2048) return next(new Error('unauthorized'));
      const verified = verifySocketTicket(raw);
      if (!verified.ok) return next(new Error('unauthorized'));
      const ctx = await loadAuthContext(verified.claims.sub, verified.claims.sid);
      if (!ctx || requiresMfa(ctx)) return next(new Error('unauthorized'));
      const data: SocketData = {
        userId: ctx.user._id.toString(),
        sessionId: ctx.session._id.toString(),
        kind: ctx.user.kind,
        canReadSupport: ctx.permissions.has('support.read'),
        tokens: RATE_CAPACITY,
        lastRefill: Date.now(),
      };
      socket.data = data;
      await socket.join([rooms.user(data.userId), rooms.session(data.sessionId), ...[...ctx.permissions].map(rooms.permission)]);
      next();
    } catch (err) {
      logger.warn({ err }, 'Socket authentication failed');
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const data = socket.data as SocketData;

    socket.on(SOCKET_EVENTS.ticketJoin, async (payload: unknown, ack?: (res: { ok: boolean }) => void) => {
      const reply = typeof ack === 'function' ? ack : () => undefined;
      if (!allowEvent(data)) return reply({ ok: false });
      const parsed = ticketPayload.safeParse(payload);
      if (!parsed.success) return reply({ ok: false });
      const { ticketId } = parsed.data;
      // Ownership check: customers may only join their own conversations.
      const allowed =
        data.kind === 'admin' ? data.canReadSupport && Boolean(await SupportTicket.exists({ _id: ticketId })) : Boolean(await SupportTicket.exists({ _id: ticketId, customerId: data.userId }));
      if (!allowed) return reply({ ok: false });
      await socket.join(rooms.ticket(ticketId));
      reply({ ok: true });
    });

    socket.on(SOCKET_EVENTS.ticketLeave, async (payload: unknown) => {
      if (!allowEvent(data)) return;
      const parsed = ticketPayload.safeParse(payload);
      if (parsed.success) await socket.leave(rooms.ticket(parsed.data.ticketId));
    });
  });

  // Periodically re-validate every connection so revoked sessions / suspended users are dropped.
  const timer = setInterval(async () => {
    const sockets = await io.fetchSockets();
    for (const s of sockets) {
      const d = s.data as SocketData | undefined;
      if (!d) continue;
      const ctx = await loadAuthContext(d.userId, d.sessionId).catch(() => null);
      if (!ctx) s.disconnect(true);
    }
  }, REAUTH_INTERVAL_MS);
  timer.unref();

  realtime.attach(io);
  return io;
}
