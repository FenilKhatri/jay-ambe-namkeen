import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import {
  adminProductListQuerySchema,
  categoryInputSchema,
  formatPackSize,
  objectIdSchema,
  productInputSchema,
  slugify,
  type ProductInput,
} from '@jan/shared';
import { escapeRegex } from '../../lib/crypto';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { idParam, parseBody, parseQuery } from '../../lib/http';
import { CACHE_TAGS, revalidateStorefront } from '../../lib/revalidate';
import { getAuth, requirePermission } from '../../middleware/auth';
import { Category, Product, type ICategory, type IProduct } from '../../models/catalog';
import { recordAudit } from '../audit/audit.service';
import { computeProductAggregates, toVariantDTO } from '../catalog/catalog.mapper';
import { assertKnownImages } from '../uploads/upload.service';

export const catalogAdminRouter = Router();

async function uniqueSlug(model: typeof Product | typeof Category, desired: string, excludeId?: string): Promise<string> {
  const base = slugify(desired) || 'item';
  let slug = base;
  for (let i = 2; i < 50; i += 1) {
    const filter: Record<string, unknown> = { slug };
    if (excludeId) filter._id = { $ne: new Types.ObjectId(excludeId) };
    const taken = await (model as typeof Product).exists(filter);
    if (!taken) return slug;
    slug = `${base}-${i}`;
  }
  throw conflict('Could not generate a unique URL slug');
}

function toAdminProduct(p: IProduct & { categoryId: Types.ObjectId | Pick<ICategory, '_id' | 'name'> }) {
  const cat = p.categoryId;
  return {
    id: p._id.toString(),
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    ingredients: p.ingredients,
    highlights: p.highlights,
    storage: p.storage,
    shelfLife: p.shelfLife,
    categoryId: 'name' in cat ? cat._id.toString() : cat.toString(),
    categoryName: 'name' in cat ? cat.name : null,
    images: p.images,
    variants: p.variants.map((v) => ({
      _id: v._id.toString(),
      sku: v.sku,
      packSize: v.packSize,
      price: v.price,
      salePrice: v.salePrice,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold,
      isActive: v.isActive,
      packLabel: toVariantDTO(v).packLabel,
    })),
    status: p.status,
    isActive: p.status === 'active',
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    showOnHomepage: p.showOnHomepage,
    homepageOrder: p.homepageOrder,
    sortOrder: p.sortOrder,
    tags: p.tags,
    seo: p.seo,
    minPrice: p.minPrice,
    inStock: p.inStock,
    totalStock: p.variants.reduce((n, v) => n + v.stock, 0),
    salesCount: p.salesCount,
    ratingAverage: p.ratingAverage,
    ratingCount: p.ratingCount,
    updatedAt: p.updatedAt.toISOString(),
  };
}

function buildProductDoc(input: ProductInput) {
  const variants = input.variants.map((v) => ({
    _id: v._id ? new Types.ObjectId(v._id) : new Types.ObjectId(),
    sku: v.sku,
    packSize: v.packSize,
    price: v.price,
    salePrice: v.salePrice ?? null,
    stock: v.stock,
    lowStockThreshold: v.lowStockThreshold,
    isActive: v.isActive,
  }));
  return {
    name: input.name,
    shortDescription: input.shortDescription,
    description: input.description,
    ingredients: input.ingredients,
    highlights: input.highlights,
    storage: input.storage ?? null,
    shelfLife: input.shelfLife ?? null,
    categoryId: new Types.ObjectId(input.categoryId),
    images: input.images,
    variants,
    status: (input.isActive ? 'active' : 'inactive') as IProduct['status'],
    isFeatured: input.isFeatured,
    isBestSeller: input.isBestSeller,
    showOnHomepage: input.showOnHomepage,
    homepageOrder: input.homepageOrder,
    sortOrder: input.sortOrder,
    tags: input.tags,
    seo: input.seo,
    ...computeProductAggregates({ name: input.name, shortDescription: input.shortDescription, tags: input.tags, variants }),
  };
}

