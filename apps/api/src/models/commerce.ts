import { Schema, model, type Types } from 'mongoose';
import type { OrderStatus, PaymentMethod, PaymentStatus, PackUnit } from '@jan/shared';
import { imageSubSchema, type IImage } from './catalog';

export interface ICartItem {
  _id: Types.ObjectId;
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  quantity: number;
  addedAt: Date;
}

export interface ICart {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  items: ICartItem[];
  couponCode: string | null;
  updatedAt: Date;
}

const cartSchema = new Schema<ICart>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        variantId: { type: Schema.Types.ObjectId, required: true },
        quantity: { type: Number, required: true, min: 1 },
        addedAt: { type: Date, default: () => new Date() },
      },
    ],
    couponCode: { type: String, default: null },
  },
  { timestamps: true },
);
cartSchema.index({ userId: 1 }, { unique: true });
export const Cart = model<ICart>('Cart', cartSchema);

export interface IWishlist {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  productId: Types.ObjectId;
  createdAt: Date;
}
const wishlistSchema = new Schema<IWishlist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
wishlistSchema.index({ userId: 1, productId: 1 }, { unique: true });
wishlistSchema.index({ userId: 1, createdAt: -1 });
export const Wishlist = model<IWishlist>('Wishlist', wishlistSchema);

export interface ICoupon {
  _id: Types.ObjectId;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  maxDiscount: number | null;
  minOrderAmount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  perUserLimit: number;
  usedCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, uppercase: true, trim: true },
    description: { type: String, default: '' },
    discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
    value: { type: Number, required: true },
    maxDiscount: { type: Number, default: null },
    minOrderAmount: { type: Number, default: 0 },
    startsAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    usageLimit: { type: Number, default: null },
    perUserLimit: { type: Number, default: 1 },
    usedCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
couponSchema.index({ code: 1 }, { unique: true });
export const Coupon = model<ICoupon>('Coupon', couponSchema);

