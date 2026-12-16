import { Router, type Response } from 'express';
import { z } from 'zod';
import { guestCartPreviewSchema, paginationQuerySchema, pincodeSchema, productListQuerySchema, slugSchema } from '@jan/shared';
import { notFound } from '../../lib/errors';
import { parseBody, parseQuery, parseWith } from '../../lib/http';
import { writeLimiter } from '../../middleware/rate-limit';
import { buildGuestCartDTO } from '../cart/cart.service';
import { ServiceArea } from '../../models/commerce';
import { getHome } from '../content/home.service';
import { listProductReviews, getReviewSummary } from '../reviews/review.service';
import { getSettings, toPublicSettings } from '../settings/settings.service';
import { getCategoryBySlug, getFacets, getProductBySlug, getRelatedProducts, listCategoriesWithProducts, listProducts } from './catalog.service';

export const publicRouter = Router();

/** Public catalogue data may be cached briefly by browsers; the storefront adds its own tagged cache. */
const publicCache = (res: Response) => res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');

publicRouter.get('/catalog/products', async (req, res) => {
  const query = parseQuery(req, productListQuerySchema);
  publicCache(res);
  res.json(await listProducts(query));
});

publicRouter.get('/catalog/facets', async (_req, res) => {
  publicCache(res);
  res.json(await getFacets());
});

publicRouter.get('/catalog/products/:slug', async (req, res) => {
  const slug = parseWith(slugSchema, req.params.slug);
  const product = await getProductBySlug(slug);
  if (!product) throw notFound('Product');
  const [related, reviewSummary] = await Promise.all([getRelatedProducts(product.id, product.category?.id ?? null), getReviewSummary(product.id)]);
  publicCache(res);
  res.json({ product, ...related, reviewSummary });
});

publicRouter.get('/catalog/products/:slug/reviews', async (req, res) => {
  const slug = parseWith(slugSchema, req.params.slug);
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const product = await getProductBySlug(slug);
  if (!product) throw notFound('Product');
  publicCache(res);
  res.json(await listProductReviews(product.id, page, Math.min(limit, 20)));
});

publicRouter.get('/catalog/categories', async (_req, res) => {
  publicCache(res);
  res.json({ items: await listCategoriesWithProducts() });
});

publicRouter.get('/catalog/categories/:slug', async (req, res) => {
  const slug = parseWith(slugSchema, req.params.slug);
  const category = await getCategoryBySlug(slug);
  if (!category) throw notFound('Category');
  publicCache(res);
  res.json({ category });
});

publicRouter.get('/storefront/home', async (_req, res) => {
  publicCache(res);
  res.json(await getHome());
});

publicRouter.get('/storefront/settings', async (_req, res) => {
  publicCache(res);
  res.json(toPublicSettings(await getSettings()));
});

publicRouter.get('/storefront/service-areas', async (_req, res) => {
  const areas = await ServiceArea.find({ isActive: true }).sort({ city: 1, locality: 1 }).select('pincode locality city').lean();
  publicCache(res);
  res.json({ items: areas.map((a) => ({ pincode: a.pincode, locality: a.locality, city: a.city })) });
});

publicRouter.get('/storefront/service-areas/check', async (req, res) => {
  const { pincode } = parseQuery(req, z.object({ pincode: pincodeSchema }));
  const areas = await ServiceArea.find({ pincode, isActive: true }).select('locality city').lean();
  res.json({ serviceable: areas.length > 0, localities: areas.map((a) => a.locality) });
});

/** Prices the cart a guest keeps in their browser. Read-only: nothing is saved until they sign in. */
publicRouter.post('/cart/preview', writeLimiter, async (req, res) => {
  const { items } = parseBody(req, guestCartPreviewSchema);
  res.set('Cache-Control', 'no-store');
  res.json(await buildGuestCartDTO(items));
});
