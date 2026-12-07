/**
 * DEVELOPMENT SEED DATA — never run against production (the script refuses).
 *
 * Creates sample categories, products, banners and default homepage/settings content so the
 * storefront can be designed and tested locally. Product photography is Unsplash imagery used
 * as a placeholder until the business uploads real product photos through the dashboard.
 *
 * Deliberately NOT seeded:
 *  - service areas / PIN codes (the business must configure real delivery coverage)
 *  - admin accounts (use `npm run admin:create`)
 *  - reviews and orders (those must come from real customers)
 */
import { computeProductAggregates } from '../src/modules/catalog/catalog.mapper';
import { configureDns } from '../src/config/dns';
import { connectDatabase, disconnectDatabase } from '../src/lib/db';
import { env } from '../src/config/env';
import { Category, Product, type IImage } from '../src/models/catalog';
import { Coupon } from '../src/models/commerce';
import { Banner } from '../src/models/content';
import { ensureSystemRoles } from '../src/modules/admin/roles.service';
import { ensureHomepageSections } from '../src/modules/content/home.service';
import { getSettings } from '../src/modules/settings/settings.service';
import { Types } from 'mongoose';

const img = (id: string, alt: string): IImage => ({ url: `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80`, alt });

const IMAGES = {
  bananaDark: img('1762884601729-0eeeafbdfb8a', 'Golden banana wafers on a dark background'),
  bananaRows: img('1775377262379-9cd6a987514a', 'Thin banana slices laid out in rows'),
  potatoPile: img('1760997707695-f0b5527e5de9', 'Crisp potato wafers piled high'),
  potatoRidged: img('1783332488521-e4e247194586', 'Ridged potato wafers on a black plate'),
  potatoBag: img('1759465201025-0f4a876efa47', 'Potato wafers spilling from a golden pack'),
  mixRamekin: img('1788180075027-cb565f63e206', 'A ramekin of crunchy masala snack mix'),
  mixBowl: img('1788180074889-2950e53ee1ce', 'A ceramic bowl of spiced crunchy namkeen'),
  display: img('1791989396500-127d525aa9f7', 'Glass jars of fresh namkeen in warm sunlight'),
  papdiChaat: img('1788602563638-840d0d1d3ad2', 'Papdi chaat topped with yogurt, sev and pomegranate'),
  sevPuri: img('1788621138170-6854f17c9e2e', 'Sev puri topped with fresh coriander'),
  bhel: img('1788618817416-77683bd32819', 'Bhel with puffed rice and sev'),
  bhelCone: img('1788620644939-6f3158c6fb01', 'Puffed rice bhel served in a paper cone'),
  spices: img('1581600140682-d4e68c8cde32', 'Whole and ground spices on a wooden board'),
  spiceRows: img('1784382265423-d5b445f04405', 'Rows of colourful spices in bowls'),
};

const CATEGORIES = [
  { slug: 'banana-wafers', name: 'Banana Wafers', description: 'Kela wafers sliced paper-thin from raw bananas and fried crisp.', image: IMAGES.bananaDark, sortOrder: 1 },
  { slug: 'potato-wafers', name: 'Potato Wafers', description: 'Batata wafers — light, crunchy and seasoned the Gujarati way.', image: IMAGES.potatoPile, sortOrder: 2 },
  { slug: 'bhakharwadi', name: 'Bhakharwadi', description: 'Spiced, rolled and fried spirals — sweet, tangy and gently hot.', image: IMAGES.mixBowl, sortOrder: 3 },
  { slug: 'chaat-puri', name: 'Chaat Puri', description: 'Crisp puris and chaat essentials for an evening snack at home.', image: IMAGES.papdiChaat, sortOrder: 4 },
  { slug: 'namkeen', name: 'Namkeen', description: 'Traditional Gujarati mixtures, sev and farsan.', image: IMAGES.display, sortOrder: 5 },
];

type PackUnit = 'g' | 'kg';
interface SeedVariant {
  sku: string;
  grams: number;
  unit?: PackUnit;
  price: number;
  sale?: number;
  stock: number;
}
interface SeedProduct {
  slug: string;
  name: string;
  category: string;
  short: string;
  description: string;
  ingredients: string[];
  highlights: string[];
  images: IImage[];
  variants: SeedVariant[];
  featured?: boolean;
  bestSeller?: boolean;
  home?: number;
  tags: string[];
}

const rupees = (r: number) => r * 100;

