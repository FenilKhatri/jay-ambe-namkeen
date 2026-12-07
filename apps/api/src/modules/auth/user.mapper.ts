import type { SessionUser } from '@jan/shared';
import type { AuthContext } from '../../types/express';

export function toSessionUser(ctx: Pick<AuthContext, 'user' | 'permissions' | 'roleName'>, hasPassword: boolean): SessionUser {
  const { user } = ctx;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    kind: user.kind,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    whatsapp: user.whatsapp,
    emailVerified: user.emailVerified,
    hasPassword,
    googleLinked: Boolean(user.googleId),
    mfaEnabled: user.mfaEnabled,
    roleName: ctx.roleName,
    permissions: [...ctx.permissions],
  };
}
