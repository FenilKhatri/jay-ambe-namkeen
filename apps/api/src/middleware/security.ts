import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { COOKIE } from '../lib/cookies';
import { hmac, randomToken, safeEqual } from '../lib/crypto';
import { AppError } from '../lib/errors';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Rejects request bodies containing MongoDB operator keys (`$where`, `$gt`, …) or dotted
 * paths, closing the NoSQL-injection vector before any validation or query code runs.
 */
export function rejectMongoOperators(req: Request, _res: Response, next: NextFunction): void {
  const visit = (value: unknown, depth: number): boolean => {
    if (depth > 20) return false;
    if (Array.isArray(value)) return value.every((v) => visit(v, depth + 1));
    if (value && typeof value === 'object') {
      for (const [key, v] of Object.entries(value)) {
        if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') return false;
        if (!visit(v, depth + 1)) return false;
      }
    }
    return true;
  };
  const queryOk = Object.entries(req.query).every(([k, v]) => !k.startsWith('$') && (typeof v === 'string' || Array.isArray(v)));
  if (!visit(req.body, 0) || !queryOk) {
    next(new AppError('BAD_REQUEST', 'Request contains invalid characters'));
    return;
  }
  next();
}

export function issueCsrfToken(): string {
  const nonce = randomToken(18);
  return `${nonce}.${hmac(env.CSRF_SECRET, nonce)}`;
}

function isValidCsrfToken(token: string): boolean {
  const [nonce, sig] = token.split('.');
  return Boolean(nonce && sig && safeEqual(sig, hmac(env.CSRF_SECRET, nonce)));
}

export function setCsrfCookie(res: Response, token: string): void {
  // Readable by first-party JS so it can be echoed in the X-CSRF-Token header (double submit).
  res.cookie(COOKIE.csrf, token, { secure: env.cookieSecure, sameSite: 'strict', httpOnly: false, path: '/' });
}

/**
 * CSRF defence for cookie-authenticated mutations:
 *  1. The Origin (or Referer) must exactly match an allow-listed origin when present.
 *  2. Fetch metadata must not indicate a cross-site request.
 *  3. Signed double-submit token: header must equal the cookie and carry a valid HMAC.
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin') ?? (req.get('referer') ? safeOrigin(req.get('referer')) : null);
  if (origin && !env.origins.includes(origin)) {
    return next(new AppError('CSRF_INVALID', 'Request origin is not allowed'));
  }
  if (req.get('sec-fetch-site') === 'cross-site') {
    return next(new AppError('CSRF_INVALID', 'Cross-site requests are not allowed'));
  }
  const header = req.get('x-csrf-token');
  const cookie = req.cookies?.[COOKIE.csrf] as string | undefined;
  if (!header || !cookie || !safeEqual(header, cookie) || !isValidCsrfToken(header)) {
    return next(new AppError('CSRF_INVALID', 'Your session security token is missing or expired. Please retry.'));
  }
  next();
}

function safeOrigin(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/** Private responses must never be stored by shared caches. */
export function noStore(_req: Request, res: Response, next: NextFunction): void {
  res.set('Cache-Control', 'private, no-store');
  next();
}
