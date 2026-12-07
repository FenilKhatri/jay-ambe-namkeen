import { Types, type ClientSession } from 'mongoose';
import type { CursorPage, ProductCardDTO, ProductFacets, ProductListQuery } from '@jan/shared';
import { decodeCursor, encodeCursor } from '../../lib/http';
import { escapeRegex } from '../../lib/crypto';
import { Category, Product, type ICategory } from '../../models/catalog';
import { toCategoryDTO, toProductCard, toProductDetail, type PopulatedProduct } from './catalog.mapper';

const CATEGORY_FIELDS = 'name slug';

type SortSpec = { field: 'createdAt' | 'minPrice' | 'salesCount' | 'ratingAverage'; dir: 1 | -1 };
const SORTS: Record<ProductListQuery['sort'], SortSpec> = {
  newest: { field: 'createdAt', dir: -1 },
  price_asc: { field: 'minPrice', dir: 1 },
  price_desc: { field: 'minPrice', dir: -1 },
  popular: { field: 'salesCount', dir: -1 },
  rating: { field: 'ratingAverage', dir: -1 },
};

interface Cursor {
  v: string | number;
  id: string;
}
const isCursor = (v: unknown): v is Cursor =>
  typeof v === 'object' && v !== null && 'id' in v && 'v' in v && typeof v.id === 'string' && Types.ObjectId.isValid(v.id) && (typeof v.v === 'string' || typeof v.v === 'number');

export async function activeCategoryIds(): Promise<Types.ObjectId[]> {
  const cats = await Category.find({ isActive: true }).select('_id').lean();
  return cats.map((c) => c._id);
}

export async function listProducts(query: ProductListQuery): Promise<CursorPage<ProductCardDTO>> {
  const filter: Record<string, unknown> = { status: 'active' };
  const categoryIds = await activeCategoryIds();

  if (query.category) {
    const cat = await Category.findOne({ slug: query.category, isActive: true }).select('_id').lean();
    if (!cat) return { items: [], nextCursor: null };
    filter.categoryId = cat._id;
  } else {
    filter.categoryId = { $in: categoryIds };
  }
  if (query.q && query.q.length >= 1) filter.searchText = { $regex: escapeRegex(query.q.toLowerCase()) };
  if (query.minPrice != null || query.maxPrice != null) {
    const range: Record<string, number> = {};
    if (query.minPrice != null) range.$gte = query.minPrice;
    if (query.maxPrice != null) range.$lte = query.maxPrice;
    filter.minPrice = range;
  }
  if (query.pack) filter.packKeys = query.pack;
  if (query.rating) filter.ratingAverage = { $gte: query.rating };
  if (query.inStock) filter.inStock = true;

  const sort = SORTS[query.sort];
  const cursor = decodeCursor(query.cursor, isCursor);
  if (cursor) {
    const value = sort.field === 'createdAt' ? new Date(String(cursor.v)) : Number(cursor.v);
    const op = sort.dir === 1 ? '$gt' : '$lt';
    const id = new Types.ObjectId(cursor.id);
    filter.$or = [{ [sort.field]: { [op]: value } }, { [sort.field]: value, _id: { [op]: id } }];
  }

  const docs = await Product.find(filter)
    .sort({ [sort.field]: sort.dir, _id: sort.dir })
    .limit(query.limit + 1)
    .populate('categoryId', CATEGORY_FIELDS)
    .lean<PopulatedProduct[]>();

  const hasMore = docs.length > query.limit;
  const page = hasMore ? docs.slice(0, query.limit) : docs;
  const last = page.at(-1);
  const nextCursor =
    hasMore && last
      ? encodeCursor({ v: sort.field === 'createdAt' ? last.createdAt.toISOString() : last[sort.field], id: last._id.toString() })
      : null;
  return { items: page.map(toProductCard), nextCursor };
}

