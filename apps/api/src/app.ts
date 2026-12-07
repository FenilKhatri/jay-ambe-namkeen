import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env';
import { logger } from './lib/logger';
import { authenticate } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/error';
import { globalLimiter } from './middleware/rate-limit';
import { csrfProtection, rejectMongoOperators } from './middleware/security';
import { accountRouter } from './modules/account/account.routes';
import { adminRouter } from './modules/admin/admin.routes';
import { authRouter } from './modules/auth/auth.routes';
import { publicRouter } from './modules/catalog/public.routes';
import { newsletterRouter } from './modules/newsletter/newsletter.routes';
import { notificationRouter } from './modules/notifications/notification.routes';
import { contactRouter } from './modules/contact/contact.routes';
import { customerOrdersRouter } from './modules/orders/customer-orders.routes';
import { supportRouter } from './modules/support/support.routes';
import { uploadRouter } from './modules/uploads/upload.routes';
import { translateResponses } from './modules/i18n/translate';
import { LOCAL_UPLOAD_DIR } from './modules/uploads/upload.service';

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY === 'true' ? true : env.TRUST_PROXY === 'false' ? false : env.TRUST_PROXY);
  app.set('query parser', 'simple');

  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], imgSrc: ["'self'"] } },
      crossOriginResourcePolicy: { policy: 'same-site' },
      hsts: env.isProd ? { maxAge: 31_536_000, includeSubDomains: true } : false,
    }),
  );
  app.use(cors({ origin: env.origins, credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['content-type', 'x-csrf-token'] }));
  if (!env.isTest) {
    app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/health' } }));
  }
  app.use(compression());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  if (env.STORAGE_DRIVER === 'local') {
    // Development-only local storage. Files are served as inert images.
    app.use(
      '/uploads',
      (_req, res, next) => {
        res.set({ 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'public, max-age=86400' });
        next();
      },
      express.static(LOCAL_UPLOAD_DIR, { dotfiles: 'deny', index: false, fallthrough: false }),
    );
  }

  app.use(globalLimiter);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(rejectMongoOperators);
  app.use(authenticate);
  app.use(csrfProtection);
  app.use('/api', translateResponses);

  app.use('/api/auth', authRouter);
  app.use('/api', publicRouter);
  app.use('/api', newsletterRouter);
  app.use('/api', contactRouter);
  app.use('/api/account', accountRouter);
  app.use('/api/account', customerOrdersRouter);
  app.use('/api/support', supportRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/uploads', uploadRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
