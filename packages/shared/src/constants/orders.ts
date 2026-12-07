export const ORDER_STATUSES = [
  'new',
  'confirmed',
  'processing',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'return_requested',
  'replacement_requested',
  'returned',
  'replaced',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'New',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  return_requested: 'Return requested',
  replacement_requested: 'Replacement requested',
  returned: 'Returned',
  replaced: 'Replaced',
};

/**
 * Admin-driven transitions. Return/replacement *requests* are created by customers
 * through the returns workflow, which moves the order into the *_requested states.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['packed', 'cancelled'],
  packed: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
  return_requested: ['returned', 'delivered'],
  replacement_requested: ['replaced', 'delivered'],
  returned: [],
  replaced: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

/** Statuses in which the customer may still cancel without admin involvement. */
export const CUSTOMER_CANCELLABLE_STATUSES: readonly OrderStatus[] = ['new', 'confirmed'];

/** Statuses that count as an active (not finished) order. */
export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = [
  'new',
  'confirmed',
  'processing',
  'packed',
  'out_for_delivery',
];

export const PAYMENT_METHODS = ['upi_qr', 'cash'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  upi_qr: 'QR / UPI',
  cash: 'Cash',
};

export const PAYMENT_STATUSES = ['pending', 'paid', 'refunded', 'void'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  paid: 'Paid',
  refunded: 'Refunded',
  void: 'Void',
};

export const RETURN_KINDS = ['return', 'replacement'] as const;
export type ReturnKind = (typeof RETURN_KINDS)[number];

export const RETURN_STATUSES = ['requested', 'approved', 'rejected', 'completed'] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

export const RETURN_REASONS = [
  'damaged',
  'wrong_item',
  'missing_item',
  'quality_issue',
  'expired',
  'other',
] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];
export const RETURN_REASON_LABELS: Record<ReturnReason, string> = {
  damaged: 'Package arrived damaged',
  wrong_item: 'Received the wrong item',
  missing_item: 'Item missing from order',
  quality_issue: 'Quality or freshness issue',
  expired: 'Product past best-before date',
  other: 'Something else',
};

export const FEEDBACK_KINDS = ['order', 'seller', 'delivery'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