export interface ICouponRedemption {
  _id: Types.ObjectId;
  couponId: Types.ObjectId;
  userId: Types.ObjectId;
  orderId: Types.ObjectId;
  discount: number;
  releasedAt: Date | null;
}
const couponRedemptionSchema = new Schema<ICouponRedemption>(
  {
    couponId: { type: Schema.Types.ObjectId, ref: 'Coupon', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    discount: { type: Number, required: true },
    releasedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
couponRedemptionSchema.index({ couponId: 1, userId: 1, releasedAt: 1 });
couponRedemptionSchema.index({ orderId: 1 }, { unique: true });
export const CouponRedemption = model<ICouponRedemption>('CouponRedemption', couponRedemptionSchema);

export interface IServiceArea {
  _id: Types.ObjectId;
  pincode: string;
  locality: string;
  city: string;
  isActive: boolean;
  deliveryChargeOverride: number | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}
const serviceAreaSchema = new Schema<IServiceArea>(
  {
    pincode: { type: String, required: true },
    locality: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
    deliveryChargeOverride: { type: Number, default: null },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);
serviceAreaSchema.index({ pincode: 1, locality: 1 }, { unique: true });
serviceAreaSchema.index({ isActive: 1, pincode: 1 });
export const ServiceArea = model<IServiceArea>('ServiceArea', serviceAreaSchema);

export interface IOrderItem {
  _id: Types.ObjectId;
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  name: string;
  slug: string;
  sku: string;
  packSize: { value: number; unit: PackUnit };
  packLabel: string;
  image: IImage | null;
  mrp: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface IStatusEvent {
  from: OrderStatus | null;
  to: OrderStatus;
  remarks: string | null;
  at: Date;
  actorId: Types.ObjectId | null;
  actorName: string | null;
  actorKind: 'customer' | 'admin' | 'system';
}

export interface IOrderPayment {
  status: PaymentStatus;
  preferredMethod: PaymentMethod | null;
  method: PaymentMethod | null;
  amountReceived: number | null;
  reference: string | null;
  remarks: string | null;
  confirmedAt: Date | null;
  confirmedBy: Types.ObjectId | null;
  confirmedByName: string | null;
}

export interface IOrder {
  _id: Types.ObjectId;
  orderNumber: string;
  customerId: Types.ObjectId;
  idempotencyKey: string;
  status: OrderStatus;
  items: IOrderItem[];
  pricing: {
    mrpTotal: number;
    productDiscount: number;
    merchandiseSubtotal: number;
    couponDiscount: number;
    deliveryCharge: number;
    total: number;
  };
  coupon: { code: string; discount: number; couponId: Types.ObjectId } | null;
  /** Immutable snapshot of the delivery address at the time of purchase. */
  address: {
    fullName: string;
    phone: string;
    whatsapp: string | null;
    line1: string;
    line2: string | null;
    area: string;
    city: string;
    state: string;
    pincode: string;
    landmark: string | null;
    location: { lat: number; lng: number } | null;
  };
  serviceAreaId: Types.ObjectId | null;
  instructions: string | null;
  payment: IOrderPayment;
  /** Status history is embedded: it is small, bounded and always read with the order. */
  history: IStatusEvent[];
  cancelReason: string | null;
  deliveredAt: Date | null;
  returnEligibleUntil: Date | null;
  stockRestored: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    idempotencyKey: { type: String, required: true },
    status: { type: String, required: true, default: 'new' },
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        variantId: { type: Schema.Types.ObjectId, required: true },
        name: { type: String, required: true },
        slug: { type: String, required: true },
        sku: { type: String, required: true },
        packSize: { value: Number, unit: String },
        packLabel: { type: String, required: true },
        image: { type: imageSubSchema, default: null },
        mrp: { type: Number, required: true },
        unitPrice: { type: Number, required: true },
        quantity: { type: Number, required: true },
        lineTotal: { type: Number, required: true },
      },
    ],
    pricing: {
      mrpTotal: Number,
      productDiscount: Number,
      merchandiseSubtotal: Number,
      couponDiscount: Number,
      deliveryCharge: Number,
      total: Number,
    },
    coupon: {
      type: new Schema({ code: String, discount: Number, couponId: Schema.Types.ObjectId }, { _id: false }),
      default: null,
    },
    address: {
      fullName: String,
      phone: String,
      whatsapp: { type: String, default: null },
      line1: String,
      line2: { type: String, default: null },
      area: String,
      city: String,
      state: String,
      pincode: String,
      landmark: { type: String, default: null },
      location: { type: new Schema({ lat: Number, lng: Number }, { _id: false }), default: null },
    },
    serviceAreaId: { type: Schema.Types.ObjectId, ref: 'ServiceArea', default: null },
    instructions: { type: String, default: null },
    payment: {
      status: { type: String, default: 'pending' },
      preferredMethod: { type: String, default: null },
      method: { type: String, default: null },
      amountReceived: { type: Number, default: null },
      reference: { type: String, default: null },
      remarks: { type: String, default: null },
      confirmedAt: { type: Date, default: null },
      confirmedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      confirmedByName: { type: String, default: null },
    },
    history: [
      {
        _id: false,
        from: { type: String, default: null },
        to: { type: String, required: true },
        remarks: { type: String, default: null },
        at: { type: Date, default: () => new Date() },
        actorId: { type: Schema.Types.ObjectId, default: null },
        actorName: { type: String, default: null },
        actorKind: { type: String, enum: ['customer', 'admin', 'system'], required: true },
      },
    ],
    cancelReason: { type: String, default: null },
    deliveredAt: { type: Date, default: null },
    returnEligibleUntil: { type: Date, default: null },
    stockRestored: { type: Boolean, default: false },
  },
  { timestamps: true },
);
orderSchema.index({ orderNumber: 1 }, { unique: true });
orderSchema.index({ customerId: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ customerId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ 'payment.status': 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'items.productId': 1, customerId: 1 });
export const Order = model<IOrder>('Order', orderSchema);

export interface ICounter {
  _id: string;
  seq: number;
}
const counterSchema = new Schema<ICounter>({ _id: { type: String, required: true }, seq: { type: Number, default: 0 } });
export const Counter = model<ICounter>('Counter', counterSchema);
