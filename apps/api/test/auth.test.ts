import type { Express } from 'express';
import jwt from 'jsonwebtoken';
import { generate, generateSecret } from 'otplib';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomToken, sha256, encrypt } from '../src/lib/crypto';
import { AuthToken, Session, User } from '../src/models/user';
import { Client, createAdmin, customerClient, PASSWORD, setupApp, teardownApp } from './helpers';

let app: Express;
beforeAll(async () => {
  app = await setupApp();
});
afterAll(teardownApp);

const cookieValue = (setCookie: string[] | string | undefined, name: string) => {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
  const hit = list.find((c) => c.startsWith(`${name}=`));
  return hit?.split(';')[0]?.slice(name.length + 1);
};

describe('registration and login', () => {
  it('registers, sets HttpOnly cookies and never returns tokens in the body', async () => {
    const client = await new Client(app).init();
    const res = await client.post('/api/auth/register', {
      name: 'Riya Shah',
      email: 'riya@example.com',
      password: PASSWORD,
    });
    expect(res.status).toBe(201);
    expect(JSON.stringify(res.body)).not.toMatch(/token/i);
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.find((c) => c.startsWith('jan_at='))).toMatch(/HttpOnly/);
    expect(cookies.find((c) => c.startsWith('jan_rt='))).toMatch(/HttpOnly/);
    expect((await client.get('/api/auth/me')).body.user.email).toBe('riya@example.com');
  });

  it('stores passwords as argon2id hashes', async () => {
    const user = await User.findOne({ email: 'riya@example.com' }).select('+passwordHash').lean();
    expect(user?.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it('rejects unknown fields such as role/kind on registration (mass assignment)', async () => {
    const client = await new Client(app).init();
    const res = await client.post('/api/auth/register', {
      name: 'Eve',
      email: 'eve@example.com',
      password: PASSWORD,
      kind: 'admin',
    });
    expect(res.status).toBe(422);
    expect(await User.exists({ email: 'eve@example.com' })).toBeNull();
  });

  it('uses the same generic error for wrong password and unknown email', async () => {
    const client = await new Client(app).init();
    const a = await client.post('/api/auth/login', {
      email: 'riya@example.com',
      password: 'wrong-password-1',
    });
    const b = await client.post('/api/auth/login', {
      email: 'nobody@example.com',
      password: 'wrong-password-1',
    });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error.message).toBe(b.body.error.message);
  });

  it('locks the account after repeated failed sign-ins', async () => {
    const { email } = await customerClient(app);
    const client = await new Client(app).init();
    for (let i = 0; i < 5; i += 1)
      await client.post('/api/auth/login', { email, password: 'wrong-password-1' });
    const res = await client.post('/api/auth/login', { email, password: PASSWORD });
    expect(res.status).toBe(429);
  });
});

describe('sessions and tokens', () => {
  it('rejects an expired access token with TOKEN_EXPIRED', async () => {
    const { userId } = await customerClient(app);
    const session = await Session.findOne({ userId }).lean();
    const expired = jwt.sign(
      { sub: userId, sid: session?._id.toString() },
      process.env.JWT_ACCESS_SECRET ?? '',
      {
        algorithm: 'HS256',
        issuer: 'jan-api',
        audience: 'jan-web',
        expiresIn: -10,
      },
    );
    const res = await request(app).get('/api/auth/me').set('Cookie', `jan_at=${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('keeps the access cookie past the JWT lifetime and asks for a refresh when only the refresh cookie is left', async () => {
    const client = await new Client(app).init();
    const reg = await client.post('/api/auth/register', {
      name: 'Long Stay',
      email: 'longstay@example.com',
      password: PASSWORD,
    });
    const at = (reg.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith('jan_at='),
    );
    expect(Number(/Max-Age=(\d+)/.exec(at ?? '')?.[1])).toBeGreaterThan(3600);
    const rt = cookieValue(reg.headers['set-cookie'], 'jan_rt');
    const res = await request(app).get('/api/auth/me').set('Cookie', `jan_rt=${rt}`);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
    expect((await request(app).get('/api/auth/me')).body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a token signed with a different secret or algorithm', async () => {
    const forged = jwt.sign({ sub: '0'.repeat(24), sid: '0'.repeat(24) }, 'not-the-secret', {
      issuer: 'jan-api',
      audience: 'jan-web',
    });
    const res = await request(app).get('/api/auth/me').set('Cookie', `jan_at=${forged}`);
    expect(res.status).toBe(401);
  });

  it('rotates refresh tokens and revokes the session when an old token is reused', async () => {
    const client = await new Client(app).init();
    const reg = await client.post('/api/auth/register', {
      name: 'Rotate Me',
      email: 'rotate@example.com',
      password: PASSWORD,
    });
    const original = cookieValue(reg.headers['set-cookie'], 'jan_rt');
    expect(original).toBeTruthy();

    const first = await client.post('/api/auth/refresh');
    expect(first.status).toBe(200);
    const rotated = cookieValue(first.headers['set-cookie'], 'jan_rt');
    expect(rotated).not.toBe(original);

    // Attacker replays the stolen, already-rotated token.
    const attacker = await new Client(app).init();
    const replay = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://localhost:3000')
      .set('x-csrf-token', attacker.csrf)
      .set('Cookie', `jan_rt=${original}; jan_csrf=${attacker.csrf}`);
    expect(replay.status).toBe(401);

    // The whole session is now revoked, so even the legitimate latest token stops working.
    const sessionId = original?.split('.')[0];
    expect((await Session.findById(sessionId).lean())?.revokedReason).toBe('refresh_token_reuse');
    expect((await client.post('/api/auth/refresh')).status).toBe(401);
  });

  it('revokes the session on logout (refresh and access both stop working)', async () => {
    const { client } = await customerClient(app);
    const before = (await client.get('/api/auth/me')).status;
    const rt = await Session.countDocuments({ revokedAt: null });
    await client.post('/api/auth/logout').expect(200);
    expect(before).toBe(200);
    expect(await Session.countDocuments({ revokedAt: null })).toBe(rt - 1);
    expect((await client.post('/api/auth/refresh')).status).toBe(401);
  });

  it('immediately rejects requests from a suspended account', async () => {
    const { client, userId } = await customerClient(app);
    await User.updateOne({ _id: userId }, { $set: { status: 'suspended' } });
    expect((await client.get('/api/account/cart')).status).toBe(401);
  });
});

describe('password reset', () => {
  it('always answers the same way for known and unknown emails', async () => {
    const client = await new Client(app).init();
    const a = await client.post('/api/auth/forgot-password', { email: 'riya@example.com' });
    const b = await client.post('/api/auth/forgot-password', { email: 'ghost@example.com' });
    expect(a.status).toBe(200);
    expect(a.body).toEqual(b.body);
  });

  it('resets with a single-use token and revokes existing sessions', async () => {
    const { client, userId } = await customerClient(app);
    const token = randomToken(32);
    await AuthToken.create({
      userId,
      purpose: 'password_reset',
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + 60_000),
    });
    const anon = await new Client(app).init();
    expect(
      (await anon.post('/api/auth/reset-password', { token, password: 'BrandNewPass99' })).status,
    ).toBe(200);
    expect(
      (await anon.post('/api/auth/reset-password', { token, password: 'AnotherPass99' })).status,
    ).toBe(400);
    expect((await client.get('/api/auth/me')).status).toBe(401);
  });

  it('rejects expired reset tokens', async () => {
    const { userId } = await customerClient(app);
    const token = randomToken(32);
    await AuthToken.create({
      userId,
      purpose: 'password_reset',
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() - 1000),
    });
    const anon = await new Client(app).init();
    expect(
      (await anon.post('/api/auth/reset-password', { token, password: 'BrandNewPass99' })).status,
    ).toBe(400);
  });
});

describe('Google OAuth', () => {
  it('rejects a callback with a missing or forged state', async () => {
    const res = await new Client(app).agent.get('/api/auth/google/callback?state=forged&code=abc');
    expect(res.status).toBe(303);
    expect(res.headers.location).toMatch(/^\/login\?error=/);
    expect(res.headers['set-cookie']?.toString() ?? '').not.toMatch(/jan_at=[^;]/);
  });
});

describe('admin MFA', () => {
  it('requires a TOTP code before issuing an admin session', async () => {
    const { email, id } = await createAdmin('admin');
    const secret = generateSecret();
    await User.updateOne(
      { _id: id },
      { $set: { mfaEnabled: true, mfaSecretEnc: encrypt(secret) } },
    );
    const client = await new Client(app).init();
    const login = await client.post('/api/auth/login', { email, password: PASSWORD });
    expect(login.body.status).toBe('mfa_required');
    expect((await client.get('/api/admin/dashboard')).status).toBe(401);
    expect((await client.post('/api/auth/mfa/verify', { code: '000000' })).status).toBe(400);
    const ok = await client.post('/api/auth/mfa/verify', { code: await generate({ secret }) });
    expect(ok.body.status).toBe('ok');
    expect((await client.get('/api/admin/dashboard')).status).toBe(200);
  });

  it('locks the admin after 5 wrong codes, even with a correct password in between', async () => {
    const { email, id } = await createAdmin('admin');
    const secret = generateSecret();
    await User.updateOne({ _id: id }, { $set: { mfaEnabled: true, mfaSecretEnc: encrypt(secret) } });
    const client = await new Client(app).init();
    for (let i = 0; i < 4; i += 1) {
      await client.post('/api/auth/login', { email, password: PASSWORD });
      expect((await client.post('/api/auth/mfa/verify', { code: '000000' })).status).toBe(400);
    }
    // Correct password must not reset the counter before MFA passes.
    await client.post('/api/auth/login', { email, password: PASSWORD });
    expect((await client.post('/api/auth/mfa/verify', { code: '000000' })).status).toBe(400);
    const locked = await client.post('/api/auth/mfa/verify', { code: await generate({ secret }) });
    expect(locked.status).toBe(429);
    expect((await client.post('/api/auth/login', { email, password: PASSWORD })).status).toBe(429);
  });

  it('exposes no public admin registration endpoint', async () => {
    // There is no admin registration endpoint at all.
    const client = await new Client(app).init();
    expect((await client.post('/api/admin/register', { email: 'x@example.com' })).status).toBe(401);
  });
});
