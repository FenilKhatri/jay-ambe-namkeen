import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth';
import { writeLimiter } from '../../middleware/rate-limit';
import { noStore } from '../../middleware/security';
import { catalogAdminRouter } from './catalog.admin';
import { contentAdminRouter } from './content.admin';
import { dashboardAdminRouter } from './dashboard.admin';
import { engagementAdminRouter } from './engagement.admin';
import { ordersAdminRouter } from './orders.admin';
import { peopleAdminRouter } from './people.admin';

/**
 * Every admin route: authenticated admin + MFA-verified session (requireAdmin), then a
 * per-route permission check. Hiding menu items in the UI is never relied upon.
 */
export const adminRouter = Router();
adminRouter.use(noStore, requireAdmin);
adminRouter.use((req, res, next) => (req.method === 'GET' ? next() : writeLimiter(req, res, next)));

adminRouter.use(dashboardAdminRouter);
adminRouter.use(catalogAdminRouter);
adminRouter.use(contentAdminRouter);
adminRouter.use(ordersAdminRouter);
adminRouter.use(peopleAdminRouter);
adminRouter.use(engagementAdminRouter);
