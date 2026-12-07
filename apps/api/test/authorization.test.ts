import type { Express } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Notification } from '../src/models/engagement';
import { User } from '../src/models/user';
import { ADDRESS, adminClient, Client, createProduct, createServiceArea, customerClient, placeOrder, setupApp, teardownApp } from './helpers';

let app: Express;
let alice: Awaited<ReturnType<typeof customerClient>>;
let bob: Awaited<ReturnType<typeof customerClient>>;
let aliceOrderId: string;

beforeAll(async () => {
  app = await setupApp();
  await createServiceArea();
  alice = await customerClient(app, 'Alice Customer');
  bob = await customerClient(app, 'Bob Customer');
  const { productId, variantId } = await createProduct({ stock: 20 });
  const res = await placeOrder(alice.client, productId, variantId, 2);
  expect(res.status).toBe(201);
  aliceOrderId = res.body.order.id;
});
afterAll(teardownApp);

describe('unauthenticated access', () => {
  it.each([
    ['GET', '/api/account/cart'],
    ['GET', '/api/account/orders'],
    ['GET', '/api/account/wishlist'],
    ['GET', '/api/notifications'],
    ['GET', '/api/support/tickets'],
    ['GET', '/api/admin/dashboard'],
    ['GET', '/api/admin/orders'],
  ])('%s %s → 401', async (_m, path) => {
    const res = await new Client(app).agent.get(path);
    expect(res.status).toBe(401);
  });

  it('cannot add to cart or check out anonymously', async () => {
    const anon = await new Client(app).init();
    expect((await anon.post('/api/account/cart/items', { productId: '0'.repeat(24), variantId: '0'.repeat(24), quantity: 1 })).status).toBe(401);
    expect((await anon.post('/api/account/checkout', {})).status).toBe(401);
  });
});

describe('object-level authorization (IDOR)', () => {
  it("customer B cannot read customer A's order", async () => {
    const res = await bob.client.get(`/api/account/orders/${aliceOrderId}`);
    expect(res.status).toBe(404);
  });

  it("customer B cannot cancel A's order or add instructions to it", async () => {
    expect((await bob.client.post(`/api/account/orders/${aliceOrderId}/cancel`, { reason: 'not mine' })).status).toBe(404);
    expect((await bob.client.put(`/api/account/orders/${aliceOrderId}/instructions`, { instructions: 'hack' })).status).toBe(404);
  });

  it("customer B never sees A's orders in their list", async () => {
    const res = await bob.client.get('/api/account/orders');
    expect(res.body.items.map((o: { id: string }) => o.id)).not.toContain(aliceOrderId);
  });

  it("customer B cannot read, modify or delete A's notifications", async () => {
    const aliceNote = await Notification.findOne({ recipientId: alice.userId }).lean();
    expect(aliceNote).toBeTruthy();
    const id = aliceNote?._id.toString() ?? '';
    expect((await bob.client.patch(`/api/notifications/${id}`, { read: true })).status).toBe(404);
    expect((await bob.client.delete(`/api/notifications/${id}`)).status).toBe(404);
    const bulk = await bob.client.post('/api/notifications/bulk', { ids: [id], action: 'delete' });
    expect(bulk.body.affected).toBe(0);
    const list = await bob.client.get('/api/notifications');
    expect(list.body.items.map((n: { id: string }) => n.id)).not.toContain(id);
    expect((await Notification.findById(id).lean())?.deletedAt).toBeNull();
  });

  it("customer B cannot edit or delete A's saved address", async () => {
    const addresses = await alice.client.get('/api/account/addresses');
    const addressId = addresses.body.items[0].id;
    expect((await bob.client.put(`/api/account/addresses/${addressId}`, ADDRESS)).status).toBe(404);
    expect((await bob.client.delete(`/api/account/addresses/${addressId}`)).status).toBe(404);
  });

  it("customer B cannot check out using A's address", async () => {
    const addresses = await alice.client.get('/api/account/addresses');
    const { productId, variantId } = await createProduct();
    await bob.client.post('/api/account/cart/items', { productId, variantId, quantity: 1 });
    const res = await bob.client.post('/api/account/checkout', { addressId: addresses.body.items[0].id, idempotencyKey: crypto.randomUUID() });
    expect(res.status).toBe(404);
  });

  it("customer B cannot read, reply to or attach to A's support tickets", async () => {
    const created = await alice.client.post('/api/support/tickets', { category: 'general', subject: 'Packet torn', message: 'The packet arrived torn.' });
    expect(created.status).toBe(201);
    const ticketId = created.body.ticket.id;
    expect((await bob.client.get(`/api/support/tickets/${ticketId}`)).status).toBe(404);
    expect((await bob.client.post(`/api/support/tickets/${ticketId}/messages`, { body: 'hijack' })).status).toBe(404);
    expect((await bob.client.get('/api/support/tickets')).body.items).toHaveLength(0);
    // Linking a ticket to someone else's order must be refused.
    const linked = await bob.client.post('/api/support/tickets', { category: 'order_issue', subject: 'Where is it', message: 'Need an update please', orderId: aliceOrderId });
    expect(linked.status).toBeGreaterThanOrEqual(400);
    expect(linked.status).toBeLessThan(500);
  });
});

