export const NOTIFICATION_TYPES = [
  // admin-facing
  'customer_registered',
  'order_placed',
  'order_cancel_requested',
  'order_note',
  'support_request',
  'product_report',
  'product_review',
  'seller_feedback',
  'delivery_feedback',
  'return_requested',
  'replacement_requested',
  'payment_confirmed',
  // customer-facing
  'order_status',
  'payment_received',
  'return_status',
  'replacement_status',
  'support_reply',
  'review_update',
  // both
  'announcement',
  'promotion',
  'message',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const BROADCAST_CATEGORIES = ['announcement', 'promotion'] as const;
export type BroadcastCategory = (typeof BROADCAST_CATEGORIES)[number];

export const NOTIFICATION_AUDIENCES = ['customer', 'admin'] as const;
export type NotificationAudience = (typeof NOTIFICATION_AUDIENCES)[number];

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  customer_registered: 'New customer',
  order_placed: 'New order',
  order_cancel_requested: 'Cancellation',
  order_note: 'Order note',
  support_request: 'Support',
  product_report: 'Product report',
  product_review: 'Review',
  seller_feedback: 'Seller feedback',
  delivery_feedback: 'Delivery feedback',
  return_requested: 'Return',
  replacement_requested: 'Replacement',
  payment_confirmed: 'Payment',
  order_status: 'Order update',
  payment_received: 'Payment',
  return_status: 'Return',
  replacement_status: 'Replacement',
  support_reply: 'Support reply',
  review_update: 'Review',
  announcement: 'Announcement',
  promotion: 'Offer',
  message: 'Message',
};

export const SOCKET_EVENTS = {
  notificationNew: 'notification:new',
  notificationCounts: 'notification:counts',
  orderUpdated: 'order:updated',
  orderCreated: 'order:created',
  messageNew: 'message:new',
  ticketUpdated: 'ticket:updated',
  dashboardRefresh: 'dashboard:refresh',
  ticketJoin: 'ticket:join',
  ticketLeave: 'ticket:leave',
} as const;

export const SUPPORT_CATEGORIES = [
  'general',
  'order_issue',
  'product_report',
  'delivery_complaint',
  'account',
  'payment',
] as const;
export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];
export const SUPPORT_CATEGORY_LABELS: Record<SupportCategory, string> = {
  general: 'General question',
  order_issue: 'Problem with an order',
  product_report: 'Report a product',
  delivery_complaint: 'Delivery complaint',
  account: 'Account help',
  payment: 'Payment question',
};

export const SUPPORT_STATUSES = ['open', 'pending', 'resolved'] as const;
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export const SUPPORT_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;
export type SupportPriority = (typeof SUPPORT_PRIORITIES)[number];

export const REVIEW_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const PRODUCT_SORTS = ['newest', 'price_asc', 'price_desc', 'popular', 'rating'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];
export const PRODUCT_SORT_LABELS: Record<ProductSort, string> = {
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  popular: 'Most popular',
  rating: 'Top rated',
};

export const HOMEPAGE_SECTION_KEYS = [
  'categories',
  'featured',
  'best_sellers',
  'all_products',
  'why_choose_us',
  'how_it_works',
  'reviews',
  'cta',
] as const;
export type HomepageSectionKey = (typeof HOMEPAGE_SECTION_KEYS)[number];

export const UPLOAD_LIMITS = {
  maxImageBytes: 5 * 1024 * 1024,
  maxAttachmentBytes: 5 * 1024 * 1024,
  maxFilesPerRequest: 8,
  imageMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const,
};
