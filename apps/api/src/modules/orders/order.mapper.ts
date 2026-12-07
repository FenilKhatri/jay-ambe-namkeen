import {
  CUSTOMER_CANCELLABLE_STATUSES,
  type FeedbackKind,
  type OrderDTO,
  type OrderSummaryDTO,
  type ReturnRequestDTO,
} from '@jan/shared';
import type { IOrder } from '../../models/commerce';
import type { IOrderFeedback, IReturnRequest } from '../../models/engagement';

export function toReturnDTO(r: IReturnRequest, customer?: { id: string; name: string }): ReturnRequestDTO {
  return {
    id: r._id.toString(),
    orderId: r.orderId.toString(),
    orderNumber: r.orderNumber,
    kind: r.kind,
    reason: r.reason,
    details: r.details,
    status: r.status,
    items: r.items.map((i) => ({ itemId: i.itemId.toString(), name: i.name, packLabel: i.packLabel, quantity: i.quantity })),
    images: r.images.map((i) => ({ url: i.url, alt: i.alt })),
    resolutionNote: r.resolutionNote,
    createdAt: r.createdAt.toISOString(),
    ...(customer ? { customer } : {}),
  };
}

export function toOrderSummary(o: IOrder, customer?: { id: string; name: string; phone: string }): OrderSummaryDTO {
  const first = o.items[0];
  return {
    id: o._id.toString(),
    orderNumber: o.orderNumber,
    status: o.status,
    paymentStatus: o.payment.status,
    total: o.pricing.total,
    itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
    firstItemImage: first?.image ? { url: first.image.url, alt: first.image.alt || first.name } : null,
    firstItemName: first ? (o.items.length > 1 ? `${first.name} + ${o.items.length - 1} more` : first.name) : '',
    createdAt: o.createdAt.toISOString(),
    ...(customer ? { customer } : {}),
  };
}

interface OrderExtras {
  feedback?: IOrderFeedback[];
  returns?: IReturnRequest[];
  reviewedProductIds?: Set<string>;
  customer?: OrderDTO['customer'];
}

export function toOrderDTO(o: IOrder, extras: OrderExtras = {}): OrderDTO {
  const feedback: OrderDTO['feedback'] = {};
  for (const f of extras.feedback ?? []) feedback[f.kind as FeedbackKind] = { rating: f.rating, comment: f.comment };
  return {
    id: o._id.toString(),
    orderNumber: o.orderNumber,
    status: o.status,
    items: o.items.map((i) => ({
      id: i._id.toString(),
      productId: i.productId.toString(),
      variantId: i.variantId.toString(),
      name: i.name,
      slug: i.slug,
      sku: i.sku,
      packLabel: i.packLabel,
      image: i.image ? { url: i.image.url, alt: i.image.alt || i.name } : null,
      mrp: i.mrp,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
      ...(extras.reviewedProductIds ? { reviewed: extras.reviewedProductIds.has(i.productId.toString()) } : {}),
    })),
    pricing: {
      ...o.pricing,
      amountToFreeDelivery: 0,
    },
    coupon: o.coupon ? { code: o.coupon.code, discount: o.coupon.discount } : null,
    address: {
      fullName: o.address.fullName,
      phone: o.address.phone,
      whatsapp: o.address.whatsapp,
      line1: o.address.line1,
      line2: o.address.line2,
      area: o.address.area,
      city: o.address.city,
      state: o.address.state,
      pincode: o.address.pincode,
      landmark: o.address.landmark,
      location: o.address.location ? { lat: o.address.location.lat, lng: o.address.location.lng } : null,
    },
    instructions: o.instructions,
    payment: {
      status: o.payment.status,
      preferredMethod: o.payment.preferredMethod,
      method: o.payment.method,
      amountReceived: o.payment.amountReceived,
      reference: o.payment.reference,
      confirmedAt: o.payment.confirmedAt?.toISOString() ?? null,
      confirmedByName: o.payment.confirmedByName,
    },
    history: o.history.map((h) => ({
      from: h.from,
      to: h.to,
      remarks: h.remarks,
      at: h.at.toISOString(),
      actorName: h.actorKind === 'admin' ? 'Jay Ambe team' : h.actorName,
      actorKind: h.actorKind,
    })),
    cancelReason: o.cancelReason,
    createdAt: o.createdAt.toISOString(),
    deliveredAt: o.deliveredAt?.toISOString() ?? null,
    canCancel: CUSTOMER_CANCELLABLE_STATUSES.includes(o.status),
    returnEligibleUntil: o.returnEligibleUntil?.toISOString() ?? null,
    feedback,
    returns: (extras.returns ?? []).map((r) => toReturnDTO(r)),
    ...(extras.customer ? { customer: extras.customer } : {}),
  };
}

/** Admin view keeps the real actor names in the history. */
export function toAdminOrderDTO(o: IOrder, extras: OrderExtras = {}): OrderDTO {
  const dto = toOrderDTO(o, extras);
  dto.history = o.history.map((h) => ({ from: h.from, to: h.to, remarks: h.remarks, at: h.at.toISOString(), actorName: h.actorName, actorKind: h.actorKind }));
  return dto;
}
