import type { Permission } from '@jan/shared';
import type { IUser, ISession } from '../models/user';

export interface AuthContext {
  user: IUser;
  session: ISession;
  permissions: ReadonlySet<Permission>;
  roleName: string | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
      authError?: 'expired' | 'invalid';
    }
  }
}

export {};
