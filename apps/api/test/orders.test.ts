import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Product } from '../src/models/catalog';
import { Order } from '../src/models/commerce';
import { AuditLog, Notification } from '../src/models/engagement';
import { ADDRESS, adminClient, Client, createProduct, createServiceArea, customerClient, placeOrder, setupApp, teardownApp } from './helpers';

let app: Express;
beforeAll(async () => {
  app = await setupApp();
  await createServiceArea();
});
afterAll(teardownApp);

const stockOf = async (productId: string) => (await Product.findById(productId).lean())?.variants[0]?.stock;

describe('cart', () => {
  it('keeps one row per pack size and removes it at zero', async () => {
    const { client } = await customerClient(app);
    const { productId, variantId } = await createProduct({ stock: 10 });
    await client.post('/api/account/cart/items', { productId, variantId, quantity: 1 });
    const res = await client.post('/api/account/cart/items', { productId, variantId, quantity: 2 });
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
    const removed = await client.put(`/api/account/cart/items/${variantId}`, { quantity: 0 });
    expect(removed.body.items).toHaveLength(0);
  });

  it('never allows more than available stock', async () => {
    const { client } = await customerClient(app);
    const { productId, variantId } = await createProduct({ stock: 2 });
    const res = await client.post('/api/account/cart/items', { productId, variantId, quantity: 5 });
    expect(res.body.items[0].quantity).toBe(2);
    expect((await client.put(`/api/account/cart/items/${variantId}`, { quantity: 3 })).status).toBe(400);
  });
});

describe('guest cart preview', () => {
  it('prices a browser cart with live prices and delivery, without saving anything', async () => {
    const guest = await new Client(app).init();
    const p = await createProduct({ price: 12000, salePrice: 9000, stock: 5 });
    const res = await guest.post('/api/cart/preview', { items: [{ productId: p.productId, variantId: p.variantId, quantity: 1 }] });
    expect(res.status).toBe(200);
    expect(res.body.items[0].unitPrice).toBe(9000);
    expect(res.body.pricing.deliveryCharge).toBe(2000);
    expect(res.body.coupon).toBeNull();
  });

  it('merges repeated packs and flags quantities above stock', async () => {
    const guest = await new Client(app).init();
    const p = await createProduct({ stock: 2 });
    const line = { productId: p.productId, variantId: p.variantId, quantity: 2 };
    const res = await guest.post('/api/cart/preview', { items: [line, line] });
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(4);
    expect(res.body.items[0].issue).toBe('insufficient_stock');
    expect(res.body.canCheckout).toBe(false);
  });

  it('rejects malformed items', async () => {
    const guest = await new Client(app).init();
    expect((await guest.post('/api/cart/preview', { items: [{ productId: 'nope', variantId: 'nope', quantity: 1 }] })).status).toBe(400);
  });
});

describe('delivery charges (server-calculated)', () => {
  it('charges ₹20 below ₹100 and is free at exactly ₹100', async () => {
    const { client } = await customerClient(app);
    const below = await createProduct({ price: 9900 });
    const r1 = await client.post('/api/account/cart/items', { productId: below.productId, variantId: below.variantId, quantity: 1 });
    expect(r1.body.pricing.deliveryCharge).toBe(2000);
    expect(r1.body.pricing.total).toBe(11900);
    await client.put(`/api/account/cart/items/${below.variantId}`, { quantity: 0 });

    const exact = await createProduct({ price: 10000 });
    const r2 = await client.post('/api/account/cart/items', { productId: exact.productId, variantId: exact.variantId, quantity: 1 });
    expect(r2.body.pricing.deliveryCharge).toBe(0);
    expect(r2.body.pricing.total).toBe(10000);
  });

  it('uses the discounted price for the threshold', async () => {
    const { client } = await customerClient(app);
    const p = await createProduct({ price: 12000, salePrice: 9000 });
    const res = await client.post('/api/account/cart/items', { productId: p.productId, variantId: p.variantId, quantity: 1 });
    expect(res.body.pricing.merchandiseSubtotal).toBe(9000);
    expect(res.body.pricing.deliveryCharge).toBe(2000);
  });

  it('ignores any client-supplied totals at checkout', async () => {
    const { client } = await customerClient(app);
    const p = await createProduct({ price: 5000 });
    await client.post('/api/account/cart/items', { productId: p.productId, variantId: p.variantId, quantity: 1 });
    const addr = await client.post('/api/account/addresses', ADDRESS);
    const res = await client.post('/api/account/checkout', { addressId: addr.body.address.id, idempotencyKey: randomUUID(), total: 1 });
    expect(res.status).toBe(422);
  });
});

