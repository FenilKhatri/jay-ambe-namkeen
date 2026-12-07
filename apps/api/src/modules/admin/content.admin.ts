import { Router } from 'express';
import { Types } from 'mongoose';
import {
  bannerInputSchema,
  contactSettingsSchema,
  couponInputSchema,
  deliverySettingsSchema,
  homepageSectionInputSchema,
  homepageSectionKeySchema,
  paginationQuerySchema,
  policySettingsSchema,
  serviceAreaInputSchema,
  storeSettingsSchema,
  type CouponInput,
} from '@jan/shared';
import { notFound } from '../../lib/errors';
import { idParam, parseBody, parseQuery, parseWith } from '../../lib/http';
import { CACHE_TAGS, revalidateStorefront } from '../../lib/revalidate';
import { getAuth, requirePermission } from '../../middleware/auth';
import { Coupon, CouponRedemption, ServiceArea, type ICoupon } from '../../models/commerce';
import { Banner, HomepageSection, type IBanner, type IHomepageSection } from '../../models/content';
import { recordAudit } from '../audit/audit.service';
import { ensureHomepageSections, toBannerDTO, toSectionConfig } from '../content/home.service';
import { getSettings, toPublicSettings, updateSettingsSection } from '../settings/settings.service';
import { assertKnownImages } from '../uploads/upload.service';

export const contentAdminRouter = Router();

/* ---------- Banners ---------- */

contentAdminRouter.get('/banners', requirePermission('content.manage'), async (_req, res) => {
  const items = await Banner.find().sort({ sortOrder: 1, createdAt: -1 }).lean<IBanner[]>();
  res.json({ items: items.map(toBannerDTO) });
});

contentAdminRouter.post('/banners', requirePermission('content.manage'), async (req, res) => {
  const input = parseBody(req, bannerInputSchema);
  await assertKnownImages([input.image.url, ...(input.mobileImage ? [input.mobileImage.url] : [])]);
  const created = await Banner.create({ ...input, eyebrow: input.eyebrow ?? null, accent: input.accent ?? null, secondaryCtaLabel: input.secondaryCtaLabel ?? null, secondaryCtaHref: input.secondaryCtaHref ?? null });
  await recordAudit(getAuth(req), { action: 'banner.created', targetType: 'banner', targetId: created._id.toString(), summary: `Created banner “${input.headline}”`, req });
  revalidateStorefront([CACHE_TAGS.home]);
  res.status(201).json({ banner: toBannerDTO(created.toObject<IBanner>()) });
});

contentAdminRouter.put('/banners/:id', requirePermission('content.manage'), async (req, res) => {
  const id = idParam(req);
  const input = parseBody(req, bannerInputSchema);
  const existing = await Banner.findById(id).lean<IBanner>();
  if (!existing) throw notFound('Banner');
  const known = [existing.image.url, ...(existing.mobileImage ? [existing.mobileImage.url] : [])];
  await assertKnownImages([input.image.url, ...(input.mobileImage ? [input.mobileImage.url] : [])], known);
  const updated = await Banner.findByIdAndUpdate(
    id,
    { $set: { ...input, eyebrow: input.eyebrow ?? null, accent: input.accent ?? null, secondaryCtaLabel: input.secondaryCtaLabel ?? null, secondaryCtaHref: input.secondaryCtaHref ?? null } },
    { returnDocument: 'after' },
  ).lean<IBanner>();
  if (!updated) throw notFound('Banner');
  await recordAudit(getAuth(req), { action: 'banner.updated', targetType: 'banner', targetId: id, summary: `Updated banner “${input.headline}”`, req });
  revalidateStorefront([CACHE_TAGS.home]);
  res.json({ banner: toBannerDTO(updated) });
});

contentAdminRouter.delete('/banners/:id', requirePermission('content.manage'), async (req, res) => {
  const id = idParam(req);
  const removed = await Banner.findByIdAndDelete(id).lean<IBanner>();
  if (!removed) throw notFound('Banner');
  await recordAudit(getAuth(req), { action: 'banner.deleted', targetType: 'banner', targetId: id, summary: `Deleted banner “${removed.headline}”`, req });
  revalidateStorefront([CACHE_TAGS.home]);
  res.json({ ok: true });
});

/* ---------- Homepage sections ---------- */

contentAdminRouter.get('/homepage', requirePermission('content.manage'), async (_req, res) => {
  const sections = await ensureHomepageSections();
  res.json({ items: sections.sort((a, b) => a.order - b.order).map(toSectionConfig) });
});

