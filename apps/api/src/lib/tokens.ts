import jwt from 'jsonwebtoken';
import { env } from '../config/env';

const ISSUER = 'jan-api';

type TokenAudience = 'jan-web' | 'jan-socket' | 'jan-mfa';

interface BaseClaims {
  sub: string;
  sid: string;
}

export interface MfaClaims {
  sub: string;
  purpose: 'verify' | 'setup';
}

function sign(payload: object, audience: TokenAudience, expiresInSeconds: number): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    issuer: ISSUER,
    audience,
    expiresIn: expiresInSeconds,
  });
}

export type VerifyResult<T> = { ok: true; claims: T } | { ok: false; reason: 'expired' | 'invalid' };

function verify<T>(token: string, audience: TokenAudience): VerifyResult<T> {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience,
    });
    if (typeof decoded === 'string') return { ok: false, reason: 'invalid' };
    return { ok: true, claims: decoded as T };
  } catch (err) {
    return { ok: false, reason: err instanceof jwt.TokenExpiredError ? 'expired' : 'invalid' };
  }
}

export const signAccessToken = (userId: string, sessionId: string) =>
  sign({ sub: userId, sid: sessionId }, 'jan-web', env.ACCESS_TOKEN_TTL_SECONDS);
export const verifyAccessToken = (token: string) => verify<BaseClaims>(token, 'jan-web');

/** Short-lived ticket exchanged for a Socket.IO connection. */
export const signSocketTicket = (userId: string, sessionId: string) =>
  sign({ sub: userId, sid: sessionId }, 'jan-socket', 60);
export const verifySocketTicket = (token: string) => verify<BaseClaims>(token, 'jan-socket');

export const signMfaToken = (userId: string, purpose: MfaClaims['purpose']) =>
  sign({ sub: userId, purpose }, 'jan-mfa', 300);
export const verifyMfaToken = (token: string) => verify<MfaClaims>(token, 'jan-mfa');
