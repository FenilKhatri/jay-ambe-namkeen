import type { Permission } from '@jan/shared';

export interface AdminRow {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'suspended';
  mfaEnabled: boolean;
  roleId: string | null;
  roleName: string | null;
  lastLoginAt: string | null;
}
export interface RoleRow {
  id: string;
  key: string | null;
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
  memberCount: number;
}
