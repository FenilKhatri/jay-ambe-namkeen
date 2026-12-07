import type { Server } from 'socket.io';
import type { Permission } from '@jan/shared';

/**
 * Thin façade over Socket.IO so services can signal state changes without depending on
 * the transport. Events are signals only: the data is always persisted in MongoDB first.
 */
let io: Server | null = null;

export const rooms = {
  user: (id: string) => `user:${id}`,
  session: (id: string) => `session:${id}`,
  permission: (p: Permission) => `perm:${p}`,
  ticket: (id: string) => `ticket:${id}`,
};

export const realtime = {
  attach(server: Server) {
    io = server;
  },
  toUser(userId: string, event: string, payload: unknown) {
    io?.to(rooms.user(userId)).emit(event, payload);
  },
  toUsers(userIds: string[], event: string, payload: unknown) {
    if (!io || userIds.length === 0) return;
    io.to(userIds.map(rooms.user)).emit(event, payload);
  },
  toPermission(permission: Permission, event: string, payload: unknown) {
    io?.to(rooms.permission(permission)).emit(event, payload);
  },
  toTicket(ticketId: string, event: string, payload: unknown) {
    io?.to(rooms.ticket(ticketId)).emit(event, payload);
  },
  disconnectSession(sessionId: string) {
    io?.in(rooms.session(sessionId)).disconnectSockets(true);
  },
  disconnectUser(userId: string) {
    io?.in(rooms.user(userId)).disconnectSockets(true);
  },
};
