import { createHash } from 'node:crypto';
import type { Request } from 'express';
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';
import { env } from '../../config/env';
import { randomToken, safeEqual, signPayload, verifyPayload } from '../../lib/crypto';
import { AppError } from '../../lib/errors';
import { User, type IUser } from '../../models/user';
import { recordAudit } from '../audit/audit.service';
import { notifyAdmins } from '../notifications/notification.service';
import { createSession, revokeAllUserSessions, type IssuedTokens } from './session.service';

export interface OAuthState {
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
  exp: number;
}

const STATE_TTL_SECONDS = 600;

function client(): OAuth2Client {
  if (!env.googleEnabled) throw new AppError('SERVICE_UNAVAILABLE', 'Google sign-in is not configured');
  return new OAuth2Client({ clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, redirectUri: env.googleRedirectUri });
}

export function sanitizeReturnTo(value: unknown): string {
  return typeof value === 'string' && /^\/(?!\/)[^\s\\]*$/.test(value) && value.length <= 500 ? value : '/';
}

export function buildGoogleAuthRequest(returnTo: string): { url: string; cookie: string; maxAge: number } {
  const verifier = randomToken(48);
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const payload: OAuthState = {
    state: randomToken(24),
    nonce: randomToken(24),
    verifier,
    returnTo,
    exp: Date.now() + STATE_TTL_SECONDS * 1000,
  };
  const url = client().generateAuthUrl({
    scope: ['openid', 'email', 'profile'],
    state: payload.state,
    nonce: payload.nonce,
    code_challenge: challenge,
    code_challenge_method: CodeChallengeMethod.S256,
    prompt: 'select_account',
    access_type: 'online',
  });
  return { url, cookie: signPayload(env.OAUTH_STATE_SECRET, payload), maxAge: STATE_TTL_SECONDS };
}

export function readOAuthState(cookie: string | undefined, state: unknown): OAuthState {
  const stored = verifyPayload<OAuthState>(env.OAUTH_STATE_SECRET, cookie);
  if (!stored || stored.exp < Date.now() || typeof state !== 'string' || !safeEqual(stored.state, state)) {
    throw new AppError('BAD_REQUEST', 'Google sign-in could not be verified. Please try again.');
  }
  return stored;
}

/**
 * Exchanges the authorization code and validates the ID token's signature, issuer,
 * audience, expiry (via google-auth-library) and our nonce. Only verified emails are used.
 */
export async function completeGoogleLogin(code: string, stored: OAuthState, req: Request): Promise<{ user: IUser; tokens: IssuedTokens }> {
  const oauth = client();
  const { tokens } = await oauth.getToken({ code, codeVerifier: stored.verifier });
  if (!tokens.id_token) throw new AppError('BAD_REQUEST', 'Google did not return an identity token');
  const ticket = await oauth.verifyIdToken({ idToken: tokens.id_token, audience: env.GOOGLE_CLIENT_ID });
  const claims = ticket.getPayload();
  if (!claims || !claims.sub || !claims.email) throw new AppError('BAD_REQUEST', 'Google sign-in failed');
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss)) throw new AppError('BAD_REQUEST', 'Invalid token issuer');
  if (!claims.nonce || !safeEqual(claims.nonce, stored.nonce)) throw new AppError('BAD_REQUEST', 'Google sign-in could not be verified');
  if (!claims.email_verified) throw new AppError('FORBIDDEN', 'Your Google email address is not verified');

  const email = claims.email.toLowerCase();
  let user = await User.findOne({ googleId: claims.sub }).lean<IUser>();

  if (!user) {
    const existing = await User.findOne({ email }).lean<IUser>();
    if (existing) {
      if (existing.kind === 'admin') throw new AppError('FORBIDDEN', 'Admin accounts must sign in with email, password and MFA');
      if (existing.emailVerified) {
        // Both sides have proven control of the mailbox: safe to link.
        await User.updateOne({ _id: existing._id }, { $set: { googleId: claims.sub, avatarUrl: existing.avatarUrl ?? claims.picture ?? null } });
      } else {
        // Unverified local account with this email: whoever created it never proved ownership.
        // The verified Google owner claims it, any unverified password is discarded, and
        // existing sessions are revoked (defeats pre-account-takeover).
        await User.updateOne(
          { _id: existing._id },
          { $set: { googleId: claims.sub, emailVerified: true, passwordHash: null, avatarUrl: claims.picture ?? null } },
        );
        await revokeAllUserSessions(existing._id, 'claimed_by_verified_google_identity');
        await recordAudit(null, { action: 'security.account_claimed_google', targetType: 'user', targetId: existing._id.toString(), summary: 'Unverified account claimed by verified Google identity', req });
      }
      user = await User.findById(existing._id).lean<IUser>();
    } else {
      const created = await User.create({
        kind: 'customer',
        name: claims.name?.slice(0, 80) || email.split('@')[0],
        email,
        emailVerified: true,
        googleId: claims.sub,
        avatarUrl: claims.picture ?? null,
      });
      user = created.toObject<IUser>();
      await notifyAdmins(
        {
          type: 'customer_registered',
          title: 'New customer registered',
          message: `${user.name} (${user.email}) joined with Google.`,
          link: `/admin/customers/${user._id.toString()}`,
          dedupeKey: `customer_registered:${user._id.toString()}`,
        },
        'customers.read',
      );
    }
  }
  if (!user) throw new AppError('INTERNAL_ERROR', 'Sign-in failed');
  if (user.kind === 'admin') throw new AppError('FORBIDDEN', 'Admin accounts must sign in with email, password and MFA');
  if (user.status !== 'active') throw new AppError('ACCOUNT_SUSPENDED', 'This account has been suspended');

  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  return { user, tokens: await createSession(user, req, false) };
}
