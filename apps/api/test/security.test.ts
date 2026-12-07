import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Express } from 'express';
import { io as ioClient, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SOCKET_EVENTS } from '@jan/shared';
import { createSocketServer } from '../src/modules/realtime/socket';
import { adminClient, Client, createProduct, customerClient, ORIGIN, setupApp, teardownApp } from './helpers';

let app: Express;
beforeAll(async () => {
  app = await setupApp();
});
afterAll(teardownApp);

describe('CSRF protection', () => {
  it('rejects state-changing requests without the CSRF header', async () => {
    const { client } = await customerClient(app);
    const res = await client.agent.post('/api/account/cart/coupon').set('Origin', ORIGIN).send({ code: 'TEST10' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_INVALID');
  });

  it('rejects a mismatched or forged CSRF token', async () => {
    const { client } = await customerClient(app);
    const res = await client.agent.post('/api/account/cart/coupon').set('Origin', ORIGIN).set('x-csrf-token', 'forged.token').send({ code: 'TEST10' });
    expect(res.status).toBe(403);
  });

  it('rejects requests from a foreign origin even with a valid token', async () => {
    const { client } = await customerClient(app);
    const res = await client.agent.post('/api/account/cart/coupon').set('Origin', 'https://evil.example').set('x-csrf-token', client.csrf).send({ code: 'TEST10' });
    expect(res.status).toBe(403);
  });

  it('rejects cross-site fetch metadata', async () => {
    const { client } = await customerClient(app);
    const res = await client.agent.post('/api/auth/logout').set('Sec-Fetch-Site', 'cross-site').set('x-csrf-token', client.csrf);
    expect(res.status).toBe(403);
  });
});

describe('injection and input validation', () => {
  it('rejects MongoDB operators in JSON bodies', async () => {
    const client = await new Client(app).init();
    const res = await client.post('/api/auth/login', { email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });

  it('rejects operator query keys and never parses nested query objects', async () => {
    expect((await new Client(app).agent.get('/api/catalog/products?$where=sleep(1000)')).status).toBe(400);
    // The simple query parser keeps `sort[$ne]` as a literal, unknown key that is ignored.
    const nested = await new Client(app).agent.get('/api/catalog/products?sort[$ne]=x');
    expect(nested.status).toBe(200);
  });

  it('treats regex characters in search literally', async () => {
    const res = await new Client(app).agent.get('/api/catalog/products?q=.*');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(0);
  });

  it('stores XSS payloads as inert text and rejects javascript: links', async () => {
    const { client } = await customerClient(app);
    const payload = '<img src=x onerror=alert(1)><script>alert(1)</script>';
    const ticket = await client.post('/api/support/tickets', { category: 'general', subject: 'Hello there', message: payload });
    expect(ticket.status).toBe(201);
    expect(ticket.headers['content-type']).toMatch(/application\/json/);
    expect(ticket.body.ticket.messages[0].body).toBe(payload);

    const admin = await adminClient(app, 'super_admin');
    const bad = await admin.client.post('/api/admin/campaigns', { title: 'Promo', message: 'Click me', category: 'promotion', audience: 'all', link: 'javascript:alert(1)' });
    expect(bad.status).toBe(422);
    const external = await admin.client.post('/api/admin/campaigns', { title: 'Promo', message: 'Click me', category: 'promotion', audience: 'all', link: '//evil.example' });
    expect(external.status).toBe(422);
  });

  it('returns generic errors without stack traces', async () => {
    const res = await new Client(app).agent.get('/api/account/orders/not-an-id');
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.ts|stack|mongo/i);
  });

  it('rejects oversized JSON bodies', async () => {
    const client = await new Client(app).init();
    const res = await client.post('/api/auth/login', { email: 'a@b.co', password: 'x'.repeat(200_000) });
    expect(res.status).toBe(413);
  });
});

describe('uploads', () => {
  it('rejects a non-image disguised with an image extension and MIME type', async () => {
    const { client } = await customerClient(app);
    const res = await client.agent
      .post('/api/uploads/images?scope=support')
      .set('Origin', ORIGIN)
      .set('x-csrf-token', client.csrf)
      .attach('files', Buffer.from('<?php echo "hi"; ?>'), { filename: 'shell.png', contentType: 'image/png' });
    expect(res.status).toBe(415);
  });

  it('rejects oversized files', async () => {
    const { client } = await customerClient(app);
    const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(6 * 1024 * 1024)]);
    const res = await client.agent.post('/api/uploads/images?scope=support').set('Origin', ORIGIN).set('x-csrf-token', client.csrf).attach('files', big, { filename: 'big.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(413);
  });

  it('accepts a real PNG and refuses catalog scope for customers', async () => {
    const { client } = await customerClient(app);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const ok = await client.agent.post('/api/uploads/images?scope=support').set('Origin', ORIGIN).set('x-csrf-token', client.csrf).attach('files', png, { filename: 'a.png', contentType: 'image/png' });
    expect(ok.status).toBe(201);
    expect(ok.body.items[0].url).toMatch(/^\/uploads\/support\/[0-9a-f-]+\.png$/);
    const denied = await client.agent.post('/api/uploads/images?scope=catalog').set('Origin', ORIGIN).set('x-csrf-token', client.csrf).attach('files', png, { filename: 'a.png', contentType: 'image/png' });
    expect(denied.status).toBe(403);
  });

  it("refuses attachments that the user didn't upload", async () => {
    const { client } = await customerClient(app);
    const res = await client.post('/api/support/tickets', {
      category: 'general',
      subject: 'Look at this',
      message: 'Attaching an image',
      attachments: [{ url: 'https://res.cloudinary.com/someone/else.jpg', alt: '' }],
    });
    expect(res.status).toBe(400);
  });
});

describe('Socket.IO authorization', () => {
  let server: Server;
  let url: string;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    server = createServer(app);
    createSocketServer(server);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    for (const s of sockets) s.close();
    await new Promise((r) => server.close(r));
  });

  const connect = (ticket: unknown) =>
    new Promise<Socket>((resolve, reject) => {
      const s = ioClient(url, { auth: { ticket }, transports: ['websocket'], reconnection: false });
      sockets.push(s);
      s.on('connect', () => resolve(s));
      s.on('connect_error', reject);
    });

  const ticketFor = async (client: Client) => (await client.get('/api/auth/socket-ticket')).body.ticket as string;

  it('refuses connections without a valid ticket', async () => {
    await expect(connect('not-a-ticket')).rejects.toThrow();
    await expect(connect(undefined)).rejects.toThrow();
  });

  it("does not let a customer join another customer's conversation room", async () => {
    const alice = await customerClient(app);
    const bob = await customerClient(app);
    const ticket = await alice.client.post('/api/support/tickets', { category: 'general', subject: 'Private matter', message: 'Only for Alice' });
    const ticketId: string = ticket.body.ticket.id;

    const bobSocket = await connect(await ticketFor(bob.client));
    const denied = await bobSocket.emitWithAck(SOCKET_EVENTS.ticketJoin, { ticketId });
    expect(denied.ok).toBe(false);
    const malformed = await bobSocket.emitWithAck(SOCKET_EVENTS.ticketJoin, { ticketId: { $ne: null } });
    expect(malformed.ok).toBe(false);

    const aliceSocket = await connect(await ticketFor(alice.client));
    const allowed = await aliceSocket.emitWithAck(SOCKET_EVENTS.ticketJoin, { ticketId });
    expect(allowed.ok).toBe(true);
  });

  it('delivers notifications only to the intended recipient', async () => {
    const alice = await customerClient(app);
    const bob = await customerClient(app);
    const aliceSocket = await connect(await ticketFor(alice.client));
    const bobSocket = await connect(await ticketFor(bob.client));
    const bobEvents: unknown[] = [];
    bobSocket.on(SOCKET_EVENTS.notificationNew, (e) => bobEvents.push(e));
    const aliceGot = new Promise((resolve) => aliceSocket.once(SOCKET_EVENTS.notificationNew, resolve));
    await alice.client.post('/api/support/tickets', { category: 'general', subject: 'Ping', message: 'Testing notifications' });
    const admin = await adminClient(app, 'support_agent');
    const tickets = await admin.client.get('/api/admin/support/tickets');
    const id = tickets.body.items.find((t: { subject: string }) => t.subject === 'Ping').id;
    await admin.client.post(`/api/admin/support/tickets/${id}/messages`, { body: 'Hello Alice' });
    await expect(aliceGot).resolves.toBeTruthy();
    expect(bobEvents).toHaveLength(0);
  });

  it('disconnects sockets when the session is revoked', async () => {
    const { client } = await customerClient(app);
    const s = await connect(await ticketFor(client));
    const disconnected = new Promise((resolve) => s.once('disconnect', resolve));
    await client.post('/api/auth/logout');
    await expect(disconnected).resolves.toBeTruthy();
  });

  it('admins without support.read cannot join ticket rooms', async () => {
    const alice = await customerClient(app);
    const t = await alice.client.post('/api/support/tickets', { category: 'general', subject: 'Catalog cannot see', message: 'Hello' });
    const catalog = await adminClient(app, 'catalog_manager');
    const s = await connect(await ticketFor(catalog.client));
    expect((await s.emitWithAck(SOCKET_EVENTS.ticketJoin, { ticketId: t.body.ticket.id })).ok).toBe(false);
    await createProduct();
  });
});
