'use client';

import type { ApiErrorBody, ErrorCode } from '@jan/shared';

/**
 * Browser API client. Auth lives in HttpOnly cookies (never readable here); the only
 * value JS reads is the CSRF double-submit token. Expired access tokens are refreshed
 * once (serialised across tabs with the Web Locks API) and the request retried.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

const CSRF_COOKIE = 'jan_csrf';

function readCookie(name: string): string | null {
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

let csrfPromise: Promise<string> | null = null;
async function csrfToken(force = false): Promise<string> {
  const existing = readCookie(CSRF_COOKIE);
  if (existing && !force) return existing;
  csrfPromise ??= fetch('/api/auth/csrf', { credentials: 'same-origin' })
    .then((r) => r.json() as Promise<{ csrfToken: string }>)
    .then((b) => b.csrfToken)
    .finally(() => {
      csrfPromise = null;
    });
  return csrfPromise;
}

let refreshPromise: Promise<boolean> | null = null;
export function refreshSession(): Promise<boolean> {
  const run = async (): Promise<boolean> => {
    const token = await csrfToken();
    const res = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'same-origin', headers: { 'x-csrf-token': token } });
    return res.ok;
  };
  // Serialise refreshes across tabs so a rotated refresh token is never replayed.
  const locked = async (): Promise<boolean> => (typeof navigator !== 'undefined' && 'locks' in navigator ? await navigator.locks.request('jan-auth-refresh', run) : run());
  const pending = refreshPromise ?? locked().finally(() => {
    refreshPromise = null;
  });
  refreshPromise = pending;
  return pending;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
}

async function toError(res: Response): Promise<ApiError> {
  let body: Partial<ApiErrorBody> = {};
  try {
    body = (await res.json()) as ApiErrorBody;
  } catch {
    /* non-JSON error */
  }
  return new ApiError(res.status, body.error?.code ?? 'INTERNAL_ERROR', body.error?.message ?? 'Something went wrong. Please try again.', body.error?.fields ?? {});
}

export async function api<T>(path: string, opts: RequestOptions = {}, attempt = 0): Promise<T> {
  const method = opts.method ?? 'GET';
  const headers: Record<string, string> = { accept: 'application/json' };
  if (method !== 'GET') headers['x-csrf-token'] = await csrfToken();
  if (opts.body !== undefined) headers['content-type'] = 'application/json';

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    credentials: 'same-origin',
    body: opts.formData ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    signal: opts.signal,
  });
  if (res.ok) return (await res.json()) as T;

  const error = await toError(res);
  if (attempt === 0 && error.code === 'TOKEN_EXPIRED' && (await refreshSession())) return api<T>(path, opts, 1);
  if (attempt === 0 && error.code === 'CSRF_INVALID') {
    await csrfToken(true);
    return api<T>(path, opts, 1);
  }
  throw error;
}

export const errorMessage = (err: unknown): string =>
  err instanceof ApiError ? err.message : err instanceof Error && err.name !== 'AbortError' ? 'Network error. Check your connection and try again.' : '';
