import { randomBytes } from 'node:crypto';
import { inject } from 'vitest';

const uri = new URL(inject('mongoUri'));
uri.pathname = `/test_${randomBytes(4).toString('hex')}`;

Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: uri.toString(),
  APP_ORIGINS: 'http://localhost:3000',
  APP_URL: 'http://localhost:3000',
  JWT_ACCESS_SECRET: randomBytes(48).toString('base64url'),
  CSRF_SECRET: randomBytes(48).toString('base64url'),
  OAUTH_STATE_SECRET: randomBytes(48).toString('base64url'),
  DATA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  ADMIN_MFA_REQUIRED: 'false',
  STORAGE_DRIVER: 'local',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
  REVALIDATE_URL: '',
  SMTP_HOST: '',
});
