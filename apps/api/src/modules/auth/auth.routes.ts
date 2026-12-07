import { Router, type Request, type Response } from 'express';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  mfaCodeSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  type LoginResult,
} from '@jan/shared';
import { env } from '../../config/env';
import { clearAuthCookies, clearCookie, COOKIE, setAuthCookies, setShortCookie } from '../../lib/cookies';
import { AppError } from '../../lib/errors';
import { parseBody } from '../../lib/http';
import { logger } from '../../lib/logger';
import { signMfaToken, signSocketTicket, verifyMfaToken } from '../../lib/tokens';
import { getAuth, requireAuth } from '../../middleware/auth';
import { authLimiter, loginLimiter, sensitiveLimiter } from '../../middleware/rate-limit';
import { issueCsrfToken, noStore, setCsrfCookie } from '../../middleware/security';
import { User, type IUser } from '../../models/user';
import {
  changePassword,
  completeMfa,
  login,
  registerCustomer,
  requestPasswordReset,
  resetPassword,
  sendVerificationEmail,
  userHasPassword,
  verifyEmail,
} from './auth.service';
import { buildGoogleAuthRequest, completeGoogleLogin, readOAuthState, sanitizeReturnTo } from './google.service';
import { resolvePermissions, revokeSession, rotateSession } from './session.service';
import { toSessionUser } from './user.mapper';

export const authRouter = Router();
authRouter.use(noStore);

async function sessionUserFor(user: IUser) {
  const { permissions, roleName } = await resolvePermissions(user);
  return toSessionUser({ user, permissions, roleName }, await userHasPassword(user._id.toString()));
}

authRouter.get('/csrf', (_req, res) => {
  const token = issueCsrfToken();
  setCsrfCookie(res, token);
  res.json({ csrfToken: token });
});

authRouter.get('/providers', (_req, res) => {
  res.json({ google: env.googleEnabled });
});

authRouter.post('/register', authLimiter, async (req, res) => {
  const input = parseBody(req, registerSchema);
  const { user, tokens } = await registerCustomer(input, req);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  const body: LoginResult = { status: 'ok', user: await sessionUserFor(user) };
  res.status(201).json(body);
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const input = parseBody(req, loginSchema);
  const outcome = await login(input, req);
  let body: LoginResult;
  if (outcome.kind === 'session') {
    setAuthCookies(res, outcome.tokens.accessToken, outcome.tokens.refreshToken);
    body = { status: 'ok', user: await sessionUserFor(outcome.user) };
  } else {
    setShortCookie(res, COOKIE.mfa, signMfaToken(outcome.user._id.toString(), outcome.purpose), 300, { sameSite: 'strict', path: '/api/auth' });
    body = outcome.purpose === 'setup'
      ? { status: 'mfa_setup_required', otpauthUrl: outcome.otpauthUrl, secret: outcome.secret }
      : { status: 'mfa_required' };
  }
  res.json(body);
});

authRouter.post('/mfa/verify', loginLimiter, async (req, res) => {
  const { code } = parseBody(req, mfaCodeSchema);
  const raw = req.cookies?.[COOKIE.mfa] as string | undefined;
  const verified = raw ? verifyMfaToken(raw) : null;
  if (!verified?.ok) throw new AppError('UNAUTHENTICATED', 'Your sign-in attempt expired. Please sign in again.');
  const { user, tokens } = await completeMfa(verified.claims.sub, verified.claims.purpose, code, req);
  clearCookie(res, COOKIE.mfa, { sameSite: 'strict', path: '/api/auth' });
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  const body: LoginResult = { status: 'ok', user: await sessionUserFor(user) };
  res.json(body);
});

authRouter.post('/refresh', authLimiter, async (req, res) => {
  try {
    const tokens = await rotateSession(req.cookies?.[COOKIE.refresh] as string | undefined, req);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    res.json({ ok: true });
  } catch (err) {
    clearAuthCookies(res);
    throw err;
  }
});

authRouter.post('/logout', async (req, res) => {
  if (req.auth) await revokeSession(req.auth.session._id.toString(), 'logout');
  else {
    const raw = req.cookies?.[COOKIE.refresh] as string | undefined;
    const sessionId = raw?.split('.')[0];
    if (sessionId && /^[a-f\d]{24}$/i.test(sessionId)) await revokeSession(sessionId, 'logout');
  }
  clearAuthCookies(res);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const auth = getAuth(req);
  res.json({ user: toSessionUser(auth, await userHasPassword(auth.user._id.toString())) });
});

authRouter.get('/socket-ticket', requireAuth, (req, res) => {
  const auth = getAuth(req);
  res.json({ ticket: signSocketTicket(auth.user._id.toString(), auth.session._id.toString()) });
});

authRouter.post('/forgot-password', sensitiveLimiter, async (req, res) => {
  const { email } = parseBody(req, forgotPasswordSchema);
  await requestPasswordReset(email);
  res.json({ ok: true, message: 'If an account exists for that email, a reset link is on its way.' });
});

authRouter.post('/reset-password', sensitiveLimiter, async (req, res) => {
  const input = parseBody(req, resetPasswordSchema);
  await resetPassword(input.token, input.password, req);
  clearAuthCookies(res);
  res.json({ ok: true });
});

authRouter.post('/verify-email', sensitiveLimiter, async (req, res) => {
  const { token } = parseBody(req, verifyEmailSchema);
  await verifyEmail(token);
  res.json({ ok: true });
});

authRouter.post('/resend-verification', sensitiveLimiter, requireAuth, async (req, res) => {
  const user = await User.findById(getAuth(req).user._id).lean<IUser>();
  if (user) await sendVerificationEmail(user);
  res.json({ ok: true });
});

authRouter.post('/change-password', sensitiveLimiter, requireAuth, async (req, res) => {
  const auth = getAuth(req);
  const input = parseBody(req, changePasswordSchema);
  await changePassword(auth.user._id.toString(), auth.session._id.toString(), input.currentPassword, input.newPassword);
  res.json({ ok: true });
});

authRouter.get('/google', authLimiter, (req: Request, res: Response) => {
  if (!env.googleEnabled) {
    res.redirect(303, '/login?error=google_unavailable');
    return;
  }
  const { url, cookie, maxAge } = buildGoogleAuthRequest(sanitizeReturnTo(req.query.returnTo));
  setShortCookie(res, COOKIE.oauth, cookie, maxAge, { path: '/api/auth/google' });
  res.redirect(303, url);
});

authRouter.get('/google/callback', authLimiter, async (req: Request, res: Response) => {
  const cookie = req.cookies?.[COOKIE.oauth] as string | undefined;
  clearCookie(res, COOKIE.oauth, { path: '/api/auth/google' });
  try {
    if (typeof req.query.error === 'string') throw new AppError('BAD_REQUEST', 'Google sign-in was cancelled');
    const stored = readOAuthState(cookie, req.query.state);
    if (typeof req.query.code !== 'string') throw new AppError('BAD_REQUEST', 'Missing authorization code');
    const { tokens } = await completeGoogleLogin(req.query.code, stored, req);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    const sep = stored.returnTo.includes('?') ? '&' : '?';
    res.redirect(303, `${stored.returnTo}${sep}signedIn=google`);
  } catch (err) {
    const code = err instanceof AppError ? err.code.toLowerCase() : 'google_failed';
    if (!(err instanceof AppError)) logger.warn({ err }, 'Google OAuth callback failed');
    res.redirect(303, `/login?error=${encodeURIComponent(code)}`);
  }
});