const PRODUCTS: SeedProduct[] = [
  {
    slug: 'kela-wafers-salted',
    name: 'Kela Wafers — Classic Salted',
    category: 'banana-wafers',
    short: 'Raw-banana wafers, thinly sliced and lightly salted.',
    description:
      'Our everyday favourite. Raw bananas are peeled by hand, sliced paper-thin and fried in small batches until golden, then finished with a pinch of salt.\n\nLight, crisp and moreish — the wafer that goes with every cup of chai.',
    ingredients: ['Raw banana', 'Groundnut oil', 'Salt'],
    highlights: ['Fried in small batches', 'No added colours', 'Packed the same day'],
    images: [IMAGES.bananaDark, IMAGES.bananaRows],
    variants: [
      { sku: 'KW-SALT-100', grams: 100, price: rupees(40), stock: 120 },
      { sku: 'KW-SALT-200', grams: 200, price: rupees(75), sale: rupees(70), stock: 80 },
      { sku: 'KW-SALT-500', grams: 500, price: rupees(180), stock: 30 },
    ],
    featured: true,
    bestSeller: true,
    home: 1,
    tags: ['banana', 'kela', 'chips'],
  },
  {
    slug: 'kela-wafers-pepper',
    name: 'Kela Wafers — Black Pepper',
    category: 'banana-wafers',
    short: 'Banana wafers dusted with cracked black pepper.',
    description: 'The same crisp kela wafer with a warming finish of freshly cracked black pepper and rock salt.',
    ingredients: ['Raw banana', 'Groundnut oil', 'Black pepper', 'Rock salt'],
    highlights: ['Freshly cracked pepper', 'Medium heat'],
    images: [IMAGES.bananaRows, IMAGES.bananaDark],
    variants: [
      { sku: 'KW-PEPR-100', grams: 100, price: rupees(45), stock: 60 },
      { sku: 'KW-PEPR-200', grams: 200, price: rupees(85), stock: 4 },
    ],
    home: 4,
    tags: ['banana', 'pepper'],
  },
  {
    slug: 'batata-wafers-salted',
    name: 'Batata Wafers — Salted',
    category: 'potato-wafers',
    short: 'Classic potato wafers with a clean, salty crunch.',
    description: 'Thin-cut potato wafers, fried crisp and salted just right. Simple, honest and impossible to stop eating.',
    ingredients: ['Potato', 'Groundnut oil', 'Salt'],
    highlights: ['Thin cut', 'Light and crisp'],
    images: [IMAGES.potatoPile, IMAGES.potatoBag],
    variants: [
      { sku: 'BW-SALT-100', grams: 100, price: rupees(35), stock: 150 },
      { sku: 'BW-SALT-250', grams: 250, price: rupees(80), sale: rupees(75), stock: 70 },
    ],
    featured: true,
    bestSeller: true,
    home: 2,
    tags: ['potato', 'batata', 'chips'],
  },
  {
    slug: 'batata-wafers-masala',
    name: 'Batata Wafers — Tikha Masala',
    category: 'potato-wafers',
    short: 'Ridged potato wafers tossed in our house tikha masala.',
    description: 'Ridged potato wafers coated in a hand-mixed masala of red chilli, amchur and black salt for a tangy, spicy kick.',
    ingredients: ['Potato', 'Groundnut oil', 'Red chilli', 'Dry mango powder', 'Black salt', 'Salt'],
    highlights: ['House masala blend', 'Spicy & tangy'],
    images: [IMAGES.potatoRidged, IMAGES.potatoPile],
    variants: [
      { sku: 'BW-MSLA-100', grams: 100, price: rupees(40), stock: 90 },
      { sku: 'BW-MSLA-250', grams: 250, price: rupees(90), stock: 0 },
    ],
    home: 5,
    tags: ['potato', 'masala', 'spicy'],
  },
  {
    slug: 'butter-bhakharwadi',
    name: 'Butter Bhakharwadi',
    category: 'bhakharwadi',
    short: 'Flaky spirals with a sweet-spicy filling, enriched with butter.',
    description:
      'A Gujarati classic made the slow way: a besan-and-maida dough rolled with a filling of sesame, poppy seeds, coconut and our spice blend, then sliced and fried. Butter in the dough gives a richer, flakier bite.',
    ingredients: ['Gram flour', 'Refined wheat flour', 'Butter', 'Sesame', 'Poppy seeds', 'Desiccated coconut', 'Sugar', 'Spices', 'Groundnut oil'],
    highlights: ['Rich butter dough', 'Sweet, tangy and mildly hot'],
    images: [IMAGES.mixBowl, IMAGES.spices],
    variants: [
      { sku: 'BH-BUTR-200', grams: 200, price: rupees(90), stock: 50 },
      { sku: 'BH-BUTR-500', grams: 500, price: rupees(210), sale: rupees(199), stock: 25 },
    ],
    featured: true,
    home: 3,
    tags: ['bhakharwadi', 'butter', 'farsan'],
  },
  {
    slug: 'mini-bhakharwadi',
    name: 'Mini Bhakharwadi',
    category: 'bhakharwadi',
    short: 'Bite-sized bhakharwadi — perfect for snacking and gifting.',
    description: 'All the flavour of traditional bhakharwadi in a bite-sized spiral. Great for tea-time and lunch boxes.',
    ingredients: ['Gram flour', 'Refined wheat flour', 'Sesame', 'Poppy seeds', 'Sugar', 'Spices', 'Groundnut oil'],
    highlights: ['Bite-sized', 'Ideal for gifting'],
    images: [IMAGES.mixRamekin, IMAGES.mixBowl],
    variants: [
      { sku: 'BH-MINI-200', grams: 200, price: rupees(80), stock: 70 },
      { sku: 'BH-MINI-400', grams: 400, price: rupees(150), stock: 40 },
    ],
    bestSeller: true,
    home: 6,
    tags: ['bhakharwadi', 'mini'],
  },
  {
    slug: 'chaat-puri',
    name: 'Chaat Puri',
    category: 'chaat-puri',
    short: 'Crisp, flat puris made for papdi chaat at home.',
    description: 'Flat, crisp puris that hold up to chutneys and curd. Top with potato, chana, sev and chutneys for papdi chaat in minutes.',
    ingredients: ['Refined wheat flour', 'Semolina', 'Carom seeds', 'Salt', 'Groundnut oil'],
    highlights: ['Stays crisp under chutney', 'Ready to assemble'],
    images: [IMAGES.papdiChaat, IMAGES.sevPuri],
    variants: [
      { sku: 'CP-PURI-200', grams: 200, price: rupees(60), stock: 65 },
      { sku: 'CP-PURI-400', grams: 400, price: rupees(110), stock: 35 },
    ],
    featured: true,
    home: 7,
    tags: ['chaat', 'puri', 'papdi'],
  },
  {
    slug: 'bhel-mix',
    name: 'Bhel Mix',
    category: 'chaat-puri',
    short: 'Puffed rice, sev and crisp puri — ready for bhel.',
    description: 'A ready bhel base of puffed rice, nylon sev and crushed puri. Add onion, tomato and chutneys for a quick bhel.',
    ingredients: ['Puffed rice', 'Gram flour sev', 'Wheat puri', 'Groundnut oil', 'Turmeric', 'Salt'],
    highlights: ['Ready in 2 minutes'],
    images: [IMAGES.bhel, IMAGES.bhelCone],
    variants: [{ sku: 'CP-BHEL-250', grams: 250, price: rupees(55), stock: 45 }],
    tags: ['bhel', 'chaat'],
  },
  {
    slug: 'gujarati-mix-namkeen',
    name: 'Gujarati Mix Namkeen',
    category: 'namkeen',
    short: 'A classic farsan mixture of sev, gathiya, peanuts and more.',
    description: 'Our signature mixture: sev, gathiya, roasted peanuts, chana dal and curry leaves, tempered with mild spices. A little sweet, a little hot.',
    ingredients: ['Gram flour', 'Peanuts', 'Chana dal', 'Curry leaves', 'Sugar', 'Spices', 'Groundnut oil'],
    highlights: ['House recipe', 'Mild heat'],
    images: [IMAGES.display, IMAGES.mixRamekin],
    variants: [
      { sku: 'NM-GMIX-250', grams: 250, price: rupees(70), stock: 80 },
      { sku: 'NM-GMIX-500', grams: 500, price: rupees(130), sale: rupees(120), stock: 40 },
      { sku: 'NM-GMIX-1KG', grams: 1000, price: rupees(250), stock: 15 },
    ],
    bestSeller: true,
    home: 8,
    tags: ['mixture', 'farsan', 'namkeen'],
  },
  {
    slug: 'masala-sing',
    name: 'Masala Sing',
    category: 'namkeen',
    short: 'Besan-coated masala peanuts with a crunchy shell.',
    description: 'Peanuts coated in a spiced gram-flour batter and fried until crunchy. A perfect pairing with evening tea.',
    ingredients: ['Peanuts', 'Gram flour', 'Red chilli', 'Spices', 'Salt', 'Groundnut oil'],
    highlights: ['Extra crunchy coating'],
    images: [IMAGES.mixRamekin, IMAGES.spiceRows],
    variants: [{ sku: 'NM-SING-200', grams: 200, price: rupees(60), stock: 55 }],
    tags: ['peanuts', 'sing'],
  },
];

