import { z } from 'zod';
import {
  BROADCAST_CATEGORIES,
  NOTIFICATION_TYPES,
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
  REVIEW_STATUSES,
} from '../constants/notifications';
import { PERMISSIONS } from '../constants/permissions';
import { emailSchema, imageSchema, internalLinkSchema, objectIdSchema, optionalText, plainText } from './common';
import { passwordSchema } from './auth';

export const notificationListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  filter: z.enum(['all', 'unread', 'read', 'starred']).default('all'),
  type: z.enum(NOTIFICATION_TYPES).optional(),
  cursor: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>;

export const notificationBulkSchema = z.strictObject({
  ids: z.array(objectIdSchema).min(1).max(200),
  action: z.enum(['read', 'unread', 'star', 'unstar', 'delete']),
});

export const notificationPatchSchema = z.strictObject({
  read: z.boolean().optional(),
  starred: z.boolean().optional(),
});

export const broadcastSchema = z
  .strictObject({
    title: plainText(100, 3),
    message: plainText(600, 3),
    category: z.enum(BROADCAST_CATEGORIES),
    link: internalLinkSchema.optional(),
    audience: z.enum(['all', 'specific', 'selected']),
    userIds: z.array(objectIdSchema).max(5000).default([]),
  })
  .refine((b) => b.audience === 'all' || b.userIds.length > 0, {
    message: 'Choose at least one recipient',
    path: ['userIds'],
  })
  .refine((b) => b.audience !== 'specific' || b.userIds.length === 1, {
    message: 'Choose exactly one customer',
    path: ['userIds'],
  });
export type BroadcastInput = z.infer<typeof broadcastSchema>;

export const createTicketSchema = z.strictObject({
  category: z.enum(SUPPORT_CATEGORIES),
  subject: plainText(140, 4),
  message: plainText(4000, 5),
  orderId: objectIdSchema.optional(),
  productId: objectIdSchema.optional(),
  attachments: z.array(imageSchema).max(4).default([]),
});
export type CreateTicketInput = z.infer<typeof createTicketSchema>;

export const ticketMessageSchema = z.strictObject({
  body: plainText(4000, 1),
  attachments: z.array(imageSchema).max(4).default([]),
});
export type TicketMessageInput = z.infer<typeof ticketMessageSchema>;

export const ticketUpdateSchema = z.strictObject({
  status: z.enum(SUPPORT_STATUSES).optional(),
  priority: z.enum(SUPPORT_PRIORITIES).optional(),
  assigneeId: objectIdSchema.nullable().optional(),
});

export const internalNoteSchema = z.strictObject({ body: plainText(2000, 1) });

export const ticketListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.enum([...SUPPORT_STATUSES, 'all']).default('all'),
  priority: z.enum([...SUPPORT_PRIORITIES, 'all']).default('all'),
  category: z.enum([...SUPPORT_CATEGORIES, 'all']).default('all'),
  assigned: z.enum(['me', 'unassigned', 'all']).default('all'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const reviewModerationSchema = z.strictObject({
  status: z.enum(REVIEW_STATUSES),
  showOnHomepage: z.boolean().optional(),
});

export const roleInputSchema = z.strictObject({
  name: plainText(60, 2),
  description: plainText(200).default(''),
  permissions: z.array(z.enum(PERMISSIONS)).min(1).max(PERMISSIONS.length),
});
export type RoleInput = z.infer<typeof roleInputSchema>;

export const createAdminSchema = z.strictObject({
  name: plainText(80, 2),
  email: emailSchema,
  password: passwordSchema,
  roleId: objectIdSchema,
});
export type CreateAdminInput = z.infer<typeof createAdminSchema>;

export const updateAdminSchema = z.strictObject({
  roleId: objectIdSchema.optional(),
  status: z.enum(['active', 'suspended']).optional(),
});

export const customerStatusSchema = z.strictObject({
  status: z.enum(['active', 'suspended']),
  reason: optionalText(300),
});

export const CONTACT_TOPICS = ['general', 'order', 'bulk', 'feedback'] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
export const CONTACT_TOPIC_LABELS: Record<ContactTopic, string> = {
  general: 'General question',
  order: 'Help with an order',
  bulk: 'Bulk & gifting orders',
  feedback: 'Feedback',
};

/** Public contact form (no account needed). */
export const contactMessageSchema = z.strictObject({
  name: plainText(80, 2),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, '').replace(/^(\+91|0)/, ''))
    .pipe(z.string().regex(/^([6-9]\d{9})?$/, 'Enter a valid 10-digit mobile number'))
    .optional(),
  topic: z.enum(CONTACT_TOPICS),
  message: plainText(4000, 10),
});
export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
