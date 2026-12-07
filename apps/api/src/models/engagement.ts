import { Schema, model, type Types } from 'mongoose';
import type {
  FeedbackKind,
  NotificationAudience,
  NotificationType,
  ReturnKind,
  ReturnReason,
  ReturnStatus,
  ReviewStatus,
  SupportCategory,
  SupportPriority,
  SupportStatus,
} from '@jan/shared';
import { imageSubSchema, type IImage } from './catalog';

export interface IReview {
  _id: Types.ObjectId;
  productId: Types.ObjectId;
  userId: Types.ObjectId;
  orderId: Types.ObjectId;
  authorName: string;
  rating: number;
  title: string | null;
  body: string;
  status: ReviewStatus;
  verifiedPurchase: boolean;
  showOnHomepage: boolean;
  moderatedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}
const reviewSchema = new Schema<IReview>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    authorName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: null },
    body: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    verifiedPurchase: { type: Boolean, default: true },
    showOnHomepage: { type: Boolean, default: false },
    moderatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);
reviewSchema.index({ productId: 1, userId: 1 }, { unique: true });
reviewSchema.index({ productId: 1, status: 1, createdAt: -1 });
reviewSchema.index({ status: 1, createdAt: -1 });
reviewSchema.index({ showOnHomepage: 1, status: 1 });
export const Review = model<IReview>('Review', reviewSchema);

/**
 * Order rating, seller feedback and delivery feedback are separate records (one per
 * order per kind) rather than fields of a single review, so each can be reported on.
 */
export interface IOrderFeedback {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  userId: Types.ObjectId;
  kind: FeedbackKind;
  rating: number;
  comment: string | null;
  createdAt: Date;
}
const orderFeedbackSchema = new Schema<IOrderFeedback>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['order', 'seller', 'delivery'], required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: null },
  },
  { timestamps: true },
);
orderFeedbackSchema.index({ orderId: 1, kind: 1 }, { unique: true });
orderFeedbackSchema.index({ kind: 1, createdAt: -1 });
export const OrderFeedback = model<IOrderFeedback>('OrderFeedback', orderFeedbackSchema);

export interface IReturnRequest {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  orderNumber: string;
  customerId: Types.ObjectId;
  kind: ReturnKind;
  reason: ReturnReason;
  details: string;
  items: { itemId: Types.ObjectId; name: string; packLabel: string; quantity: number }[];
  images: IImage[];
  status: ReturnStatus;
  resolutionNote: string | null;
  decidedBy: Types.ObjectId | null;
  restocked: boolean;
  createdAt: Date;
  updatedAt: Date;
}
const returnRequestSchema = new Schema<IReturnRequest>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    orderNumber: { type: String, required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['return', 'replacement'], required: true },
    reason: { type: String, required: true },
    details: { type: String, required: true },
    items: [{ _id: false, itemId: Schema.Types.ObjectId, name: String, packLabel: String, quantity: Number }],
    images: { type: [imageSubSchema], default: [] },
    status: { type: String, enum: ['requested', 'approved', 'rejected', 'completed'], default: 'requested' },
    resolutionNote: { type: String, default: null },
    decidedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    restocked: { type: Boolean, default: false },
  },
  { timestamps: true },
);
returnRequestSchema.index({ orderId: 1, createdAt: -1 });
returnRequestSchema.index({ status: 1, createdAt: -1 });
returnRequestSchema.index({ customerId: 1, createdAt: -1 });
export const ReturnRequest = model<IReturnRequest>('ReturnRequest', returnRequestSchema);