const hero = (n: number, alt: string): IImage => ({ url: `/images/hero/hero-${n}.jpg`, alt });

const BANNERS = [
  {
    eyebrow: 'Authentic Gujarati taste',
    headline: 'Tradition in',
    accent: 'Every Bite',
    description: 'Premium Gujarati namkeen & snacks, made with love and tradition.',
    image: hero(1, 'Brass bowl piled with golden banana wafers beside fresh bananas'),
    ctaLabel: 'Shop Now',
    ctaHref: '/products',
    sortOrder: 1,
  },
  {
    eyebrow: 'Classic farsan',
    headline: 'Namkeen made',
    accent: 'the old way',
    description: 'Mixtures, sev and gathiya tempered with care in small batches.',
    image: hero(2, 'Brass bowls of Gujarati namkeen mixture and roasted nuts'),
    ctaLabel: 'Shop Namkeen',
    ctaHref: '/categories/namkeen',
    sortOrder: 2,
  },
  {
    eyebrow: 'Hand-rolled bhakharwadi',
    headline: 'Spiced the way',
    accent: 'Gujarat does',
    description: 'Every blend is mixed in our kitchen for bhakharwadi that tastes like home.',
    image: hero(3, 'Brass plate of spiral bhakharwadi with spices'),
    ctaLabel: 'Explore Bhakharwadi',
    ctaHref: '/categories/bhakharwadi',
    sortOrder: 3,
  },
];

