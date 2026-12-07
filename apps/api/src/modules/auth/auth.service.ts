import argon2 from 'argon2';
import type { Request } from 'express';
import { generateSecret, generateURI, verify as verifyTotp } from 'otplib';
import type { LoginInput, RegisterInput } from '@jan/shared';
import { env } from '../../config/env';
import { decrypt, encrypt, randomToken, sha256 } from '../../lib/crypto';
import { AppError, badRequest } from '../../lib/errors';
import { sendMail } from '../../lib/mailer';
import { AuthToken, User, type IUser } from '../../models/user';
import { recordAudit } from '../audit/audit.service';
import { notifyAdmins } from '../notifications/notification.service';
import { createSession, revokeAllUserSessions, type IssuedTokens } from './session.service';

const ARGON_OPTIONS = { type: argon2.argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const RESET_TTL_MINUTES = 30;
const VERIFY_TTL_HOURS = 24;

// Used to equalise timing when the account does not exist (prevents user enumeration by timing).
const DUMMY_HASH_PROMISE = argon2.hash(randomToken(16), ARGON_OPTIONS);

export const hashPassword = (password: string) => argon2.hash(password, ARGON_OPTIONS);

type UserWithSecrets = IUser & { passwordHash: string | null; failedLoginCount: number; lockUntil: Date | null; mfaSecretEnc: string | null; mfaPendingSecretEnc: string | null };

export type LoginOutcome =
  | { kind: 'session'; user: IUser; tokens: IssuedTokens }
  | { kind: 'mfa'; user: IUser; purpose: 'verify' }
  | { kind: 'mfa'; user: IUser; purpose: 'setup'; secret: string; otpauthUrl: string };

export async function registerCustomer(input: RegisterInput, req: Request): Promise<{ user: IUser; tokens: IssuedTokens }> {
  const existing = await User.exists({ email: input.email });
  if (existing) throw new AppError('CONFLICT', 'An account with this email already exists. Try signing in instead.');
  const created = await User.create({
    kind: 'customer',
    name: input.name,
    email: input.email,
    phone: input.phone ?? null,
    passwordHash: await hashPassword(input.password),
  });
  const user = created.toObject<IUser>();
  await sendVerificationEmail(user);
  await notifyAdmins(
    {
      type: 'customer_registered',
      title: 'New customer registered',
      message: `${user.name} (${user.email}) created an account.`,
      link: `/admin/customers/${user._id.toString()}`,
      dedupeKey: `customer_registered:${user._id.toString()}`,
    },
    'customers.read',
  );
  const tokens = await createSession(user, req, false);
  return { user, tokens };
}

export async function login(input: LoginInput, req: Request): Promise<LoginOutcome> {
  const user = await User.findOne({ email: input.email })
    .select('+passwordHash +failedLoginCount +lockUntil +mfaSecretEnc')
    .lean<UserWithSecrets>();

  if (!user || !user.passwordHash) {
    await argon2.verify(await DUMMY_HASH_PROMISE, input.password).catch(() => false);
    throw new AppError('UNAUTHENTICATED', 'Invalid email or password');
  }
  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new AppError('RATE_LIMITED', `Too many failed attempts. Try again in ${LOCK_MINUTES} minutes or reset your password.`);
  }

  const valid = await argon2.verify(user.passwordHash, input.password).catch(() => false);
  if (!valid) {
    const failed = (user.failedLoginCount ?? 0) + 1;
    const lock = failed >= MAX_FAILED_LOGINS;
    await User.updateOne(
      { _id: user._id },
      { $set: { failedLoginCount: lock ? 0 : failed, lockUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null } },
    );
    if (lock) {
      await recordAudit(null, { action: 'security.account_locked', targetType: 'user', targetId: user._id.toString(), summary: `Account locked after ${MAX_FAILED_LOGINS} failed sign-in attempts`, req });
    }
    throw new AppError('UNAUTHENTICATED', 'Invalid email or password');
  }
  if (user.status !== 'active') throw new AppError('ACCOUNT_SUSPENDED', 'This account has been suspended. Please contact support.');

  // Admins clear their failure count only after the TOTP step, so a known password can't reset MFA guessing.
  const pendingMfa = user.kind === 'admin' && (user.mfaEnabled || env.adminMfaRequired);
  await User.updateOne({ _id: user._id }, { $set: pendingMfa ? { lastLoginAt: new Date() } : { failedLoginCount: 0, lockUntil: null, lastLoginAt: new Date() } });

  if (user.kind === 'admin') {
    if (user.mfaEnabled) return { kind: 'mfa', user, purpose: 'verify' };
    if (env.adminMfaRequired) {
      const secret = generateSecret();
      await User.updateOne({ _id: user._id }, { $set: { mfaPendingSecretEnc: encrypt(secret) } });
      const otpauthUrl = generateURI({ issuer: 'Jay Ambe Namkeen Admin', label: user.email, secret });
      return { kind: 'mfa', user, purpose: 'setup', secret, otpauthUrl };
    }
    await recordAudit({ user }, { action: 'auth.admin_login', targetType: 'user', targetId: user._id.toString(), summary: 'Admin signed in', req });
  }
  return { kind: 'session', user, tokens: await createSession(user, req, false) };
}