export interface INotification {
  _id: Types.ObjectId;
  recipientId: Types.ObjectId;
  audience: NotificationAudience;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  /** Unique per recipient: retries of the same event can never create duplicates. */
  dedupeKey: string;
  campaignId: Types.ObjectId | null;
  readAt: Date | null;
  starred: boolean;
  deletedAt: Date | null;
  meta: Record<string, string>;
  createdAt: Date;
}
const notificationSchema = new Schema<INotification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    audience: { type: String, enum: ['customer', 'admin'], required: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: null },
    dedupeKey: { type: String, required: true },
    campaignId: { type: Schema.Types.ObjectId, ref: 'NotificationCampaign', default: null },
    readAt: { type: Date, default: null },
    starred: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    meta: { type: Map, of: String, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
notificationSchema.index({ recipientId: 1, dedupeKey: 1 }, { unique: true });
notificationSchema.index({ recipientId: 1, deletedAt: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ recipientId: 1, deletedAt: 1, readAt: 1 });
notificationSchema.index({ campaignId: 1, readAt: 1 });
export const Notification = model<INotification>('Notification', notificationSchema);

export interface INotificationCampaign {
  _id: Types.ObjectId;
  title: string;
  message: string;
  category: 'announcement' | 'promotion';
  link: string | null;
  audience: 'all' | 'specific' | 'selected';
  userIds: Types.ObjectId[];
  targetedCount: number;
  createdCount: number;
  status: 'sending' | 'completed' | 'failed';
  createdBy: Types.ObjectId;
  createdByName: string;
  completedAt: Date | null;
  createdAt: Date;
}
const campaignSchema = new Schema<INotificationCampaign>(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: { type: String, required: true },
    link: { type: String, default: null },
    audience: { type: String, enum: ['all', 'specific', 'selected'], required: true },
    userIds: { type: [Schema.Types.ObjectId], default: [] },
    targetedCount: { type: Number, default: 0 },
    createdCount: { type: Number, default: 0 },
    status: { type: String, enum: ['sending', 'completed', 'failed'], default: 'sending' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdByName: { type: String, required: true },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
campaignSchema.index({ createdAt: -1 });
export const NotificationCampaign = model<INotificationCampaign>('NotificationCampaign', campaignSchema);

export interface ISupportTicket {
  _id: Types.ObjectId;
  ticketNumber: string;
  customerId: Types.ObjectId;
  category: SupportCategory;
  subject: string;
  status: SupportStatus;
  priority: SupportPriority;
  orderId: Types.ObjectId | null;
  productId: Types.ObjectId | null;
  assigneeId: Types.ObjectId | null;
  lastMessageAt: Date;
  lastMessagePreview: string;
  unreadForCustomer: number;
  unreadForAdmin: number;
  /** Never serialised to customer-facing responses. */
  internalNotes: { _id: Types.ObjectId; body: string; authorId: Types.ObjectId; authorName: string; createdAt: Date }[];
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
const ticketSchema = new Schema<ISupportTicket>(
  {
    ticketNumber: { type: String, required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, required: true },
    subject: { type: String, required: true },
    status: { type: String, enum: ['open', 'pending', 'resolved'], default: 'open' },
    priority: { type: String, enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    lastMessageAt: { type: Date, default: () => new Date() },
    lastMessagePreview: { type: String, default: '' },
    unreadForCustomer: { type: Number, default: 0 },
    unreadForAdmin: { type: Number, default: 0 },
    internalNotes: [
      {
        body: { type: String, required: true },
        authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        authorName: { type: String, required: true },
        createdAt: { type: Date, default: () => new Date() },
      },
    ],
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
ticketSchema.index({ ticketNumber: 1 }, { unique: true });
ticketSchema.index({ customerId: 1, lastMessageAt: -1 });
ticketSchema.index({ status: 1, priority: 1, lastMessageAt: -1 });
ticketSchema.index({ assigneeId: 1, status: 1 });
export const SupportTicket = model<ISupportTicket>('SupportTicket', ticketSchema);

export interface ITicketMessage {
  _id: Types.ObjectId;
  ticketId: Types.ObjectId;
  senderId: Types.ObjectId;
  senderKind: 'customer' | 'admin';
  senderName: string;
  body: string;
  attachments: IImage[];
  readAt: Date | null;
  createdAt: Date;
}
const ticketMessageSchema = new Schema<ITicketMessage>(
  {
    ticketId: { type: Schema.Types.ObjectId, ref: 'SupportTicket', required: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    senderKind: { type: String, enum: ['customer', 'admin'], required: true },
    senderName: { type: String, required: true },
    body: { type: String, required: true },
    attachments: { type: [imageSubSchema], default: [] },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
ticketMessageSchema.index({ ticketId: 1, createdAt: 1 });
export const TicketMessage = model<ITicketMessage>('TicketMessage', ticketMessageSchema);

export interface IAuditLog {
  _id: Types.ObjectId;
  actorId: Types.ObjectId | null;
  actorName: string;
  actorEmail: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  ip: string | null;
  userAgent: string | null;
  createdAt: Date;
}
const auditLogSchema = new Schema<IAuditLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    actorName: { type: String, required: true },
    actorEmail: { type: String, default: null },
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: { type: String, default: null },
    summary: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ip: { type: String, default: null },
    userAgent: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

// Audit records are append-only at the application layer.
const blockMutation = () => {
  throw new Error('Audit log entries are immutable');
};
for (const op of ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'deleteOne', 'deleteMany', 'findOneAndDelete'] as const) {
  auditLogSchema.pre(op, blockMutation);
}
export const AuditLog = model<IAuditLog>('AuditLog', auditLogSchema);