contentAdminRouter.put('/homepage/:key', requirePermission('content.manage'), async (req, res) => {
  const key = parseWith(homepageSectionKeySchema, req.params.key);
  const input = parseBody(req, homepageSectionInputSchema);
  await ensureHomepageSections();
  const existing = await HomepageSection.findOne({ key }).lean<IHomepageSection>();
  if (input.image) await assertKnownImages([input.image.url], existing?.image ? [existing.image.url] : []);
  const updated = await HomepageSection.findOneAndUpdate(
    { key },
    {
      $set: {
        ...input,
        eyebrow: input.eyebrow ?? null,
        title: input.title ?? null,
        accent: input.accent ?? null,
        subtitle: input.subtitle ?? null,
        ctaLabel: input.ctaLabel ?? null,
        ctaHref: input.ctaHref ?? null,
        productIds: input.productIds.map((id) => new Types.ObjectId(id)),
        reviewIds: input.reviewIds.map((id) => new Types.ObjectId(id)),
      },
    },
    { returnDocument: 'after' },
  ).lean<IHomepageSection>();
  if (!updated) throw notFound('Section');
  await recordAudit(getAuth(req), { action: 'homepage.section_updated', targetType: 'homepage_section', targetId: key, summary: `Updated homepage section “${key}”`, metadata: { isVisible: input.isVisible, order: input.order }, req });
  revalidateStorefront([CACHE_TAGS.home]);
  res.json({ section: toSectionConfig(updated) });
});

/* ---------- Settings ---------- */

contentAdminRouter.get('/settings', requirePermission('settings.manage'), async (_req, res) => {
  res.json(toPublicSettings(await getSettings()));
});

contentAdminRouter.get('/settings/delivery', requirePermission('delivery.manage'), async (_req, res) => {
  const s = await getSettings();
  res.json({ delivery: s.delivery, policy: s.policy });
});

contentAdminRouter.put('/settings/store', requirePermission('settings.manage'), async (req, res) => {
  const input = parseBody(req, storeSettingsSchema);
  const current = await getSettings();
  const known = [current.store.logo?.url, current.store.favicon?.url].filter((u): u is string => Boolean(u));
  await assertKnownImages([input.logo?.url, input.favicon?.url].filter((u): u is string => Boolean(u)), known);
  const s = await updateSettingsSection('store', { ...input, announcement: input.announcement ?? null });
  await recordAudit(getAuth(req), { action: 'settings.store_updated', targetType: 'settings', targetId: 'store', summary: 'Updated store settings', req });
  revalidateStorefront([CACHE_TAGS.settings, CACHE_TAGS.home]);
  res.json(toPublicSettings(s));
});

contentAdminRouter.put('/settings/contact', requirePermission('settings.manage'), async (req, res) => {
  const input = parseBody(req, contactSettingsSchema);
  const s = await updateSettingsSection('contact', {
    phone: input.phone ?? null,
    whatsapp: input.whatsapp ?? null,
    email: input.email ?? null,
    supportHours: input.supportHours ?? null,
    instagram: input.instagram ?? null,
    facebook: input.facebook ?? null,
    youtube: input.youtube ?? null,
    x: input.x ?? null,
  });
  await recordAudit(getAuth(req), { action: 'settings.contact_updated', targetType: 'settings', targetId: 'contact', summary: 'Updated contact settings', req });
  revalidateStorefront([CACHE_TAGS.settings]);
  res.json(toPublicSettings(s));
});

contentAdminRouter.put('/settings/delivery', requirePermission('delivery.manage'), async (req, res) => {
  const input = parseBody(req, deliverySettingsSchema);
  const before = (await getSettings()).delivery;
  const s = await updateSettingsSection('delivery', input);
  await recordAudit(getAuth(req), {
    action: 'settings.delivery_updated',
    targetType: 'settings',
    targetId: 'delivery',
    summary: 'Updated delivery settings',
    metadata: { before: { threshold: before.freeDeliveryThreshold, charge: before.deliveryCharge }, after: { threshold: input.freeDeliveryThreshold, charge: input.deliveryCharge } },
    req,
  });
  revalidateStorefront([CACHE_TAGS.settings, CACHE_TAGS.catalog]);
  res.json(toPublicSettings(s));
});

contentAdminRouter.put('/settings/policy', requirePermission('settings.manage'), async (req, res) => {
  const input = parseBody(req, policySettingsSchema);
  const s = await updateSettingsSection('policy', input);
  await recordAudit(getAuth(req), { action: 'settings.policy_updated', targetType: 'settings', targetId: 'policy', summary: 'Updated return & replacement policy', req });
  revalidateStorefront([CACHE_TAGS.settings]);
  res.json(toPublicSettings(s));
});

/* ---------- Service areas ---------- */

contentAdminRouter.get('/service-areas', requirePermission('delivery.manage'), async (_req, res) => {
  const items = await ServiceArea.find().sort({ city: 1, pincode: 1, locality: 1 }).lean();
  res.json({ items: items.map((a) => ({ id: a._id.toString(), pincode: a.pincode, locality: a.locality, city: a.city, isActive: a.isActive, deliveryChargeOverride: a.deliveryChargeOverride, notes: a.notes })) });
});