export async function getFacets(): Promise<ProductFacets> {
  const categoryIds = await activeCategoryIds();
  const match = { status: 'active' as const, categoryId: { $in: categoryIds } };
  const [packs, range] = await Promise.all([
    Product.distinct('packKeys', match),
    Product.aggregate<{ min: number; max: number }>([{ $match: match }, { $group: { _id: null, min: { $min: '$minPrice' }, max: { $max: '$minPrice' } } }]),
  ]);
  const weight = (k: string) => {
    const m = /^(\d+(?:\.\d+)?)(g|kg|ml|l|pcs)$/.exec(k);
    if (!m) return 0;
    const n = Number(m[1]);
    return m[2] === 'kg' || m[2] === 'l' ? n * 1000 : n;
  };
  return {
    packSizes: (packs as string[]).sort((a, b) => weight(a) - weight(b)),
    priceRange: { min: range[0]?.min ?? 0, max: range[0]?.max ?? 0 },
  };
}

export async function getProductBySlug(slug: string) {
  const product = await Product.findOne({ slug, status: 'active' }).populate('categoryId', `${CATEGORY_FIELDS} isActive`).lean<PopulatedProduct>();
  if (!product) return null;
  const cat = product.categoryId;
  if (cat && 'isActive' in cat && cat.isActive === false) return null;
  return toProductDetail(product);
}

export async function getRelatedProducts(productId: string, categoryId: string | null): Promise<{ similar: ProductCardDTO[]; recommended: ProductCardDTO[] }> {
  const categoryIds = await activeCategoryIds();
  const exclude = new Types.ObjectId(productId);
  const [similar, recommended] = await Promise.all([
    categoryId
      ? Product.find({ status: 'active', categoryId: new Types.ObjectId(categoryId), _id: { $ne: exclude } })
          .sort({ salesCount: -1, _id: -1 })
          .limit(4)
          .populate('categoryId', CATEGORY_FIELDS)
          .lean<PopulatedProduct[]>()
      : Promise.resolve([]),
    Product.find({
      status: 'active',
      _id: { $ne: exclude },
      categoryId: { $in: categoryIds.filter((c) => c.toString() !== categoryId) },
    })
      .sort({ isBestSeller: -1, salesCount: -1, ratingAverage: -1 })
      .limit(4)
      .populate('categoryId', CATEGORY_FIELDS)
      .lean<PopulatedProduct[]>(),
  ]);
  return { similar: similar.map(toProductCard), recommended: recommended.map(toProductCard) };
}

/** Active categories that currently contain at least one visible product. */
export async function listCategoriesWithProducts() {
  const cats = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean<ICategory[]>();
  if (cats.length === 0) return [];
  const counts = await Product.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { status: 'active', categoryId: { $in: cats.map((c) => c._id) } } },
    { $group: { _id: '$categoryId', count: { $sum: 1 } } },
  ]);
  const byId = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return cats.map((c) => toCategoryDTO(c, byId.get(c._id.toString()) ?? 0)).filter((c) => c.productCount > 0);
}

export async function getCategoryBySlug(slug: string) {
  const cat = await Category.findOne({ slug, isActive: true }).lean<ICategory>();
  if (!cat) return null;
  const count = await Product.countDocuments({ status: 'active', categoryId: cat._id });
  return toCategoryDTO(cat, count);
}

/** Recomputes the in-stock flag after stock movements (runs inside the caller's transaction). */
export async function refreshStockFlags(productIds: Types.ObjectId[], session?: ClientSession): Promise<void> {
  if (productIds.length === 0) return;
  await Product.updateMany(
    { _id: { $in: productIds } },
    [
      {
        $set: {
          inStock: {
            $anyElementTrue: [{ $map: { input: '$variants', as: 'v', in: { $and: ['$$v.isActive', { $gt: ['$$v.stock', 0] }] } } }],
          },
        },
      },
    ],
    { session, updatePipeline: true },
  );
}