/** Blank SKUs keep the pack's current one, or get a generated `JA-XXXXXXXX`. */
function fillSkus(variants: { _id?: string; sku: string }[], existing: IProduct['variants'] = []): void {
  for (const v of variants) {
    if (v.sku) continue;
    v.sku = existing.find((e) => v._id && e._id.toString() === v._id)?.sku ?? `JA-${randomBytes(4).toString('hex').toUpperCase()}`;
  }
}

async function assertSkusFree(skus: string[], excludeProductId?: string): Promise<void> {
  const filter: Record<string, unknown> = { 'variants.sku': { $in: skus } };
  if (excludeProductId) filter._id = { $ne: new Types.ObjectId(excludeProductId) };
  const clash = await Product.findOne(filter).select('name variants.sku').lean<Pick<IProduct, 'name' | 'variants'>>();
  if (clash) {
    const sku = clash.variants.find((v) => skus.includes(v.sku))?.sku;
    throw badRequest(`SKU ${sku ?? ''} is already used by “${clash.name}”`, { variants: 'Duplicate SKU' });
  }
}

/* ---------- Products ---------- */

catalogAdminRouter.get('/products', requirePermission('catalog.read'), async (req, res) => {
  const q = parseQuery(req, adminProductListQuerySchema);
  const filter: Record<string, unknown> = {};
  if (q.status !== 'all') filter.status = q.status;
  else filter.status = { $ne: 'archived' };
  if (q.category) filter.categoryId = new Types.ObjectId(q.category);
  if (q.q) filter.$or = [{ searchText: { $regex: escapeRegex(q.q.toLowerCase()) } }, { 'variants.sku': { $regex: escapeRegex(q.q.toUpperCase()) } }];
  if (q.stock === 'out') filter.inStock = false;
  if (q.stock === 'low') filter.$expr = { $anyElementTrue: [{ $map: { input: '$variants', as: 'v', in: { $lte: ['$$v.stock', '$$v.lowStockThreshold'] } } }] };
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ sortOrder: 1, createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate('categoryId', 'name').lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ items: items.map((p) => toAdminProduct(p as Parameters<typeof toAdminProduct>[0])), page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) });
});

catalogAdminRouter.get('/products/options', requirePermission('catalog.read'), async (_req, res) => {
  const items = await Product.find({ status: { $ne: 'archived' } }).sort({ name: 1 }).select('name slug status images').limit(500).lean();
  res.json({ items: items.map((p) => ({ id: p._id.toString(), name: p.name, slug: p.slug, status: p.status, image: p.images[0] ?? null })) });
});

catalogAdminRouter.get('/products/:id', requirePermission('catalog.read'), async (req, res) => {
  const p = await Product.findById(idParam(req)).populate('categoryId', 'name').lean();
  if (!p) throw notFound('Product');
  res.json({ product: toAdminProduct(p as Parameters<typeof toAdminProduct>[0]) });
});

catalogAdminRouter.post('/products', requirePermission('catalog.write'), async (req, res) => {
  const auth = getAuth(req);
  const input = parseBody(req, productInputSchema);
  if (!(await Category.exists({ _id: input.categoryId }))) throw badRequest('Choose a valid category', { categoryId: 'Invalid category' });
  await assertKnownImages(input.images.map((i) => i.url));
  fillSkus(input.variants);
  await assertSkusFree(input.variants.map((v) => v.sku));
  const doc = buildProductDoc(input);
  const slug = await uniqueSlug(Product, input.slug ?? input.name);
  const created = await Product.create({ ...doc, slug });
  await recordAudit(auth, {
    action: 'product.created',
    targetType: 'product',
    targetId: created._id.toString(),
    summary: `Created product “${created.name}”`,
    metadata: { variants: doc.variants.map((v) => ({ sku: v.sku, price: v.price, salePrice: v.salePrice, stock: v.stock })) },
    req,
  });
  revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.home]);
  const fresh = await Product.findById(created._id).populate('categoryId', 'name').lean();
  res.status(201).json({ product: toAdminProduct(fresh as Parameters<typeof toAdminProduct>[0]) });
});

