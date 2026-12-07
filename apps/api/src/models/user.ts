import { Schema, model, type Types } from 'mongoose';
import type { Permission } from '@jan/shared';

export interface IUser {
  _id: Types.ObjectId;
  kind: 'customer' | 'admin';
  name: string;
  email: string;
  emailVerified: boolean;
  passwordHash: string | null;
  googleId: string | null;
  avatarUrl: string | null;
  phone: string | null;
  whatsapp: string | null;
  status: 'active' | 'suspended';
  suspendedReason: string | null;
  roleId: Types.ObjectId | null;
  mfaEnabled: boolean;
  mfaSecretEnc: string | null;
  mfaPendingSecretEnc: string | null;
  failedLoginCount: number;
  lockUntil: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    kind: { type: String, enum: ['customer', 'admin'], required: true, default: 'customer' },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    emailVerified: { type: Boolean, default: false },
    passwordHash: { type: String, default: null, select: false },
    googleId: { type: String, default: null },
    avatarUrl: { type: String, default: null },
    phone: { type: String, default: null },
    whatsapp: { type: String, default: null },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    suspendedReason: { type: String, default: null },
    roleId: { type: Schema.Types.ObjectId, ref: 'Role', default: null },
    mfaEnabled: { type: Boolean, default: false },
    mfaSecretEnc: { type: String, default: null, select: false },
    mfaPendingSecretEnc: { type: String, default: null, select: false },
    failedLoginCount: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ googleId: 1 }, { unique: true, partialFilterExpression: { googleId: { $type: 'string' } } });
userSchema.index({ kind: 1, createdAt: -1 });
userSchema.index({ kind: 1, name: 1 });

export const User = model<IUser>('User', userSchema);

export interface IRole {
  _id: Types.ObjectId;
  key: string | null;
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    key: { type: String, default: null },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    permissions: { type: [String], default: [] },
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: true },
);
roleSchema.index({ key: 1 }, { unique: true, partialFilterExpression: { key: { $type: 'string' } } });
roleSchema.index({ name: 1 }, { unique: true });

export const Role = model<IRole>('Role', roleSchema);

export interface ISession {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  tokenHash: string;
  /** Hashes of refresh tokens that have already been rotated; presenting one is token reuse. */
  rotatedHashes: string[];
  mfaVerified: boolean;
  userAgent: string | null;
  ip: string | null;
  lastUsedAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  revokedReason: string | null;
  createdAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true },
    rotatedHashes: { type: [String], default: [] },
    mfaVerified: { type: Boolean, default: false },
    userAgent: { type: String, default: null },
    ip: { type: String, default: null },
    lastUsedAt: { type: Date, default: () => new Date() },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
sessionSchema.index({ userId: 1, revokedAt: 1 });
sessionSchema.index({ tokenHash: 1 });
sessionSchema.index({ rotatedHashes: 1 });
// Expired sessions are removed automatically 7 days after expiry (kept briefly for reuse detection).
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });

export const Session = model<ISession>('Session', sessionSchema);

export interface IAuthToken {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  purpose: 'password_reset' | 'email_verify';
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

const authTokenSchema = new Schema<IAuthToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    purpose: { type: String, enum: ['password_reset', 'email_verify'], required: true },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
authTokenSchema.index({ tokenHash: 1 }, { unique: true });
authTokenSchema.index({ userId: 1, purpose: 1 });
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AuthToken = model<IAuthToken>('AuthToken', authTokenSchema);

export interface IAddress {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  label: string;
  fullName: string;
  phone: string;
  whatsapp: string | null;
  line1: string;
  line2: string | null;
  area: string;
  city: string;
  state: string;
  pincode: string;
  landmark: string | null;
  location: { lat: number; lng: number } | null;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const addressSchema = new Schema<IAddress>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    label: { type: String, default: 'Home' },
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    whatsapp: { type: String, default: null },
    line1: { type: String, required: true },
    line2: { type: String, default: null },
    area: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    landmark: { type: String, default: null },
    location: { type: new Schema({ lat: Number, lng: Number }, { _id: false }), default: null },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true },
);
addressSchema.index({ userId: 1, isDefault: -1, updatedAt: -1 });

export const Address = model<IAddress>('Address', addressSchema);