describe('checkout integrity', () => {
  it('refuses addresses outside configured service areas', async () => {
    const { client } = await customerClient(app);
    const p = await createProduct();
    await client.post('/api/account/cart/items', { productId: p.productId, variantId: p.variantId, quantity: 1 });
    const addr = await client.post('/api/account/addresses', { ...ADDRESS, pincode: '110001' });
    const res = await client.post('/api/account/checkout', { addressId: addr.body.address.id, idempotencyKey: randomUUID() });
    expect(res.status).toBe(400);
  });

  it('is idempotent: a duplicate submission returns the same order and deducts stock once', async () => {
    const { client } = await customerClient(app);
    const p = await createProduct({ stock: 10 });
    const key = randomUUID();
    const first = await placeOrder(client, p.productId, p.variantId, 3, key);
    expect(first.status).toBe(201);
    const addr = await client.get('/api/account/addresses');
    const second = await client.post('/api/account/checkout', { addressId: addr.body.items[0].id, idempotencyKey: key });
    expect(second.status).toBe(200);
    expect(second.body.order.id).toBe(first.body.order.id);
    expect(await stockOf(p.productId)).toBe(7);
    expect(await Order.countDocuments({ idempotencyKey: key })).toBe(1);
  });

  it('never oversells under concurrent checkouts', async () => {
    const p = await createProduct({ stock: 1 });
    const buyers = await Promise.all([customerClient(app), customerClient(app), customerClient(app)]);
    for (const b of buyers) {
      await b.client.post('/api/account/cart/items', { productId: p.productId, variantId: p.variantId, quantity: 1 }).expect(200);
      await b.client.post('/api/account/addresses', ADDRESS).expect(201);
    }
    const results = await Promise.all(
      buyers.map(async (b) => {
        const addr = await b.client.get('/api/account/addresses');
        return b.client.post('/api/account/checkout', { addressId: addr.body.items[0].id, idempotencyKey: randomUUID() });
      }),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(2);
    expect(await stockOf(p.productId)).toBe(0);
  });

  it('snapshots prices so later catalogue edits do not rewrite history', async () => {
    const { client } = await customerClient(app);
    const p = await createProduct({ price: 4000 });
    const res = await placeOrder(client, p.productId, p.variantId, 1);
    await Product.updateOne({ _id: p.productId }, { $set: { name: 'Renamed', 'variants.0.price': 9999 } });
    const order = await client.get(`/api/account/orders/${res.body.order.id}`);
    expect(order.body.order.items[0].unitPrice).toBe(4000);
    expect(order.body.order.items[0].name).not.toBe('Renamed');
  });
});

describe('order lifecycle', () => {
  it('notifies admins, enforces transitions, keeps payment separate and audits it', async () => {
    const { client, userId } = await customerClient(app);
    const manager = await adminClient(app, 'order_manager');
    const p = await createProduct({ stock: 5, price: 6000 });
    const placed = await placeOrder(client, p.productId, p.variantId, 2);
    const orderId: string = placed.body.order.id;
    const total: number = placed.body.order.pricing.total;

    await new Promise((r) => setTimeout(r, 200));
    expect(await Notification.exists({ recipientId: manager.id, dedupeKey: `order_placed:${orderId}` })).toBeTruthy();

    // Invalid jump is rejected.
    expect((await manager.client.post(`/api/admin/orders/${orderId}/status`, { status: 'delivered' })).status).toBe(400);
    // Payment cannot be confirmed before delivery.
    expect((await manager.client.post(`/api/admin/orders/${orderId}/payment`, { method: 'upi_qr', amountReceived: total })).status).toBe(400);

    for (const status of ['confirmed', 'processing', 'packed', 'out_for_delivery', 'delivered']) {
      const r = await manager.client.post(`/api/admin/orders/${orderId}/status`, { status });
      expect(r.status).toBe(200);
    }
    const delivered = await client.get(`/api/account/orders/${orderId}`);
    expect(delivered.body.order.status).toBe('delivered');
    expect(delivered.body.order.payment.status).toBe('pending');

    expect((await manager.client.post(`/api/admin/orders/${orderId}/payment`, { method: 'upi_qr', amountReceived: total - 1 })).status).toBe(400);
    const paid = await manager.client.post(`/api/admin/orders/${orderId}/payment`, { method: 'upi_qr', amountReceived: total, reference: 'UPI123' });
    expect(paid.status).toBe(200);
    expect(paid.body.order.payment).toMatchObject({ status: 'paid', method: 'upi_qr' });
    expect((await manager.client.post(`/api/admin/orders/${orderId}/payment`, { method: 'cash', amountReceived: total })).status).toBe(409);

    expect(await AuditLog.exists({ action: 'payment.confirmed', targetId: orderId })).toBeTruthy();
    expect(await Notification.exists({ recipientId: userId, type: 'payment_received' })).toBeTruthy();
    expect(await Notification.countDocuments({ recipientId: userId, type: 'order_status' })).toBeGreaterThanOrEqual(6);
  });

  it('restores stock when a customer cancels', async () => {
    const { client } = await customerClient(app);
    const p = await createProduct({ stock: 5 });
    const placed = await placeOrder(client, p.productId, p.variantId, 2);
    expect(await stockOf(p.productId)).toBe(3);
    const res = await client.post(`/api/account/orders/${placed.body.order.id}/cancel`, { reason: 'Ordered by mistake' });
    expect(res.body.order.status).toBe('cancelled');
    expect(await stockOf(p.productId)).toBe(5);
    expect((await client.post(`/api/account/orders/${placed.body.order.id}/cancel`, { reason: 'again' })).status).toBe(400);
    expect(await stockOf(p.productId)).toBe(5);
  });

  it('only allows verified-purchase reviews and controlled returns', async () => {
    const { client } = await customerClient(app);
    const p = await createProduct({ stock: 5 });
    const placed = await placeOrder(client, p.productId, p.variantId, 1);
    const orderId: string = placed.body.order.id;
    const review = { rating: 5, body: 'Lovely and crisp wafers!', orderId };
    expect((await client.post(`/api/account/products/${p.productId}/reviews`, review)).status).toBe(403);

    const admin = await adminClient(app, 'admin');
    for (const status of ['confirmed', 'processing', 'packed', 'out_for_delivery', 'delivered']) {
      await admin.client.post(`/api/admin/orders/${orderId}/status`, { status }).expect(200);
    }
    expect((await client.post(`/api/account/products/${p.productId}/reviews`, review)).status).toBe(201);
    expect((await client.post(`/api/account/products/${p.productId}/reviews`, review)).status).toBe(400);

    const order = await client.get(`/api/account/orders/${orderId}`);
    const itemId = order.body.order.items[0].id;
    const ret = await client.post(`/api/account/orders/${orderId}/returns`, { kind: 'replacement', reason: 'damaged', details: 'The pack was torn open on arrival.', items: [{ itemId, quantity: 1 }] });
    expect(ret.status).toBe(201);
    expect(ret.body.order.status).toBe('replacement_requested');
    const fb = await client.post(`/api/account/orders/${orderId}/feedback`, { kind: 'delivery', rating: 4 });
    expect(fb.status).toBe(201);
    expect(fb.body.order.feedback.delivery.rating).toBe(4);
  });
});