/** Completes admin sign-in after a TOTP code (verification or first-time enrolment). */
export async function completeMfa(userId: string, purpose: 'verify' | 'setup', code: string, req: Request): Promise<{ user: IUser; tokens: IssuedTokens }> {
  const user = await User.findById(userId).select('+mfaSecretEnc +mfaPendingSecretEnc +failedLoginCount +lockUntil').lean<UserWithSecrets>();
  if (!user || user.status !== 'active' || user.kind !== 'admin') throw new AppError('UNAUTHENTICATED', 'Please sign in again');
  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new AppError('RATE_LIMITED', `Too many failed attempts. Try again in ${LOCK_MINUTES} minutes or reset your password.`);
  }
  const encrypted = purpose === 'setup' ? user.mfaPendingSecretEnc : user.mfaSecretEnc;
  if (!encrypted) throw new AppError('UNAUTHENTICATED', 'Please sign in again');
  const result = await verifyTotp({ secret: decrypt(encrypted), token: code }).catch(() => ({ valid: false }));
  if (!result.valid) {
    // Wrong codes count toward the same lock as wrong passwords: a 6-digit code must not be guessable by retrying.
    const failed = (user.failedLoginCount ?? 0) + 1;
    const lock = failed >= MAX_FAILED_LOGINS;
    await User.updateOne({ _id: user._id }, { $set: { failedLoginCount: lock ? 0 : failed, lockUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null } });
    if (lock) await recordAudit(null, { action: 'security.account_locked', targetType: 'user', targetId: user._id.toString(), summary: `Admin locked after ${MAX_FAILED_LOGINS} failed sign-in or code attempts`, req });
    throw badRequest('That code is not valid. Check your authenticator app and try again.', { code: 'Invalid code' });
  }
  await User.updateOne({ _id: user._id }, { $set: { failedLoginCount: 0, lockUntil: null } });

  if (purpose === 'setup') {
    await User.updateOne({ _id: user._id }, { $set: { mfaEnabled: true, mfaSecretEnc: encrypted, mfaPendingSecretEnc: null } });
  }
  const tokens = await createSession(user, req, true);
  await recordAudit({ user }, {
    action: purpose === 'setup' ? 'auth.mfa_enrolled' : 'auth.admin_login',
    targetType: 'user',
    targetId: user._id.toString(),
    summary: purpose === 'setup' ? 'Admin enrolled in multi-factor authentication' : 'Admin signed in with MFA',
    req,
  });
  return { user: { ...user, mfaEnabled: true }, tokens };
}

async function issueToken(userId: IUser['_id'], purpose: 'password_reset' | 'email_verify', ttlMs: number): Promise<string> {
  await AuthToken.deleteMany({ userId, purpose, usedAt: null });
  const token = randomToken(32);
  await AuthToken.create({ userId, purpose, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttlMs) });
  return token;
}

async function consumeToken(token: string, purpose: 'password_reset' | 'email_verify') {
  // Atomic single-use consumption.
  return AuthToken.findOneAndUpdate(
    { tokenHash: sha256(token), purpose, usedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { usedAt: new Date() } },
  ).lean();
}

export async function sendVerificationEmail(user: Pick<IUser, '_id' | 'email' | 'name' | 'emailVerified'>): Promise<void> {
  if (user.emailVerified) return;
  const token = await issueToken(user._id, 'email_verify', VERIFY_TTL_HOURS * 3600_000);
  const link = `${env.APP_URL}/verify-email?token=${encodeURIComponent(token)}`;
  await sendMail({
    to: user.email,
    subject: 'Confirm your email address',
    text: `Hi ${user.name},\n\nPlease confirm your email address by opening this link within ${VERIFY_TTL_HOURS} hours:\n${link}\n\nIf you did not create an account, you can ignore this email.`,
    devLink: link,
  });
}

export async function verifyEmail(token: string): Promise<void> {
  const record = await consumeToken(token, 'email_verify');
  if (!record) throw badRequest('This verification link is invalid or has expired.');
  await User.updateOne({ _id: record.userId }, { $set: { emailVerified: true } });
}

/** Always resolves the same way whether or not the account exists. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await User.findOne({ email, status: 'active' }).lean<IUser>();
  if (!user) return;
  const token = await issueToken(user._id, 'password_reset', RESET_TTL_MINUTES * 60_000);
  const link = `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
  await sendMail({
    to: user.email,
    subject: 'Reset your password',
    text: `Hi ${user.name},\n\nUse this link within ${RESET_TTL_MINUTES} minutes to choose a new password:\n${link}\n\nIf you did not request this, you can ignore this email; your password will not change.`,
    devLink: link,
  });
}

export async function resetPassword(token: string, password: string, req: Request): Promise<void> {
  const record = await consumeToken(token, 'password_reset');
  if (!record) throw badRequest('This reset link is invalid or has expired. Please request a new one.');
  await User.updateOne(
    { _id: record.userId },
    { $set: { passwordHash: await hashPassword(password), failedLoginCount: 0, lockUntil: null, emailVerified: true } },
  );
  await revokeAllUserSessions(record.userId, 'password_reset');
  await recordAudit(null, { action: 'security.password_reset', targetType: 'user', targetId: record.userId.toString(), summary: 'Password reset via email link; all sessions revoked', req });
}

export async function changePassword(userId: string, currentSessionId: string, current: string, next: string): Promise<void> {
  const user = await User.findById(userId).select('+passwordHash').lean<UserWithSecrets>();
  if (!user) throw new AppError('UNAUTHENTICATED', 'Please sign in again');
  if (user.passwordHash) {
    const ok = await argon2.verify(user.passwordHash, current).catch(() => false);
    if (!ok) throw badRequest('Your current password is incorrect', { currentPassword: 'Incorrect password' });
  }
  await User.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(next) } });
  await revokeAllUserSessions(user._id, 'password_changed', currentSessionId);
}

export async function userHasPassword(userId: string): Promise<boolean> {
  const user = await User.findById(userId).select('+passwordHash').lean<UserWithSecrets>();
  return Boolean(user?.passwordHash);
}