catalogAdminRouter.put('/products/:id', requirePermission('catalog.write'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const input = parseBody(req, productInputSchema);
  const existing = await Product.findById(id).lean<IProduct>();
  if (!existing) throw notFound('Product');
  if (!(await Category.exists({ _id: input.categoryId }))) throw badRequest('Choose a valid category', { categoryId: 'Invalid category' });
  await assertKnownImages(input.images.map((i) => i.url), existing.images.map((i) => i.url));
  fillSkus(input.variants, existing.variants);
  await assertSkusFree(input.variants.map((v) => v.sku), id);
  const known = new Set(existing.variants.map((v) => v._id.toString()));
  if (input.variants.some((v) => v._id && !known.has(v._id))) throw badRequest('A pack size does not belong to this product');

  const doc = buildProductDoc(input);
  const slug = input.slug && input.slug !== existing.slug ? await uniqueSlug(Product, input.slug, id) : existing.slug;
  if (existing.status === 'archived') doc.status = 'archived';
  await Product.updateOne({ _id: id }, { $set: { ...doc, slug } });

  const changes = doc.variants.flatMap((v) => {
    const before = existing.variants.find((e) => e._id.equals(v._id));
    if (!before) return [{ sku: v.sku, change: 'added', price: v.price, stock: v.stock }];
    const diff: Record<string, unknown> = { sku: v.sku };
    if (before.price !== v.price) diff.price = [before.price, v.price];
    if ((before.salePrice ?? null) !== v.salePrice) diff.salePrice = [before.salePrice, v.salePrice];
    if (before.stock !== v.stock) diff.stock = [before.stock, v.stock];
    return Object.keys(diff).length > 1 ? [diff] : [];
  });
  const removed = existing.variants.filter((e) => !doc.variants.some((v) => v._id.equals(e._id))).map((e) => e.sku);
  await recordAudit(auth, {
    action: 'product.updated',
    targetType: 'product',
    targetId: id,
    summary: `Updated product “${input.name}”${changes.length ? ` (${changes.length} pack change${changes.length > 1 ? 's' : ''})` : ''}`,
    metadata: { variantChanges: changes, removedSkus: removed, status: doc.status },
    req,
  });
  revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.home, CACHE_TAGS.product(existing.slug), CACHE_TAGS.product(slug)]);
  const fresh = await Product.findById(id).populate('categoryId', 'name').lean();
  res.json({ product: toAdminProduct(fresh as Parameters<typeof toAdminProduct>[0]) });
});

catalogAdminRouter.patch('/products/:id/stock', requirePermission('catalog.write'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const { variantId, stock } = parseBody(req, z.strictObject({ variantId: objectIdSchema, stock: z.number().int().min(0).max(1_000_000) }));
  const before = await Product.findOne({ _id: id, 'variants._id': variantId }).lean<IProduct>();
  const variant = before?.variants.find((v) => v._id.toString() === variantId);
  if (!before || !variant) throw notFound('Pack size');
  await Product.updateOne({ _id: id, 'variants._id': variantId }, { $set: { 'variants.$.stock': stock } });
  const after = await Product.findById(id).lean<IProduct>();
  if (after) await Product.updateOne({ _id: id }, { $set: computeProductAggregates(after) });
  await recordAudit(auth, {
    action: 'product.stock_changed',
    targetType: 'product',
    targetId: id,
    summary: `${before.name} · ${formatPackSize(variant.packSize.value, variant.packSize.unit)} stock ${variant.stock} → ${stock}`,
    metadata: { sku: variant.sku, from: variant.stock, to: stock },
    req,
  });
  revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.product(before.slug)]);
  res.json({ ok: true });
});

