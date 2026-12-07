'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SessionUser } from '@jan/shared';
import { api, ApiError } from '@/lib/api/client';

type Status = 'loading' | 'authenticated' | 'anonymous';

interface SessionApi {
  user: SessionUser | null;
  status: Status;
  setUser: (user: SessionUser | null) => void;
  reload: () => Promise<SessionUser | null>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionApi | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<Status>('loading');

  const setUser = useCallback((next: SessionUser | null) => {
    setUserState(next);
    setStatus(next ? 'authenticated' : 'anonymous');
  }, []);

  const reload = useCallback(async () => {
    // Only a real 401/403 means signed out. A network blip or API restart (5xx) is retried,
    // otherwise every deploy would bounce signed-in staff and customers to the login page.
    for (let attempt = 0; ; attempt++) {
      try {
        const { user: me } = await api<{ user: SessionUser }>('/auth/me');
        setUser(me);
        return me;
      } catch (err) {
        const authFailure = err instanceof ApiError && (err.status === 401 || err.status === 403);
        if (authFailure || attempt >= 4) {
          setUser(null);
          return null;
        }
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      }
    }
  }, [setUser]);

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, [setUser]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch on mount; state is set after the await, not synchronously
    void reload();
  }, [reload]);

  return (
    <SessionContext.Provider value={{ user, status, setUser, reload, logout }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionApi {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
