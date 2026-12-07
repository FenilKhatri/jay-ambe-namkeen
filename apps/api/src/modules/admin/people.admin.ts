import { Router } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import {
  createAdminSchema,
  customerStatusSchema,
  paginationQuerySchema,
  PERMISSION_LABELS,
  PERMISSIONS,
  roleInputSchema,
  updateAdminSchema,
  type AuditLogDTO,
} from '@jan/shared';
import { escapeRegex } from '../../lib/crypto';
import { badRequest, conflict, forbidden, notFound } from '../../lib/errors';
import { idParam, parseBody, parseQuery } from '../../lib/http';
import { getAuth, hasPermission, requirePermission } from '../../middleware/auth';
import { Order, type IOrder } from '../../models/commerce';
import { AuditLog, Notification, SupportTicket, type IAuditLog } from '../../models/engagement';
import { Role, User, type IRole, type IUser } from '../../models/user';
import { recordAudit } from '../audit/audit.service';
import { hashPassword } from '../auth/auth.service';
import { revokeAllUserSessions } from '../auth/session.service';
import { toOrderSummary } from '../orders/order.mapper';
import { realtime } from '../realtime/emitter';

export const peopleAdminRouter = Router();

/* ---------- Customers ---------- */

peopleAdminRouter.get('/customers', requirePermission('customers.read'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const { q, status } = parseQuery(req, z.object({ q: z.string().trim().max(80).optional(), status: z.enum(['active', 'suspended', 'all']).default('all') }));
  const filter: Record<string, unknown> = { kind: 'customer' };
  if (status !== 'all') filter.status = status;
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<IUser[]>(),
    User.countDocuments(filter),
  ]);
  const stats = await Order.aggregate<{ _id: Types.ObjectId; orders: number; spent: number }>([
    { $match: { customerId: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$customerId', orders: { $sum: 1 }, spent: { $sum: { $cond: [{ $eq: ['$payment.status', 'paid'] }, '$pricing.total', 0] } } } },
  ]);
  const byId = new Map(stats.map((s) => [s._id.toString(), s]));
  res.json({
    items: users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      phone: u.phone,
      status: u.status,
      emailVerified: u.emailVerified,
      googleLinked: Boolean(u.googleId),
      orders: byId.get(u._id.toString())?.orders ?? 0,
      totalPaid: byId.get(u._id.toString())?.spent ?? 0,
      createdAt: u.createdAt.toISOString(),
      lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
    })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

peopleAdminRouter.get('/customers/options', requirePermission('notifications.broadcast'), async (req, res) => {
  const { q } = parseQuery(req, z.object({ q: z.string().trim().max(80).optional() }));
  const filter: Record<string, unknown> = { kind: 'customer', status: 'active' };
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await User.find(filter).sort({ name: 1 }).limit(25).select('name email').lean<IUser[]>();
  res.json({ items: users.map((u) => ({ id: u._id.toString(), name: u.name, email: u.email })) });
});

peopleAdminRouter.get('/customers/:id', requirePermission('customers.read'), async (req, res) => {
  const id = idParam(req);
  const user = await User.findOne({ _id: id, kind: 'customer' }).lean<IUser>();
  if (!user) throw notFound('Customer');
  const [orders, tickets, notificationCounts] = await Promise.all([
    Order.find({ customerId: user._id }).sort({ createdAt: -1 }).limit(50).lean<IOrder[]>(),
    hasPermission(req, 'support.read') ? SupportTicket.find({ customerId: user._id }).sort({ lastMessageAt: -1 }).limit(20).select('ticketNumber subject status lastMessageAt').lean() : [],
    Notification.aggregate<{ total: number; unread: number }>([
      { $match: { recipientId: user._id, deletedAt: null } },
      { $group: { _id: null, total: { $sum: 1 }, unread: { $sum: { $cond: [{ $eq: ['$readAt', null] }, 1, 0] } } } },
    ]),
  ]);
  res.json({
    customer: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      whatsapp: user.whatsapp,
      status: user.status,
      suspendedReason: user.suspendedReason,
      emailVerified: user.emailVerified,
      googleLinked: Boolean(user.googleId),
      createdAt: user.createdAt.toISOString(),
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    },
    orders: orders.map((o) => toOrderSummary(o)),
    stats: {
      orders: orders.length,
      totalPaid: orders.filter((o) => o.payment.status === 'paid').reduce((n, o) => n + o.pricing.total, 0),
      pendingPayment: orders.filter((o) => o.payment.status === 'pending' && o.status !== 'cancelled').reduce((n, o) => n + o.pricing.total, 0),
    },
    tickets: tickets.map((t) => ({ id: t._id.toString(), ticketNumber: t.ticketNumber, subject: t.subject, status: t.status, lastMessageAt: t.lastMessageAt.toISOString() })),
    notifications: notificationCounts[0] ?? { total: 0, unread: 0 },
  });
});

peopleAdminRouter.post('/customers/:id/status', requirePermission('customers.suspend'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const { status, reason } = parseBody(req, customerStatusSchema);
  const user = await User.findOneAndUpdate({ _id: id, kind: 'customer' }, { $set: { status, suspendedReason: status === 'suspended' ? (reason ?? null) : null } }, { returnDocument: 'after' }).lean<IUser>();
  if (!user) throw notFound('Customer');
  if (status === 'suspended') {
    await revokeAllUserSessions(user._id, 'account_suspended');
    realtime.disconnectUser(id);
  }
  await recordAudit(auth, { action: status === 'suspended' ? 'customer.suspended' : 'customer.reactivated', targetType: 'user', targetId: id, summary: `${status === 'suspended' ? 'Suspended' : 'Reactivated'} ${user.name} (${user.email})`, metadata: { reason: reason ?? null }, req });
  res.json({ ok: true });
});

/* ---------- Admin users & roles ---------- */

const toRoleDTO = (r: IRole, memberCount = 0) => ({
  id: r._id.toString(),
  key: r.key,
  name: r.name,
  description: r.description,
  permissions: r.permissions,
  isSystem: r.isSystem,
  memberCount,
});

peopleAdminRouter.get('/permissions', requirePermission('admins.manage'), (_req, res) => {
  res.json({ items: PERMISSIONS.map((p) => ({ key: p, label: PERMISSION_LABELS[p] })) });
});

peopleAdminRouter.get('/roles', requirePermission('admins.manage'), async (_req, res) => {
  const [roles, counts] = await Promise.all([
    Role.find().sort({ isSystem: -1, name: 1 }).lean<IRole[]>(),
    User.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { kind: 'admin' } }, { $group: { _id: '$roleId', n: { $sum: 1 } } }]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ items: roles.map((r) => toRoleDTO(r, byId.get(r._id.toString()) ?? 0)) });
});