async function main(): Promise<void> {
  if (env.isProd) throw new Error('Refusing to seed development data in production');
  configureDns();
  await connectDatabase();
  await ensureSystemRoles();
  await getSettings();
  await ensureHomepageSections();

  const categoryIds = new Map<string, Types.ObjectId>();
  for (const c of CATEGORIES) {
    const doc = await Category.findOneAndUpdate({ slug: c.slug }, { $setOnInsert: { ...c, isActive: true, seo: {} } }, { upsert: true, returnDocument: 'after' });
    categoryIds.set(c.slug, doc._id);
  }

  for (const p of PRODUCTS) {
    const categoryId = categoryIds.get(p.category);
    if (!categoryId) throw new Error(`Unknown category ${p.category}`);
    const variants = p.variants.map((v) => ({
      _id: new Types.ObjectId(),
      sku: v.sku,
      packSize: { value: v.grams, unit: v.unit ?? 'g' },
      price: v.price,
      salePrice: v.sale ?? null,
      stock: v.stock,
      lowStockThreshold: 5,
      isActive: true,
    }));
    await Product.updateOne(
      { slug: p.slug },
      {
        $setOnInsert: {
          slug: p.slug,
          name: p.name,
          shortDescription: p.short,
          description: p.description,
          ingredients: p.ingredients,
          highlights: p.highlights,
          storage: 'Store in a cool, dry place. Once opened, keep in an airtight container.',
          shelfLife: 'Best before 60 days from packing',
          categoryId,
          images: p.images,
          variants,
          status: 'active',
          isFeatured: p.featured ?? false,
          isBestSeller: p.bestSeller ?? false,
          showOnHomepage: p.home != null,
          homepageOrder: p.home ?? 0,
          sortOrder: p.home ?? 50,
          tags: p.tags,
          seo: {},
          ...computeProductAggregates({ name: p.name, shortDescription: p.short, tags: p.tags, variants }),
        },
      },
      { upsert: true },
    );
  }

  if ((await Banner.countDocuments()) === 0) await Banner.insertMany(BANNERS.map((b) => ({ ...b, isActive: true })));

  await Coupon.updateOne(
    { code: 'WELCOME10' },
    { $setOnInsert: { code: 'WELCOME10', description: '10% off your first order (dev sample)', discountType: 'percentage', value: 10, maxDiscount: rupees(50), minOrderAmount: rupees(150), perUserLimit: 1, isActive: true } },
    { upsert: true },
  );

  console.warn(`Seeded ${CATEGORIES.length} categories, ${PRODUCTS.length} products, ${BANNERS.length} banners.`);
  console.warn('Next: create an admin with `npm run admin:create`, then add delivery PIN codes under Admin → Delivery.');
  await disconnectDatabase();
}

main().catch(async (err: unknown) => {
  console.error(err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
