import { Router } from 'express';
import { Types } from 'mongoose';
import {
  addToCartSchema,
  addressInputSchema,
  applyCouponSchema,
  setCartQuantitySchema,
  updateProfileSchema,
  wishlistToggleSchema,
  type AddressDTO,
} from '@jan/shared';
import { badRequest, notFound } from '../../lib/errors';
import { idParam, parseBody } from '../../lib/http';
import { getAuth, requireCustomer } from '../../middleware/auth';
import { writeLimiter } from '../../middleware/rate-limit';
import { noStore } from '../../middleware/security';
import { Product } from '../../models/catalog';
import { ServiceArea, Wishlist } from '../../models/commerce';
import { Address, User, type IAddress } from '../../models/user';
import { addToCart, applyCartCoupon, buildCartDTO, removeCartCoupon, setCartQuantity } from '../cart/cart.service';
import { toProductCard, type PopulatedProduct } from '../catalog/catalog.mapper';

export const accountRouter = Router();
accountRouter.use(noStore, requireCustomer);

const uid = (req: Parameters<typeof getAuth>[0]) => getAuth(req).user._id;

/* ---------- Cart ---------- */

accountRouter.get('/cart', async (req, res) => {
  res.json(await buildCartDTO(uid(req)));
});

accountRouter.post('/cart/items', writeLimiter, async (req, res) => {
  const input = parseBody(req, addToCartSchema);
  res.json(await addToCart(uid(req), input.productId, input.variantId, input.quantity));
});

accountRouter.put('/cart/items/:variantId', writeLimiter, async (req, res) => {
  const variantId = idParam(req, 'variantId');
  const { quantity } = parseBody(req, setCartQuantitySchema);
  res.json(await setCartQuantity(uid(req), variantId, quantity));
});

accountRouter.delete('/cart/items/:variantId', writeLimiter, async (req, res) => {
  res.json(await setCartQuantity(uid(req), idParam(req, 'variantId'), 0));
});

accountRouter.post('/cart/coupon', writeLimiter, async (req, res) => {
  const { code } = parseBody(req, applyCouponSchema);
  res.json(await applyCartCoupon(uid(req), code));
});

accountRouter.delete('/cart/coupon', async (req, res) => {
  res.json(await removeCartCoupon(uid(req)));
});

/* ---------- Wishlist ---------- */

accountRouter.get('/wishlist', async (req, res) => {
  const rows = await Wishlist.find({ userId: uid(req) }).sort({ createdAt: -1 }).limit(200).lean();
  const products = await Product.find({ _id: { $in: rows.map((r) => r.productId) }, status: { $ne: 'archived' } })
    .populate('categoryId', 'name slug')
    .lean<PopulatedProduct[]>();
  const byId = new Map(products.map((p) => [p._id.toString(), p]));
  const items = rows.flatMap((r) => {
    const p = byId.get(r.productId.toString());
    return p ? [{ ...toProductCard(p), available: p.status === 'active' }] : [];
  });
  res.json({ items, productIds: items.map((i) => i.id) });
});

accountRouter.post('/wishlist/toggle', writeLimiter, async (req, res) => {
  const { productId } = parseBody(req, wishlistToggleSchema);
  const userId = uid(req);
  const removed = await Wishlist.findOneAndDelete({ userId, productId }).lean();
  if (removed) {
    res.json({ productId, wishlisted: false });
    return;
  }
  const exists = await Product.exists({ _id: productId, status: 'active' });
  if (!exists) throw notFound('Product');
  await Wishlist.updateOne({ userId, productId }, { $setOnInsert: { userId, productId } }, { upsert: true });
  res.json({ productId, wishlisted: true });
});

/* ---------- Profile ---------- */

accountRouter.patch('/profile', writeLimiter, async (req, res) => {
  const input = parseBody(req, updateProfileSchema);
  // Allow-listed fields only; role, kind, email and status can never be changed here.
  const set: Record<string, string> = {};
  if (input.name) set.name = input.name;
  if (input.phone) set.phone = input.phone;
  if (input.whatsapp) set.whatsapp = input.whatsapp;
  await User.updateOne({ _id: uid(req) }, { $set: set });
  res.json({ ok: true });
});

/* ---------- Addresses ---------- */

async function serviceablePincodes(pincodes: string[]): Promise<Set<string>> {
  const rows = await ServiceArea.find({ pincode: { $in: pincodes }, isActive: true }).select('pincode').lean();
  return new Set(rows.map((r) => r.pincode));
}

function toAddressDTO(a: IAddress, serviceable: Set<string>): AddressDTO {
  return {
    id: a._id.toString(),
    label: a.label,
    fullName: a.fullName,
    phone: a.phone,
    whatsapp: a.whatsapp,
    line1: a.line1,
    line2: a.line2,
    area: a.area,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
    landmark: a.landmark,
    location: a.location ? { lat: a.location.lat, lng: a.location.lng } : null,
    isDefault: a.isDefault,
    serviceable: serviceable.has(a.pincode),
  };
}

accountRouter.get('/addresses', async (req, res) => {
  const items = await Address.find({ userId: uid(req) }).sort({ isDefault: -1, updatedAt: -1 }).limit(20).lean<IAddress[]>();
  const ok = await serviceablePincodes(items.map((a) => a.pincode));
  res.json({ items: items.map((a) => toAddressDTO(a, ok)) });
});

accountRouter.post('/addresses', writeLimiter, async (req, res) => {
  const input = parseBody(req, addressInputSchema);
  const userId = uid(req);
  const count = await Address.countDocuments({ userId });
  if (count >= 20) throw badRequest('You can save up to 20 addresses. Remove one to add another.');
  const makeDefault = input.isDefault || count === 0;
  if (makeDefault) await Address.updateMany({ userId }, { $set: { isDefault: false } });
  const created = await Address.create({ ...input, whatsapp: input.whatsapp ?? null, line2: input.line2 ?? null, landmark: input.landmark ?? null, location: input.location ?? null, userId, isDefault: makeDefault });
  const ok = await serviceablePincodes([created.pincode]);
  res.status(201).json({ address: toAddressDTO(created.toObject<IAddress>(), ok) });
});

accountRouter.put('/addresses/:id', writeLimiter, async (req, res) => {
  const id = idParam(req);
  const input = parseBody(req, addressInputSchema);
  const userId = uid(req);
  if (input.isDefault) await Address.updateMany({ userId, _id: { $ne: new Types.ObjectId(id) } }, { $set: { isDefault: false } });
  const updated = await Address.findOneAndUpdate(
    { _id: id, userId },
    { $set: { ...input, whatsapp: input.whatsapp ?? null, line2: input.line2 ?? null, landmark: input.landmark ?? null, location: input.location ?? null } },
    { returnDocument: 'after' },
  ).lean<IAddress>();
  if (!updated) throw notFound('Address');
  const ok = await serviceablePincodes([updated.pincode]);
  res.json({ address: toAddressDTO(updated, ok) });
});

accountRouter.delete('/addresses/:id', writeLimiter, async (req, res) => {
  const userId = uid(req);
  const removed = await Address.findOneAndDelete({ _id: idParam(req), userId }).lean<IAddress>();
  if (!removed) throw notFound('Address');
  if (removed.isDefault) {
    const next = await Address.findOne({ userId }).sort({ updatedAt: -1 });
    if (next) await Address.updateOne({ _id: next._id }, { $set: { isDefault: true } });
  }
  res.json({ ok: true });
});
