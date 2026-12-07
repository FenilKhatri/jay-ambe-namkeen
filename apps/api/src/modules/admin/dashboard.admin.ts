import { Router } from 'express';
import type { Types } from 'mongoose';
import { ACTIVE_ORDER_STATUSES, formatPackSize, type DashboardDTO } from '@jan/shared';
import { getAuth, hasPermission, requirePermission } from '../../middleware/auth';
import { Product, type IProduct } from '../../models/catalog';
import { Order, type IOrder } from '../../models/commerce';
import { Notification, type INotification } from '../../models/engagement';
import { User, type IUser } from '../../models/user';
import { toNotificationDTO } from '../notifications/notification.service';
import { toOrderSummary } from '../orders/order.mapper';

export const dashboardAdminRouter = Router();

const DAYS = 14;
const TIMEZONE = 'Asia/Kolkata';

/** Every figure is a live MongoDB aggregation — nothing on the dashboard is hard-coded. */
dashboardAdminRouter.get('/dashboard', requirePermission('dashboard.view'), async (req, res) => {
  const since = new Date(Date.now() - (DAYS - 1) * 24 * 3600_000);
  since.setHours(0, 0, 0, 0);
  const notCancelled = { status: { $ne: 'cancelled' } };

  const [totalsRow, series, recentOrders, recentCustomers, popular, lowStockProducts, notifications, customerCount] = await Promise.all([
    Order.aggregate<{ salesPaid: number; salesBooked: number; orders: number; pending: number; delivered: number; pendingPayments: number; pendingPaymentAmount: number }>([
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          salesBooked: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$pricing.total', 0] } },
          salesPaid: { $sum: { $cond: [{ $eq: ['$payment.status', 'paid'] }, '$pricing.total', 0] } },
          pending: { $sum: { $cond: [{ $in: ['$status', [...ACTIVE_ORDER_STATUSES]] }, 1, 0] } },
          delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
          pendingPayments: { $sum: { $cond: [{ $and: [{ $eq: ['$payment.status', 'pending'] }, { $ne: ['$status', 'cancelled'] }] }, 1, 0] } },
          pendingPaymentAmount: { $sum: { $cond: [{ $and: [{ $eq: ['$payment.status', 'pending'] }, { $ne: ['$status', 'cancelled'] }] }, '$pricing.total', 0] } },
        },
      },
    ]),
    Order.aggregate<{ _id: string; booked: number; collected: number; orders: number }>([
      { $match: { createdAt: { $gte: since }, ...notCancelled } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
          booked: { $sum: '$pricing.total' },
          collected: { $sum: { $cond: [{ $eq: ['$payment.status', 'paid'] }, '$pricing.total', 0] } },
          orders: { $sum: 1 },
        },
      },
    ]),
    hasPermission(req, 'orders.read') ? Order.find().sort({ createdAt: -1 }).limit(8).lean<IOrder[]>() : Promise.resolve([]),
    hasPermission(req, 'customers.read') ? User.find({ kind: 'customer' }).sort({ createdAt: -1 }).limit(6).select('name email createdAt').lean<IUser[]>() : Promise.resolve([]),
    Order.aggregate<{ _id: Types.ObjectId; unitsSold: number; revenue: number }>([
      { $match: notCancelled },
      { $unwind: '$items' },
      { $group: { _id: '$items.productId', unitsSold: { $sum: '$items.quantity' }, revenue: { $sum: '$items.lineTotal' } } },
      { $sort: { unitsSold: -1 } },
      { $limit: 6 },
    ]),
    Product.find({ status: { $ne: 'archived' }, $expr: { $anyElementTrue: [{ $map: { input: '$variants', as: 'v', in: { $and: ['$$v.isActive', { $lte: ['$$v.stock', '$$v.lowStockThreshold'] }] } } }] } })
      .limit(20)
      .lean<IProduct[]>(),
    hasPermission(req, 'notifications.read') ? Notification.find({ recipientId: getAuth(req).user._id, deletedAt: null }).sort({ createdAt: -1 }).limit(6).lean<INotification[]>() : Promise.resolve([]),
    User.countDocuments({ kind: 'customer' }),
  ]);

  const popularProducts = await Product.find({ _id: { $in: popular.map((p) => p._id) } }).select('name slug images').lean<IProduct[]>();
  const productById = new Map(popularProducts.map((p) => [p._id.toString(), p]));
  const seriesByDate = new Map(series.map((s) => [s._id, s]));
  const revenueSeries: DashboardDTO['revenueSeries'] = [];
  for (let i = 0; i < DAYS; i += 1) {
    const d = new Date(since.getTime() + i * 24 * 3600_000);
    const key = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    const row = seriesByDate.get(key);
    revenueSeries.push({ date: key, booked: row?.booked ?? 0, collected: row?.collected ?? 0, orders: row?.orders ?? 0 });
  }

  const t = totalsRow[0];
  const body: DashboardDTO = {
    totals: {
      salesPaid: t?.salesPaid ?? 0,
      salesBooked: t?.salesBooked ?? 0,
      orders: t?.orders ?? 0,
      pendingOrders: t?.pending ?? 0,
      deliveredOrders: t?.delivered ?? 0,
      pendingPayments: t?.pendingPayments ?? 0,
      pendingPaymentAmount: t?.pendingPaymentAmount ?? 0,
      customers: customerCount,
    },
    revenueSeries,
    recentOrders: recentOrders.map((o) => toOrderSummary(o, { id: o.customerId.toString(), name: o.address.fullName, phone: o.address.phone })),
    recentCustomers: recentCustomers.map((u) => ({ id: u._id.toString(), name: u.name, email: u.email, createdAt: u.createdAt.toISOString() })),
    popularProducts: popular.flatMap((p) => {
      const prod = productById.get(p._id.toString());
      return prod ? [{ id: prod._id.toString(), name: prod.name, slug: prod.slug, image: prod.images[0] ?? null, unitsSold: p.unitsSold, revenue: p.revenue }] : [];
    }),
    lowStock: lowStockProducts.flatMap((p) =>
      p.variants
        .filter((v) => v.isActive && v.stock <= v.lowStockThreshold)
        .map((v) => ({ productId: p._id.toString(), productName: p.name, sku: v.sku, packLabel: formatPackSize(v.packSize.value, v.packSize.unit), stock: v.stock, threshold: v.lowStockThreshold })),
    ).slice(0, 12),
    recentNotifications: notifications.map(toNotificationDTO),
  };
  res.json(body);
});
