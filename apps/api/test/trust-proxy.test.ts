import express from 'express';
import { describe, expect, it } from 'vitest';
import { parseTrustProxy } from '../src/config/env';

/** Express reads a *string* "2" as an IP address, so a hop count from the environment must become a number. */
describe('parseTrustProxy', () => {
  it('turns a hop count into a number Express treats as hops', () => {
    const app = express();
    app.set('trust proxy', parseTrustProxy('2'));
    const trust = app.get('trust proxy fn') as (addr: string, i: number) => boolean;
    expect(trust('10.0.0.1', 0)).toBe(true);
    expect(trust('10.0.0.1', 1)).toBe(true);
    expect(trust('10.0.0.1', 2)).toBe(false);
  });

  it('maps true/false and keeps named or CIDR values as strings', () => {
    expect(parseTrustProxy('true')).toBe(true);
    expect(parseTrustProxy('false')).toBe(false);
    expect(parseTrustProxy('loopback')).toBe('loopback');
    expect(parseTrustProxy('10.0.0.0/8, loopback')).toBe('10.0.0.0/8, loopback');
  });
});
