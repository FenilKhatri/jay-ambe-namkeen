import type { Express } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client, setupApp, teardownApp } from './helpers';

let app: Express;
beforeAll(async () => {
  app = await setupApp();
});
afterAll(teardownApp);

describe('rate limiting', () => {
  it('limits password-reset requests per client', async () => {
    const client = await new Client(app).init();
    const statuses: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      statuses.push((await client.post('/api/auth/forgot-password', { email: `x${i}@example.com` })).status);
    }
    expect(statuses.slice(0, 5).every((s) => s === 200)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });
});
