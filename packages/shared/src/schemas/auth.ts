import { z } from 'zod';
import { emailSchema, indianMobileSchema, plainText } from './common';

export const passwordSchema = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(128, 'Use at most 128 characters')
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), 'Include at least one letter and one number');

export const registerSchema = z.strictObject({
  name: plainText(80, 2),
  email: emailSchema,
  password: passwordSchema,
  phone: indianMobileSchema.optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password').max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.strictObject({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.strictObject({
  token: z.string().min(32).max(128),
  password: passwordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const verifyEmailSchema = z.strictObject({ token: z.string().min(32).max(128) });

export const mfaCodeSchema = z.strictObject({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code'),
});
export type MfaCodeInput = z.infer<typeof mfaCodeSchema>;

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export const updateProfileSchema = z.strictObject({
  name: plainText(80, 2).optional(),
  phone: indianMobileSchema.optional(),
  whatsapp: indianMobileSchema.optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/** Where to send the browser after login; only same-site paths are honoured. */
export const returnToSchema = z
  .string()
  .max(500)
  .regex(/^\/(?!\/)/)
  .optional();
