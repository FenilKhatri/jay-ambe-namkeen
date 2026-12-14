import 'dotenv/config';
import { z } from 'zod';

const bool = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1');

const secret = (name: string) =>
  z.string().min(32, `${name} must be at least 32 characters (use a random value)`);

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    TRUST_PROXY: z.string().default('loopback'),

    MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
    /** Optional custom DNS resolvers (comma separated IPs), e.g. for mongodb+srv:// on restrictive networks. */
    DNS_SERVERS: z.string().optional(),
    DNS_RESULT_ORDER: z.enum(['ipv4first', 'ipv6first', 'verbatim']).default('ipv4first'),

    /** Comma separated exact origins allowed for CORS / CSRF origin checks. */
    APP_ORIGINS: z.string().default('http://localhost:3000'),
    /** Public base URL of the storefront, used in emails and OAuth redirects. */
    APP_URL: z.string().url().default('http://localhost:3000'),

    JWT_ACCESS_SECRET: secret('JWT_ACCESS_SECRET'),
    CSRF_SECRET: secret('CSRF_SECRET'),
    OAUTH_STATE_SECRET: secret('OAUTH_STATE_SECRET'),
    /** 32-byte key, base64 encoded, used to encrypt MFA secrets at rest. */
    DATA_ENCRYPTION_KEY: z
      .string()
      .refine((v) => Buffer.from(v, 'base64').length === 32, 'DATA_ENCRYPTION_KEY must be 32 bytes base64'),
    ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
    COOKIE_SECURE: bool.optional(),
    ADMIN_MFA_REQUIRED: bool.optional(),

    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),

    STORAGE_DRIVER: z.enum(['cloudinary', 'local']).default('local'),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    CLOUDINARY_FOLDER: z.string().default('jay-ambe-namkeen'),

    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().default(587),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    MAIL_FROM: z.string().default('Jay Ambe Namkeen <no-reply@localhost>'),

    REVALIDATE_URL: z.string().url().optional(),
    REVALIDATE_SECRET: z.string().optional(),

    MAPS_PROVIDER: z.enum(['osm', 'mapbox']).default('osm'),
    MAP_DEFAULT_LAT: z.coerce.number().default(23.5986),
    MAP_DEFAULT_LNG: z.coerce.number().default(72.9661),
    // Google Cloud Translation (v2) key: translates admin-entered content to Gujarati/Hindi. Unset = content stays English.
    GOOGLE_TRANSLATE_API_KEY: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    const required: (keyof typeof env)[] = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'REVALIDATE_URL', 'REVALIDATE_SECRET'];
    for (const key of required) {
      if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: `${key} is required in production` });
    }
    if (env.STORAGE_DRIVER !== 'cloudinary') {
      ctx.addIssue({ code: 'custom', path: ['STORAGE_DRIVER'], message: 'Use cloudinary storage in production' });
    }
    if (env.APP_ORIGINS.split(',').some((o) => !o.trim().startsWith('https://'))) {
      ctx.addIssue({ code: 'custom', path: ['APP_ORIGINS'], message: 'Production origins must use https' });
    }
  })
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER === 'cloudinary' && !(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET)) {
      ctx.addIssue({ code: 'custom', path: ['CLOUDINARY_CLOUD_NAME'], message: 'Cloudinary credentials are required for the cloudinary storage driver' });
    }
    if (Boolean(env.GOOGLE_CLIENT_ID) !== Boolean(env.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({ code: 'custom', path: ['GOOGLE_CLIENT_ID'], message: 'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither' });
    }
  });

/**
 * Express treats a string as an IP/subnet list, so "2" from the environment would trust nothing.
 * Hop counts become numbers; true/false become booleans; anything else is passed through.
 */
export function parseTrustProxy(value: string): boolean | number | string {
  const v = value.trim();
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^\d+$/.test(v)) return Number(v);
  return value;
}

function load() {
  // Empty values are treated as unset (lets tests and deploys blank out optional keys).
  const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ''));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    // Never print values, only which keys are wrong.
    console.error(`Invalid environment configuration:\n${lines.join('\n')}`);
    process.exit(1);
  }
  const env = parsed.data;
  const isProd = env.NODE_ENV === 'production';
  return {
    ...env,
    isProd,
    isTest: env.NODE_ENV === 'test',
    origins: env.APP_ORIGINS.split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean),
    cookieSecure: env.COOKIE_SECURE ?? isProd,
    adminMfaRequired: env.ADMIN_MFA_REQUIRED ?? isProd,
    googleEnabled: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    googleRedirectUri: `${env.APP_URL.replace(/\/$/, '')}/api/auth/google/callback`,
    encryptionKey: Buffer.from(env.DATA_ENCRYPTION_KEY, 'base64'),
  };
}

export const env = load();
export type Env = typeof env;
