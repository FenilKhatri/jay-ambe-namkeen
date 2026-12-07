'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';
import { SOCKET_EVENTS, type NotificationCounts, type NotificationDTO } from '@jan/shared';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api/client';
import { useSession } from './session-provider';

type Handler = (payload: unknown) => void;

interface RealtimeApi {
  connected: boolean;
  counts: NotificationCounts;
  setCounts: (c: NotificationCounts) => void;
  subscribe: (event: string, handler: Handler) => () => void;
  emitWithAck: (event: string, payload: unknown) => Promise<{ ok: boolean }>;
}

const EMPTY: NotificationCounts = { total: 0, unread: 0, read: 0, starred: 0 };
const RealtimeContext = createContext<RealtimeApi | null>(null);

/**
 * One authenticated Socket.IO connection per signed-in tab. The handshake uses a short-lived
 * ticket fetched over the cookie-authenticated API, refreshed on every (re)connect.
 * Socket events only signal changes; the source of truth is always re-read from the API.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const { toast } = useToast();
  const [connected, setConnected] = useState(false);
  const [counts, setCounts] = useState<NotificationCounts>(EMPTY);
  const socketRef = useRef<Socket | null>(null);
  const handlers = useRef(new Map<string, Set<Handler>>());
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let disposed = false;
    api<NotificationCounts>('/notifications/counts').then((c) => !disposed && setCounts(c)).catch(() => undefined);

    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? '', {
      transports: ['websocket', 'polling'],
      auth: (cb) => {
        api<{ ticket: string }>('/auth/socket-ticket')
          .then(({ ticket }) => cb({ ticket }))
          .catch(() => cb({ ticket: '' }));
      },
    });
    socketRef.current = socket;
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on(SOCKET_EVENTS.notificationCounts, (c: NotificationCounts) => setCounts(c));
    socket.on(SOCKET_EVENTS.notificationNew, (n: NotificationDTO) => {
      toast({ tone: 'info', title: n.title, description: n.message });
    });
    socket.onAny((event: string, payload: unknown) => {
      handlers.current.get(event)?.forEach((h) => h(payload));
    });
    return () => {
      disposed = true;
      socket.close();
      socketRef.current = null;
      setConnected(false);
      // Clear on sign-out/switch so the next user never sees the previous user's counts.
      setCounts(EMPTY);
    };
  }, [userId, toast]);

  const subscribe = useCallback((event: string, handler: Handler) => {
    const set = handlers.current.get(event) ?? new Set<Handler>();
    set.add(handler);
    handlers.current.set(event, set);
    return () => {
      set.delete(handler);
    };
  }, []);

  const emitWithAck = useCallback(async (event: string, payload: unknown) => {
    const socket = socketRef.current;
    if (!socket?.connected) return { ok: false };
    return (await socket.timeout(5000).emitWithAck(event, payload).catch(() => ({ ok: false }))) as { ok: boolean };
  }, []);

  return <RealtimeContext.Provider value={{ connected, counts, setCounts, subscribe, emitWithAck }}>{children}</RealtimeContext.Provider>;
}

export function useRealtime(): RealtimeApi {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error('useRealtime must be used inside RealtimeProvider');
  return ctx;
}

/** Subscribes to a socket event for the lifetime of the component. */
export function useSocketEvent(event: string, handler: Handler): void {
  const { subscribe } = useRealtime();
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => subscribe(event, (p) => ref.current(p)), [event, subscribe]);
}
