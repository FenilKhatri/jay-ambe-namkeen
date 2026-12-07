import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import mongoose, { Types } from 'mongoose';
import request from 'supertest';
import type { Permission, SystemRoleKey } from '@jan/shared';
import { createApp } from '../src/app';
import { connectDatabase } from '../src/lib/db';
import { Category, Product } from '../src/models/catalog';
import { ServiceArea } from '../src/models/commerce';
import { Role, User } from '../src/models/user';
import { ensureSystemRoles } from '../src/modules/admin/roles.service';
import { hashPassword } from '../src/modules/auth/auth.service';

export const ORIGIN = 'http://localhost:3000';
export const PASSWORD = 'CorrectHorse42';

let app: Express | null = null;

export async function setupApp(): Promise<Express> {
  if (mongoose.connection.readyState === 0) await connectDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  await ensureSystemRoles();
  app ??= createApp();
  return app;
}

export async function teardownApp(): Promise<void> {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

/** A browser-like client: keeps cookies and echoes the CSRF cookie in the header. */
export class Client {
  readonly agent: ReturnType<typeof request.agent>;
  csrf = '';

  constructor(appInstance: Express) {
    this.agent = request.agent(appInstance);
  }

  async init(): Promise<this> {
    const res = await this.agent.get('/api/auth/csrf');
    this.csrf = (res.body as { csrfToken: string }).csrfToken;
    return this;
  }

  get(path: string) {
    return this.agent.get(path).set('Origin', ORIGIN);
  }
  post(path: string, body?: object) {
    return this.agent.post(path).set('Origin', ORIGIN).set('x-csrf-token', this.csrf).send(body ?? {});
  }
  put(path: string, body?: object) {
    return this.agent.put(path).set('Origin', ORIGIN).set('x-csrf-token', this.csrf).send(body ?? {});
  }
  patch(path: string, body?: object) {
    return this.agent.patch(path).set('Origin', ORIGIN).set('x-csrf-token', this.csrf).send(body ?? {});
  }
  delete(path: string) {
    return this.agent.delete(path).set('Origin', ORIGIN).set('x-csrf-token', this.csrf);
  }
}

export async function customerClient(appInstance: Express, name = 'Test Customer'): Promise<{ client: Client; userId: string; email: string }> {
  const client = await new Client(appInstance).init();
  const email = `c-${randomUUID().slice(0, 8)}@example.com`;
  const res = await client.post('/api/auth/register', { name, email, password: PASSWORD });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { client, userId: (res.body as { user: { id: string } }).user.id, email };
}

export async function createAdmin(roleKey: SystemRoleKey | null, permissions?: Permission[]): Promise<{ email: string; id: string }> {
  let roleId: Types.ObjectId;
  if (permissions) {
    const role = await Role.create({ name: `custom-${randomUUID().slice(0, 6)}`, permissions, isSystem: false });
    roleId = role._id;
  } else {
    const role = await Role.findOne({ key: roleKey }).lean();
    if (!role) throw new Error('role missing');
    roleId = role._id;
  }
  const email = `a-${randomUUID().slice(0, 8)}@example.com`;
  const user = await User.create({ kind: 'admin', name: `Admin ${roleKey ?? 'custom'}`, email, emailVerified: true, passwordHash: await hashPassword(PASSWORD), roleId });
  return { email, id: user._id.toString() };
}

export async function adminClient(appInstance: Express, roleKey: SystemRoleKey | null, permissions?: Permission[]): Promise<{ client: Client; id: string }> {
  const { email, id } = await createAdmin(roleKey, permissions);
  const client = await new Client(appInstance).init();
  const res = await client.post('/api/auth/login', { email, password: PASSWORD });
  if ((res.body as { status?: string }).status !== 'ok') throw new Error(`admin login failed: ${JSON.stringify(res.body)}`);
  return { client, id };
}

export async function createProduct(opts: { stock?: number; price?: number; salePrice?: number | null } = {}) {
  const category = await Category.findOneAndUpdate(
    { slug: 'test-category' },
    { $setOnInsert: { name: 'Test Category', slug: 'test-category', isActive: true } },
    { upsert: true, returnDocument: 'after' },
  ).lean();
  if (!category) throw new Error('category');
  const variantId = new Types.ObjectId();
  const price = opts.price ?? 5000;
  const sku = `T-${randomUUID().slice(0, 8).toUpperCase()}`;
  const product = await Product.create({
    name: `Test Wafers ${sku}`,
    slug: `test-${sku.toLowerCase()}`,
    categoryId: category._id,
    variants: [{ _id: variantId, sku, packSize: { value: 100, unit: 'g' }, price, salePrice: opts.salePrice ?? null, stock: opts.stock ?? 10, isActive: true }],
    status: 'active',
    searchText: 'test wafers',
    minPrice: opts.salePrice ?? price,
    maxPrice: price,
    inStock: (opts.stock ?? 10) > 0,
    packKeys: ['100g'],
  });
  return { productId: product._id.toString(), variantId: variantId.toString(), slug: product.slug };
}

export async function createServiceArea(pincode = '383001'): Promise<void> {
  await ServiceArea.updateOne({ pincode, locality: 'Test Area' }, { $setOnInsert: { pincode, locality: 'Test Area', city: 'Himmatnagar', isActive: true } }, { upsert: true });
}

export const ADDRESS = {
  label: 'Home',
  fullName: 'Asha Patel',
  phone: '9876543210',
  line1: '12 Station Road',
  area: 'Test Area',
  city: 'Himmatnagar',
  state: 'Gujarat',
  pincode: '383001',
  location: { lat: 23.6, lng: 72.96 },
};

export async function placeOrder(client: Client, productId: string, variantId: string, quantity = 1, key: string = randomUUID()) {
  await client.post('/api/account/cart/items', { productId, variantId, quantity }).expect(200);
  const addr = await client.post('/api/account/addresses', ADDRESS);
  const addressId = (addr.body as { address: { id: string } }).address.id;
  return client.post('/api/account/checkout', { addressId, idempotencyKey: key });
}
