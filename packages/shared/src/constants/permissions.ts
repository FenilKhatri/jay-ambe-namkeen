export const PERMISSIONS = [
  'dashboard.view',
  'catalog.read',
  'catalog.write',
  'orders.read',
  'orders.update_status',
  'payments.confirm',
  'customers.read',
  'customers.suspend',
  'reviews.moderate',
  'coupons.manage',
  'content.manage',
  'settings.manage',
  'delivery.manage',
  'notifications.read',
  'notifications.broadcast',
  'support.read',
  'support.reply',
  'support.assign',
  'admins.manage',
  'audit.read',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<Permission, string> = {
  'dashboard.view': 'View dashboard analytics',
  'catalog.read': 'View products and categories',
  'catalog.write': 'Create and edit products and categories',
  'orders.read': 'View orders',
  'orders.update_status': 'Update order status',
  'payments.confirm': 'Confirm payment collection',
  'customers.read': 'View customer details',
  'customers.suspend': 'Suspend or reactivate customers',
  'reviews.moderate': 'Moderate reviews and feedback',
  'coupons.manage': 'Manage coupons',
  'content.manage': 'Manage homepage content and banners',
  'settings.manage': 'Manage store and contact settings',
  'delivery.manage': 'Manage delivery settings and service areas',
  'notifications.read': 'Use the admin notification centre',
  'notifications.broadcast': 'Send broadcast notifications',
  'support.read': 'View support tickets',
  'support.reply': 'Reply to support tickets',
  'support.assign': 'Assign support tickets',
  'admins.manage': 'Manage admin users and roles',
  'audit.read': 'View the audit log',
};

export const SYSTEM_ROLE_KEYS = [
  'super_admin',
  'admin',
  'order_manager',
  'catalog_manager',
  'support_agent',
] as const;
export type SystemRoleKey = (typeof SYSTEM_ROLE_KEYS)[number];

const ALL: readonly Permission[] = PERMISSIONS;

export const DEFAULT_ROLE_PERMISSIONS: Record<
  SystemRoleKey,
  { name: string; permissions: readonly Permission[] }
> = {
  super_admin: { name: 'Super Admin', permissions: ALL },
  admin: {
    name: 'Admin',
    permissions: ALL.filter((p) => p !== 'admins.manage'),
  },
  order_manager: {
    name: 'Order Manager',
    permissions: [
      'dashboard.view',
      'catalog.read',
      'orders.read',
      'orders.update_status',
      'payments.confirm',
      'customers.read',
      'notifications.read',
      'delivery.manage',
      'support.read',
      'support.reply',
    ],
  },
  catalog_manager: {
    name: 'Catalog Manager',
    permissions: [
      'dashboard.view',
      'catalog.read',
      'catalog.write',
      'content.manage',
      'reviews.moderate',
      'coupons.manage',
      'notifications.read',
    ],
  },
  support_agent: {
    name: 'Support Agent',
    permissions: [
      'catalog.read',
      'orders.read',
      'customers.read',
      'notifications.read',
      'support.read',
      'support.reply',
    ],
  },
};
