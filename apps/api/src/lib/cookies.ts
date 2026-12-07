import type { CookieOptions, Response } from 'express';
import { env } from '../config/env';

export const COOKIE = {
  access: 'jan_at',
  refresh: 'jan_rt',
  /** Non-sensitive hint used by the storefront proxy for UX redirects only. */
  sessionHint: 'jan_session',
  csrf: 'jan_csrf',
  oauth: 'jan_oauth',
  mfa: 'jan_mfa',
} as const;

const base: CookieOptions = { secure: env.cookieSecure, path: '/' };

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie(COOKIE.access, accessToken, {
    ...base,
    httpOnly: true,
    sameSite: 'strict',
    // Outlive the JWT so an expired token still reaches the API, which answers TOKEN_EXPIRED and the client
    // refreshes. A cookie that vanished with the JWT read as "signed out" and logged everyone out after 15 min.
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 3600 * 1000,
  });
  res.cookie(COOKIE.refresh, refreshToken, {
    ...base,
    httpOnly: true,
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 3600 * 1000,
  });
  res.cookie(COOKIE.sessionHint, '1', {
    ...base,
    httpOnly: true,
    sameSite: 'lax',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 3600 * 1000,
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(COOKIE.access, { ...base, httpOnly: true, sameSite: 'strict' });
  res.clearCookie(COOKIE.refresh, {
    ...base,
    httpOnly: true,
    sameSite: 'strict',
    path: '/api/auth',
  });
  res.clearCookie(COOKIE.sessionHint, { ...base, httpOnly: true, sameSite: 'lax' });
  res.clearCookie(COOKIE.mfa, { ...base, httpOnly: true, sameSite: 'strict', path: '/api/auth' });
}

export function setShortCookie(
  res: Response,
  name: string,
  value: string,
  maxAgeSeconds: number,
  options: CookieOptions = {},
): void {
  res.cookie(name, value, {
    ...base,
    httpOnly: true,
    sameSite: 'lax',
    maxAge: maxAgeSeconds * 1000,
    ...options,
  });
}

export function clearCookie(res: Response, name: string, options: CookieOptions = {}): void {
  res.clearCookie(name, { ...base, httpOnly: true, sameSite: 'lax', ...options });
}
