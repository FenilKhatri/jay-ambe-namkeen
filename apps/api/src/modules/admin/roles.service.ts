import { DEFAULT_ROLE_PERMISSIONS, SYSTEM_ROLE_KEYS } from '@jan/shared';
import { Role } from '../../models/user';

/** Idempotently creates the built-in roles. Super Admin is always kept at full permissions. */
export async function ensureSystemRoles(): Promise<void> {
  for (const key of SYSTEM_ROLE_KEYS) {
    const def = DEFAULT_ROLE_PERMISSIONS[key];
    await Role.updateOne(
      { key },
      { $setOnInsert: { key, name: def.name, description: `Built-in ${def.name} role`, isSystem: true, permissions: [...def.permissions] } },
      { upsert: true },
    );
  }
  await Role.updateOne({ key: 'super_admin' }, { $set: { permissions: [...DEFAULT_ROLE_PERMISSIONS.super_admin.permissions] } });
}
