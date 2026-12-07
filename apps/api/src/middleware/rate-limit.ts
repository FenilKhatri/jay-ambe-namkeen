import { rateLimit, ipKeyGenerator, type Options } from 'express-rate-limit';
import type { Request } from 'express';
import { env } from '../config/env';

const handler: Options['handler'] = (_req, res) => {
  res
    .status(429)
    .json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a moment and try again.',
      },
    });
};

/** Dev-only escape hatch: DISABLE_RATE_LIMIT=true turns limiters off. Ignored in production and tests (the dev .env sets it). */
const disabled = !env.isProd && !env.isTest && process.env.DISABLE_RATE_LIMIT === 'true';
const skip = () => disabled;

const keyByUserOrIp = (req: Request) =>
  req.auth?.user._id.toString() ?? ipKeyGenerator(req.ip ?? '0.0.0.0');

/** Most limiters are relaxed under test so suites can run; `strict` ones keep production limits. */
const make = (
  windowMs: number,
  limit: number,
  keyGenerator?: Options['keyGenerator'],
  strict = false,
) =>
  rateLimit({
    windowMs,
    limit: env.isTest && !strict ? Math.max(limit, 1000) : limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler,
    skip,
    ...(keyGenerator ? { keyGenerator } : {}),
  });

export const globalLimiter = make(60_000, 300);
export const authLimiter = make(15 * 60_000, 20);
export const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: env.isTest ? 1000 : 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler,
  skip,
  skipSuccessfulRequests: true,
});
export const sensitiveLimiter = make(15 * 60_000, 5, undefined, true);
export const checkoutLimiter = make(60_000, 10, keyByUserOrIp);
export const writeLimiter = make(60_000, 60, keyByUserOrIp);
export const uploadLimiter = make(10 * 60_000, 30, keyByUserOrIp);
export const contactLimiter = make(15 * 60_000, 5);