describe('privilege escalation', () => {
  it('a customer cannot change their own role, kind, email or status', async () => {
    for (const body of [{ kind: 'admin' }, { roleId: '0'.repeat(24) }, { status: 'active' }, { email: 'new@example.com' }]) {
      expect((await alice.client.patch('/api/account/profile', body)).status).toBe(422);
    }
    const user = await User.findById(alice.userId).lean();
    expect(user?.kind).toBe('customer');
    expect(user?.roleId).toBeNull();
  });

  it('a customer cannot use any admin endpoint', async () => {
    expect((await alice.client.get('/api/admin/dashboard')).status).toBe(403);
    expect((await alice.client.get(`/api/admin/orders/${aliceOrderId}`)).status).toBe(403);
    expect((await alice.client.post(`/api/admin/orders/${aliceOrderId}/payment`, { method: 'cash', amountReceived: 1 })).status).toBe(403);
  });

  it('an admin cannot shop as a customer', async () => {
    const { client } = await adminClient(app, 'admin');
    expect((await client.get('/api/account/cart')).status).toBe(403);
  });
});

describe('admin permissions are enforced by the API', () => {
  it('support agent cannot create products', async () => {
    const { client } = await adminClient(app, 'support_agent');
    const res = await client.post('/api/admin/products', { name: 'X' });
    expect(res.status).toBe(403);
  });

  it('catalog manager cannot read customers or orders', async () => {
    const { client } = await adminClient(app, 'catalog_manager');
    expect((await client.get('/api/admin/customers')).status).toBe(403);
    expect((await client.get(`/api/admin/orders/${aliceOrderId}`)).status).toBe(403);
  });

  it('support agent cannot change order status or confirm payment', async () => {
    const { client } = await adminClient(app, 'support_agent');
    expect((await client.post(`/api/admin/orders/${aliceOrderId}/status`, { status: 'confirmed' })).status).toBe(403);
    expect((await client.post(`/api/admin/orders/${aliceOrderId}/payment`, { method: 'cash', amountReceived: 100 })).status).toBe(403);
  });

  it('a role with orders.update_status but without payments.confirm cannot confirm payment', async () => {
    const { client } = await adminClient(app, null, ['orders.read', 'orders.update_status']);
    expect((await client.post(`/api/admin/orders/${aliceOrderId}/payment`, { method: 'cash', amountReceived: 100 })).status).toBe(403);
  });

  it('only admins.manage can manage admins and roles', async () => {
    const { client } = await adminClient(app, 'admin');
    expect((await client.get('/api/admin/admins')).status).toBe(403);
    expect((await client.post('/api/admin/roles', { name: 'Hacker', permissions: ['admins.manage'] })).status).toBe(403);
  });

  it('only notifications.broadcast can send broadcasts', async () => {
    const { client } = await adminClient(app, 'order_manager');
    const res = await client.post('/api/admin/campaigns', { title: 'Hello', message: 'Hi all', category: 'announcement', audience: 'all' });
    expect(res.status).toBe(403);
  });

  it('a super admin cannot demote themselves', async () => {
    const { client, id } = await adminClient(app, 'super_admin');
    expect((await client.patch(`/api/admin/admins/${id}`, { status: 'suspended' })).status).toBe(403);
  });
});
