import { DEFAULT_DELIVERY_RULES, type PublicSettingsDTO } from '@jan/shared';
import { env } from '../../config/env';
import { StoreSettings, type IStoreSettings } from '../../models/content';

const SETTINGS_ID = 'store';

export const DEFAULT_SETTINGS: Omit<IStoreSettings, '_id' | 'updatedAt'> = {
  store: {
    storeName: 'Jay Ambe Namkeen',
    tagline: 'Authentic Gujarati snacks, made fresh',
    description:
      'Small-batch wafers, bhakharwadi and namkeen made the traditional Gujarati way — fried fresh, packed with care and delivered to your door.',
    logo: null,
    favicon: null,
    announcement: null,
    seoTitle: 'Jay Ambe Namkeen — Authentic Gujarati Snacks',
    seoDescription: 'Fresh banana wafers, potato wafers, bhakharwadi, chaat puri and Gujarati namkeen delivered around Himmatnagar.',
    theme: { accent: 'herb', unreadTone: 'ink', readTone: 'muted' },
  },
  contact: {
    phone: null,
    whatsapp: null,
    email: null,
    supportHours: null,
    instagram: null,
    facebook: null,
    youtube: null,
    x: null,
  },
  delivery: {
    deliveryEnabled: true,
    freeDeliveryThreshold: DEFAULT_DELIVERY_RULES.freeDeliveryThreshold,
    deliveryCharge: DEFAULT_DELIVERY_RULES.deliveryCharge,
    minimumOrderAmount: 0,
    estimatedDeliveryText: 'Delivered within 24–48 hours',
    coverageNote: 'Currently delivering in and around Himmatnagar, Gujarat.',
  },
  policy: {
    allowReturns: true,
    allowReplacements: true,
    returnWindowHours: 48,
    requireImagesForDamage: false,
    policyNote:
      'Because our products are food items, returns and replacements are accepted only for damaged, incorrect, missing or quality-affected items reported within the return window.',
  },
};

export async function getSettings(): Promise<IStoreSettings> {
  const existing = await StoreSettings.findById(SETTINGS_ID).lean<IStoreSettings>();
  if (existing) {
    // Merge defaults so newly added fields always have a value.
    return {
      ...existing,
      store: { ...DEFAULT_SETTINGS.store, ...existing.store },
      contact: { ...DEFAULT_SETTINGS.contact, ...existing.contact },
      delivery: { ...DEFAULT_SETTINGS.delivery, ...existing.delivery },
      policy: { ...DEFAULT_SETTINGS.policy, ...existing.policy },
    };
  }
  const created = await StoreSettings.findOneAndUpdate(
    { _id: SETTINGS_ID },
    { $setOnInsert: DEFAULT_SETTINGS },
    { upsert: true, returnDocument: 'after' },
  ).lean<IStoreSettings>();
  if (!created) throw new Error('Failed to initialise settings');
  return created;
}

export async function updateSettingsSection<K extends 'store' | 'contact' | 'delivery' | 'policy'>(
  key: K,
  value: IStoreSettings[K],
): Promise<IStoreSettings> {
  await getSettings();
  await StoreSettings.updateOne({ _id: SETTINGS_ID }, { $set: { [key]: value } });
  return getSettings();
}

export function toPublicSettings(s: IStoreSettings): PublicSettingsDTO {
  return {
    store: s.store,
    contact: s.contact,
    delivery: s.delivery,
    policy: s.policy,
    maps: { provider: env.MAPS_PROVIDER, defaultCenter: { lat: env.MAP_DEFAULT_LAT, lng: env.MAP_DEFAULT_LNG } },
  };
}
