import { Schema, model, type Types } from 'mongoose';
import type { PackUnit } from '@jan/shared';

export interface IImage {
  url: string;
  publicId?: string;
  alt: string;
}

export const imageSubSchema = new Schema<IImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    alt: { type: String, default: '' },
  },
  { _id: false },
);

const seoSubSchema = new Schema(
  { title: { type: String }, description: { type: String } },
  { _id: false },
);

export interface ICategory {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  image: IImage | null;
  sortOrder: number;
  isActive: boolean;
  seo: { title?: string; description?: string };
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    image: { type: imageSubSchema, default: null },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    seo: { type: seoSubSchema, default: {} },
  },
  { timestamps: true },
);
categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ isActive: 1, sortOrder: 1 });

export const Category = model<ICategory>('Category', categorySchema);

export interface IVariant {
  _id: Types.ObjectId;
  sku: string;
  packSize: { value: number; unit: PackUnit };
  price: number;
  salePrice: number | null;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
}

const variantSchema = new Schema<IVariant>({
  sku: { type: String, required: true, uppercase: true, trim: true },
  packSize: {
    value: { type: Number, required: true },
    unit: { type: String, enum: ['g', 'kg', 'ml', 'l', 'pcs'], required: true },
  },
  price: { type: Number, required: true, min: 0 },
  salePrice: { type: Number, default: null },
  stock: { type: Number, required: true, min: 0 },
  lowStockThreshold: { type: Number, default: 5 },
  isActive: { type: Boolean, default: true },
});

export interface IProduct {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  ingredients: string[];
  highlights: string[];
  storage: string | null;
  shelfLife: string | null;
  categoryId: Types.ObjectId;
  images: IImage[];
  /**
   * Variants (pack sizes / SKUs) are embedded: they are bounded, always read with the
   * product, and embedding lets us decrement stock atomically with a positional update.
   */
  variants: IVariant[];
  status: 'active' | 'inactive' | 'archived';
  isFeatured: boolean;
  isBestSeller: boolean;
  showOnHomepage: boolean;
  homepageOrder: number;
  sortOrder: number;
  tags: string[];
  seo: { title?: string; description?: string };
  // Denormalised fields maintained by the catalog service for efficient listing queries.
  searchText: string;
  minPrice: number;
  maxPrice: number;
  inStock: boolean;
  packKeys: string[];
  ratingAverage: number;
  ratingCount: number;
  salesCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    shortDescription: { type: String, default: '' },
    description: { type: String, default: '' },
    ingredients: { type: [String], default: [] },
    highlights: { type: [String], default: [] },
    storage: { type: String, default: null },
    shelfLife: { type: String, default: null },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    images: { type: [imageSubSchema], default: [] },
    variants: { type: [variantSchema], default: [] },
    status: { type: String, enum: ['active', 'inactive', 'archived'], default: 'active' },
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    showOnHomepage: { type: Boolean, default: false },
    homepageOrder: { type: Number, default: 0 },
    sortOrder: { type: Number, default: 0 },
    tags: { type: [String], default: [] },
    seo: { type: seoSubSchema, default: {} },
    searchText: { type: String, default: '' },
    minPrice: { type: Number, default: 0 },
    maxPrice: { type: Number, default: 0 },
    inStock: { type: Boolean, default: false },
    packKeys: { type: [String], default: [] },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    salesCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

productSchema.index({ slug: 1 }, { unique: true });
// Unique across all products' embedded variants.
productSchema.index({ 'variants.sku': 1 }, { unique: true });
productSchema.index({ status: 1, createdAt: -1, _id: -1 });
productSchema.index({ status: 1, minPrice: 1, _id: 1 });
productSchema.index({ status: 1, salesCount: -1, _id: -1 });
productSchema.index({ status: 1, ratingAverage: -1, _id: -1 });
productSchema.index({ status: 1, categoryId: 1, createdAt: -1 });
productSchema.index({ status: 1, isFeatured: 1, sortOrder: 1 });
productSchema.index({ status: 1, showOnHomepage: 1, homepageOrder: 1 });
productSchema.index({ packKeys: 1 });

export const Product = model<IProduct>('Product', productSchema);

export interface IUpload {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  scope: 'catalog' | 'content' | 'support' | 'review' | 'return' | 'avatar';
  url: string;
  publicId: string;
  bytes: number;
  mime: string;
  createdAt: Date;
}

const uploadSchema = new Schema<IUpload>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    scope: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    bytes: { type: Number, required: true },
    mime: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
uploadSchema.index({ url: 1 }, { unique: true });
uploadSchema.index({ ownerId: 1, createdAt: -1 });

export const Upload = model<IUpload>('Upload', uploadSchema);
