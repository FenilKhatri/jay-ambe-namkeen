import type { NextFunction, Request, Response } from 'express';
import type { Permission } from '@jan/shared';
import { env } from '../config/env';
import { COOKIE } from '../lib/cookies';
import { AppError, forbidden } from '../lib/errors';
import { verifyAccessToken } from '../lib/tokens';
import { loadAuthContext } from '../modules/auth/session.service';
import type { AuthContext } from '../types/express';

/** Attaches `req.auth` when a valid access token is present. Never throws for anonymous users. */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[COOKIE.access] as string | undefined;
  if (!token) return next();
  const result = verifyAccessToken(token);
  if (!result.ok) {
    req.authError = result.reason;
    return next();
  }
  const ctx = await loadAuthContext(result.claims.sub, result.claims.sid);
  if (ctx) req.auth = ctx;
  else req.authError = 'invalid';
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (req.auth) return next();
  // No access cookie but a refresh cookie (sent only to /api/auth/*) still means "refresh", not "signed out".
  if (
    req.authError === 'expired' ||
    (!req.cookies?.[COOKIE.access] && req.cookies?.[COOKIE.refresh])
  )
    return next(new AppError('TOKEN_EXPIRED', 'Session expired'));
  next(new AppError('UNAUTHENTICATED', 'Please sign in to continue'));
}

export function requireCustomer(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, (err?: unknown) => {
    if (err) return next(err);
    if (req.auth?.user.kind !== 'customer')
      return next(forbidden('This action is available to customer accounts only'));
    next();
  });
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, (err?: unknown) => {
    if (err) return next(err);
    const auth = req.auth;
    if (auth?.user.kind !== 'admin') return next(forbidden());
    if ((env.adminMfaRequired || auth.user.mfaEnabled) && !auth.session.mfaVerified) {
      return next(new AppError('MFA_REQUIRED', 'Multi-factor verification required'));
    }
    next();
  });
}

/** Must be mounted after `requireAdmin`. Requires *all* listed permissions. */
export function requirePermission(...permissions: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const granted = req.auth?.permissions;
    if (!granted || !permissions.every((p) => granted.has(p))) return next(forbidden());
    next();
  };
}

export function getAuth(req: Request): AuthContext {
  if (!req.auth) throw new AppError('UNAUTHENTICATED', 'Please sign in to continue');
  return req.auth;
}

export function hasPermission(req: Request, permission: Permission): boolean {
  return req.auth?.permissions.has(permission) ?? false;
}