peopleAdminRouter.post('/roles', requirePermission('admins.manage'), async (req, res) => {
  const input = parseBody(req, roleInputSchema);
  const role = await Role.create({ ...input, key: null, isSystem: false });
  await recordAudit(getAuth(req), { action: 'role.created', targetType: 'role', targetId: role._id.toString(), summary: `Created role “${input.name}”`, metadata: { permissions: input.permissions }, req });
  res.status(201).json({ role: toRoleDTO(role.toObject<IRole>()) });
});

peopleAdminRouter.put('/roles/:id', requirePermission('admins.manage'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const input = parseBody(req, roleInputSchema);
  const role = await Role.findById(id).lean<IRole>();
  if (!role) throw notFound('Role');
  if (role.key === 'super_admin') throw forbidden('The Super Admin role cannot be modified');
  if (auth.user.roleId?.equals(role._id)) throw forbidden('You cannot change the permissions of your own role');
  const updated = await Role.findByIdAndUpdate(id, { $set: input }, { returnDocument: 'after' }).lean<IRole>();
  await recordAudit(auth, { action: 'role.updated', targetType: 'role', targetId: id, summary: `Updated role “${input.name}”`, metadata: { before: role.permissions, after: input.permissions }, req });
  res.json({ role: updated ? toRoleDTO(updated) : null });
});

peopleAdminRouter.delete('/roles/:id', requirePermission('admins.manage'), async (req, res) => {
  const id = idParam(req);
  const role = await Role.findById(id).lean<IRole>();
  if (!role) throw notFound('Role');
  if (role.isSystem) throw forbidden('System roles cannot be deleted');
  if (await User.exists({ roleId: role._id })) throw conflict('Reassign the admins using this role first');
  await Role.deleteOne({ _id: id });
  await recordAudit(getAuth(req), { action: 'role.deleted', targetType: 'role', targetId: id, summary: `Deleted role “${role.name}”`, req });
  res.json({ ok: true });
});