contentAdminRouter.post('/service-areas', requirePermission('delivery.manage'), async (req, res) => {
  const input = parseBody(req, serviceAreaInputSchema);
  const created = await ServiceArea.create({ ...input, notes: input.notes ?? null });
  await recordAudit(getAuth(req), { action: 'service_area.created', targetType: 'service_area', targetId: created._id.toString(), summary: `Added service area ${input.locality} (${input.pincode})`, req });
  revalidateStorefront([CACHE_TAGS.settings]);
  res.status(201).json({ id: created._id.toString() });
});

contentAdminRouter.put('/service-areas/:id', requirePermission('delivery.manage'), async (req, res) => {
  const id = idParam(req);
  const input = parseBody(req, serviceAreaInputSchema);
  const updated = await ServiceArea.findByIdAndUpdate(id, { $set: { ...input, notes: input.notes ?? null } }, { returnDocument: 'after' }).lean();
  if (!updated) throw notFound('Service area');
  await recordAudit(getAuth(req), { action: 'service_area.updated', targetType: 'service_area', targetId: id, summary: `Updated service area ${input.locality} (${input.pincode})`, metadata: { isActive: input.isActive }, req });
  revalidateStorefront([CACHE_TAGS.settings]);
  res.json({ ok: true });
});

contentAdminRouter.delete('/service-areas/:id', requirePermission('delivery.manage'), async (req, res) => {
  const id = idParam(req);
  const removed = await ServiceArea.findByIdAndDelete(id).lean();
  if (!removed) throw notFound('Service area');
  await recordAudit(getAuth(req), { action: 'service_area.deleted', targetType: 'service_area', targetId: id, summary: `Removed service area ${removed.locality} (${removed.pincode})`, req });
  revalidateStorefront([CACHE_TAGS.settings]);
  res.json({ ok: true });
});

/* ---------- Coupons ---------- */

function toCouponDTO(c: ICoupon) {
  return {
    id: c._id.toString(),
    code: c.code,
    description: c.description,
    discountType: c.discountType,
    value: c.value,
    maxDiscount: c.maxDiscount,
    minOrderAmount: c.minOrderAmount,
    startsAt: c.startsAt?.toISOString() ?? null,
    expiresAt: c.expiresAt?.toISOString() ?? null,
    usageLimit: c.usageLimit,
    perUserLimit: c.perUserLimit,
    usedCount: c.usedCount,
    isActive: c.isActive,
    createdAt: c.createdAt.toISOString(),
  };
}

contentAdminRouter.get('/coupons', requirePermission('coupons.manage'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const [items, total] = await Promise.all([
    Coupon.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<ICoupon[]>(),
    Coupon.countDocuments(),
  ]);
  res.json({ items: items.map(toCouponDTO), page, limit, total, totalPages: Math.ceil(total / limit) });
});

const couponDoc = (input: CouponInput) => ({
  ...input,
  startsAt: input.startsAt ? new Date(input.startsAt) : null,
  expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
});

contentAdminRouter.post('/coupons', requirePermission('coupons.manage'), async (req, res) => {
  const input = parseBody(req, couponInputSchema);
  const created = await Coupon.create(couponDoc(input));
  await recordAudit(getAuth(req), { action: 'coupon.created', targetType: 'coupon', targetId: created._id.toString(), summary: `Created coupon ${input.code}`, metadata: { type: input.discountType, value: input.value }, req });
  res.status(201).json({ coupon: toCouponDTO(created.toObject<ICoupon>()) });
});

contentAdminRouter.put('/coupons/:id', requirePermission('coupons.manage'), async (req, res) => {
  const id = idParam(req);
  const input = parseBody(req, couponInputSchema);
  const updated = await Coupon.findByIdAndUpdate(id, { $set: couponDoc(input) }, { returnDocument: 'after' }).lean<ICoupon>();
  if (!updated) throw notFound('Coupon');
  await recordAudit(getAuth(req), { action: 'coupon.updated', targetType: 'coupon', targetId: id, summary: `Updated coupon ${input.code}`, metadata: { isActive: input.isActive, value: input.value }, req });
  res.json({ coupon: toCouponDTO(updated) });
});

contentAdminRouter.delete('/coupons/:id', requirePermission('coupons.manage'), async (req, res) => {
  const id = idParam(req);
  const used = await CouponRedemption.exists({ couponId: id });
  if (used) {
    // Coupons with redemptions are deactivated, not deleted, to keep order history consistent.
    await Coupon.updateOne({ _id: id }, { $set: { isActive: false } });
  } else {
    const removed = await Coupon.findByIdAndDelete(id).lean();
    if (!removed) throw notFound('Coupon');
  }
  await recordAudit(getAuth(req), { action: used ? 'coupon.deactivated' : 'coupon.deleted', targetType: 'coupon', targetId: id, summary: used ? 'Coupon deactivated (has redemptions)' : 'Coupon deleted', req });
  res.json({ ok: true, deactivated: Boolean(used) });
});
