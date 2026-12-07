import { Schema, model, type Types } from 'mongoose';
import type { HomepageSectionKey } from '@jan/shared';
import { imageSubSchema, type IImage } from './catalog';

export interface IBanner {
  _id: Types.ObjectId;
  eyebrow: string | null;
  headline: string;
  accent: string | null;
  description: string;
  image: IImage;
  mobileImage: IImage | null;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string | null;
  secondaryCtaHref: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
const bannerSchema = new Schema<IBanner>(
  {
    eyebrow: { type: String, default: null },
    headline: { type: String, required: true },
    accent: { type: String, default: null },
    description: { type: String, default: '' },
    image: { type: imageSubSchema, required: true },
    mobileImage: { type: imageSubSchema, default: null },
    ctaLabel: { type: String, default: 'Shop now' },
    ctaHref: { type: String, default: '/products' },
    secondaryCtaLabel: { type: String, default: null },
    secondaryCtaHref: { type: String, default: null },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
bannerSchema.index({ isActive: 1, sortOrder: 1 });
export const Banner = model<IBanner>('Banner', bannerSchema);

export interface IHomepageSection {
  _id: Types.ObjectId;
  key: HomepageSectionKey;
  isVisible: boolean;
  order: number;
  eyebrow: string | null;
  title: string | null;
  accent: string | null;
  subtitle: string | null;
  limit: number;
  productIds: Types.ObjectId[];
  reviewIds: Types.ObjectId[];
  items: { title: string; description: string; icon: string }[];
  ctaLabel: string | null;
  ctaHref: string | null;
  image: IImage | null;
  updatedAt: Date;
}
const homepageSectionSchema = new Schema<IHomepageSection>(
  {
    key: { type: String, required: true },
    isVisible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    eyebrow: { type: String, default: null },
    title: { type: String, default: null },
    accent: { type: String, default: null },
    subtitle: { type: String, default: null },
    limit: { type: Number, default: 8 },
    productIds: { type: [Schema.Types.ObjectId], default: [] },
    reviewIds: { type: [Schema.Types.ObjectId], default: [] },
    items: [{ _id: false, title: String, description: String, icon: String }],
    ctaLabel: { type: String, default: null },
    ctaHref: { type: String, default: null },
    image: { type: imageSubSchema, default: null },
  },
  { timestamps: true },
);
homepageSectionSchema.index({ key: 1 }, { unique: true });
export const HomepageSection = model<IHomepageSection>('HomepageSection', homepageSectionSchema);

/** Singleton settings document (`_id: 'store'`). */
export interface IStoreSettings {
  _id: string;
  store: {
    storeName: string;
    tagline: string;
    description: string;
    logo: IImage | null;
    favicon: IImage | null;
    announcement: string | null;
    seoTitle: string;
    seoDescription: string;
    theme: { accent: string; unreadTone: string; readTone: string };
  };
  contact: {
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    supportHours: string | null;
    instagram: string | null;
    facebook: string | null;
    youtube: string | null;
    x: string | null;
  };
  delivery: {
    deliveryEnabled: boolean;
    freeDeliveryThreshold: number;
    deliveryCharge: number;
    minimumOrderAmount: number;
    estimatedDeliveryText: string;
    coverageNote: string;
  };
  policy: {
    allowReturns: boolean;
    allowReplacements: boolean;
    returnWindowHours: number;
    requireImagesForDamage: boolean;
    policyNote: string;
  };
  updatedAt: Date;
}
const settingsSchema = new Schema<IStoreSettings>(
  {
    _id: { type: String, required: true },
    store: { type: Schema.Types.Mixed, required: true },
    contact: { type: Schema.Types.Mixed, required: true },
    delivery: { type: Schema.Types.Mixed, required: true },
    policy: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false },
);
export const StoreSettings = model<IStoreSettings>('StoreSettings', settingsSchema);

export interface INewsletterSubscriber {
  _id: Types.ObjectId;
  email: string;
  source: string;
  createdAt: Date;
}
const newsletterSchema = new Schema<INewsletterSubscriber>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    source: { type: String, default: 'footer' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
newsletterSchema.index({ email: 1 }, { unique: true });
export const NewsletterSubscriber = model<INewsletterSubscriber>('NewsletterSubscriber', newsletterSchema);

export interface IContactMessage {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone: string | null;
  topic: string;
  message: string;
  status: 'new' | 'read' | 'archived';
  ip: string | null;
  createdAt: Date;
}
const contactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, default: null },
    topic: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['new', 'read', 'archived'], default: 'new' },
    ip: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
contactMessageSchema.index({ status: 1, createdAt: -1 });
export const ContactMessage = model<IContactMessage>('ContactMessage', contactMessageSchema);