/** Products are archived, never hard-deleted, so historical orders and reviews stay intact. */
catalogAdminRouter.post('/products/:id/archive', requirePermission('catalog.write'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const { archived } = parseBody(req, z.strictObject({ archived: z.boolean() }));
  const set: Record<string, unknown> = archived ? { status: 'archived', isFeatured: false, showOnHomepage: false } : { status: 'inactive' };
  const p = await Product.findByIdAndUpdate(id, { $set: set }, { returnDocument: 'after' }).lean<IProduct>();
  if (!p) throw notFound('Product');
  await recordAudit(auth, { action: archived ? 'product.archived' : 'product.restored', targetType: 'product', targetId: id, summary: `${archived ? 'Archived' : 'Restored'} “${p.name}”`, req });
  revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.home, CACHE_TAGS.product(p.slug)]);
  res.json({ ok: true });
});

/* ---------- Categories ---------- */

catalogAdminRouter.get('/categories', requirePermission('catalog.read'), async (_req, res) => {
  const cats = await Category.find().sort({ sortOrder: 1, name: 1 }).lean<ICategory[]>();
  const counts = await Product.aggregate<{ _id: Types.ObjectId; total: number; active: number }>([
    { $match: { status: { $ne: 'archived' } } },
    { $group: { _id: '$categoryId', total: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } } } },
  ]);
  const byId = new Map(counts.map((c) => [c._id.toString(), c]));
  res.json({
    items: cats.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      slug: c.slug,
      description: c.description,
      image: c.image,
      sortOrder: c.sortOrder,
      isActive: c.isActive,
      seo: c.seo,
      productCount: byId.get(c._id.toString())?.total ?? 0,
      activeProductCount: byId.get(c._id.toString())?.active ?? 0,
    })),
  });
});

catalogAdminRouter.post('/categories', requirePermission('catalog.write'), async (req, res) => {
  const auth = getAuth(req);
  const input = parseBody(req, categoryInputSchema);
  if (input.image) await assertKnownImages([input.image.url]);
  const slug = await uniqueSlug(Category, input.slug ?? input.name);
  const created = await Category.create({ ...input, slug });
  await recordAudit(auth, { action: 'category.created', targetType: 'category', targetId: created._id.toString(), summary: `Created category “${created.name}”`, req });
  revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.home]);
  res.status(201).json({ id: created._id.toString() });
});

catalogAdminRouter.put('/categories/:id', requirePermission('catalog.write'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const input = parseBody(req, categoryInputSchema);
  const existing = await Category.findById(id).lean<ICategory>();
  if (!existing) throw notFound('Category');
  if (input.image) await assertKnownImages([input.image.url], existing.image ? [existing.image.url] : []);
  const slug = input.slug && input.slug !== existing.slug ? await uniqueSlug(Category, input.slug, id) : existing.slug;
  await Category.updateOne({ _id: id }, { $set: { ...input, slug } });
  await recordAudit(auth, { action: 'category.updated', targetType: 'category', targetId: id, summary: `Updated category “${input.name}”`, req });
  revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.home, CACHE_TAGS.category(existing.slug), CACHE_TAGS.category(slug)]);
  res.json({ ok: true });
});

/**
 * Deleting a category that still has products requires an explicit reassignment target,
 * so products are never orphaned.
 */
catalogAdminRouter.delete('/categories/:id', requirePermission('catalog.write'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const { reassignTo } = parseQuery(req, z.object({ reassignTo: objectIdSchema.optional() }));
  const existing = await Category.findById(id).lean<ICategory>();
  if (!existing) throw notFound('Category');
  const count = await Product.countDocuments({ categoryId: existing._id });
  if (count > 0) {
    if (!reassignTo) throw conflict(`This category has ${count} product(s). Choose a category to move them to first.`);
    if (reassignTo === id || !(await Category.exists({ _id: reassignTo }))) throw badRequest('Choose a different, existing category');
    await Product.updateMany({ categoryId: existing._id }, { $set: { categoryId: new Types.ObjectId(reassignTo) } });
  }
  await Category.deleteOne({ _id: id });
  await recordAudit(auth, { action: 'category.deleted', targetType: 'category', targetId: id, summary: `Deleted category “${existing.name}”${count ? ` (moved ${count} products)` : ''}`, metadata: { reassignTo: reassignTo ?? null }, req });
  revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.home, CACHE_TAGS.category(existing.slug)]);
  res.json({ ok: true });
});