peopleAdminRouter.get('/admins', requirePermission('admins.manage'), async (_req, res) => {
  const admins = await User.find({ kind: 'admin' }).sort({ createdAt: 1 }).lean<IUser[]>();
  const roles = await Role.find({ _id: { $in: admins.flatMap((a) => (a.roleId ? [a.roleId] : [])) } }).lean<IRole[]>();
  const roleById = new Map(roles.map((r) => [r._id.toString(), r]));
  res.json({
    items: admins.map((a) => ({
      id: a._id.toString(),
      name: a.name,
      email: a.email,
      status: a.status,
      mfaEnabled: a.mfaEnabled,
      roleId: a.roleId?.toString() ?? null,
      roleName: a.roleId ? (roleById.get(a.roleId.toString())?.name ?? null) : null,
      lastLoginAt: a.lastLoginAt?.toISOString() ?? null,
      createdAt: a.createdAt.toISOString(),
    })),
  });
});

peopleAdminRouter.post('/admins', requirePermission('admins.manage'), async (req, res) => {
  const input = parseBody(req, createAdminSchema);
  const role = await Role.findById(input.roleId).lean<IRole>();
  if (!role) throw badRequest('Choose a valid role', { roleId: 'Invalid role' });
  if (await User.exists({ email: input.email })) throw conflict('An account with this email already exists');
  const admin = await User.create({ kind: 'admin', name: input.name, email: input.email, emailVerified: true, passwordHash: await hashPassword(input.password), roleId: role._id });
  await recordAudit(getAuth(req), { action: 'admin.created', targetType: 'user', targetId: admin._id.toString(), summary: `Created admin ${input.email} with role “${role.name}”`, req });
  res.status(201).json({ id: admin._id.toString() });
});

async function superAdminCount(excludeId?: Types.ObjectId): Promise<number> {
  const role = await Role.findOne({ key: 'super_admin' }).select('_id').lean();
  if (!role) return 0;
  const filter: Record<string, unknown> = { kind: 'admin', status: 'active', roleId: role._id };
  if (excludeId) filter._id = { $ne: excludeId };
  return User.countDocuments(filter);
}

peopleAdminRouter.patch('/admins/:id', requirePermission('admins.manage'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const input = parseBody(req, updateAdminSchema);
  if (auth.user._id.equals(id)) throw forbidden('You cannot change your own role or status');
  const admin = await User.findOne({ _id: id, kind: 'admin' }).lean<IUser>();
  if (!admin) throw notFound('Admin');
  const superRole = await Role.findOne({ key: 'super_admin' }).select('_id').lean();
  const isSuper = Boolean(superRole && admin.roleId?.equals(superRole._id));
  const losingSuper = isSuper && ((input.roleId && input.roleId !== superRole?._id.toString()) || input.status === 'suspended');
  if (losingSuper && (await superAdminCount(admin._id)) === 0) throw conflict('At least one active Super Admin must remain');
  const set: Record<string, unknown> = {};
  if (input.roleId) {
    if (!(await Role.exists({ _id: input.roleId }))) throw badRequest('Choose a valid role');
    set.roleId = new Types.ObjectId(input.roleId);
  }
  if (input.status) set.status = input.status;
  await User.updateOne({ _id: admin._id }, { $set: set });
  if (input.status === 'suspended' || input.roleId) await revokeAllUserSessions(admin._id, input.status === 'suspended' ? 'admin_suspended' : 'role_changed');
  await recordAudit(auth, { action: 'admin.updated', targetType: 'user', targetId: id, summary: `Updated admin ${admin.email}`, metadata: { roleId: input.roleId ?? null, status: input.status ?? null }, req });
  res.json({ ok: true });
});

/* ---------- Audit log ---------- */

peopleAdminRouter.get('/audit-logs', requirePermission('audit.read'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const { q, action } = parseQuery(req, z.object({ q: z.string().trim().max(80).optional(), action: z.string().trim().max(60).regex(/^[a-z_.]*$/).optional() }));
  const filter: Record<string, unknown> = {};
  if (action) filter.action = { $regex: `^${escapeRegex(action)}` };
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ summary: rx }, { actorName: rx }, { actorEmail: rx }];
  }
  const [rows, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<IAuditLog[]>(),
    AuditLog.countDocuments(filter),
  ]);
  const items: AuditLogDTO[] = rows.map((r) => ({
    id: r._id.toString(),
    actorName: r.actorName,
    actorEmail: r.actorEmail,
    action: r.action,
    targetType: r.targetType,
    targetId: r.targetId,
    summary: r.summary,
    ip: r.ip,
    createdAt: r.createdAt.toISOString(),
  }));
  res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
});
