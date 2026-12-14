import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { UPLOAD_LIMITS, type Permission } from '@jan/shared';
import { badRequest, forbidden } from '../../lib/errors';
import { parseQuery } from '../../lib/http';
import { getAuth, hasPermission, requireAuth } from '../../middleware/auth';
import { uploadLimiter } from '../../middleware/rate-limit';
import { noStore } from '../../middleware/security';
import { storeImage } from './upload.service';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: UPLOAD_LIMITS.maxImageBytes, files: UPLOAD_LIMITS.maxFilesPerRequest, fields: 5, parts: UPLOAD_LIMITS.maxFilesPerRequest + 5 },
});

const scopeQuery = z.object({ scope: z.enum(['catalog', 'content', 'support', 'review', 'return', 'avatar']) });

const ADMIN_SCOPES: Record<string, Permission[]> = {
  catalog: ['catalog.write'],
  content: ['content.manage', 'settings.manage'],
};

export const uploadRouter = Router();
uploadRouter.use(noStore);

uploadRouter.post('/images', uploadLimiter, requireAuth, upload.array('files', UPLOAD_LIMITS.maxFilesPerRequest), async (req, res) => {
  const auth = getAuth(req);
  const { scope } = parseQuery(req, scopeQuery);
  const adminPerms = ADMIN_SCOPES[scope];
  if (adminPerms) {
    // Admin scopes: any one of the listed permissions grants access (and only for admins).
    if (auth.user.kind !== 'admin' || !adminPerms.some((p) => hasPermission(req, p))) throw forbidden();
  } else if (auth.user.kind !== 'customer' && scope !== 'support') {
    throw forbidden();
  }
  const files = Array.isArray(req.files) ? req.files : [];
  if (files.length === 0) throw badRequest('Choose at least one image');
  if (auth.user.kind === 'customer' && files.length > 4) throw badRequest('You can attach up to 4 images');

  const stored = [];
  for (const file of files) stored.push(await storeImage(auth.user._id, scope, file.buffer));
  res.status(201).json({ items: stored.map((u) => ({ url: u.url, publicId: u.publicId, alt: '' })) });
});
