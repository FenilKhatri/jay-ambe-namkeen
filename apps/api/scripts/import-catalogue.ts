/**
 * Imports the real Jay Ambe Namkeen product catalogue (copy, tags, SEO).
 *
 * The catalogue has no prices, pack sizes, stock or photos, so products are created
 * `inactive` (hidden from the storefront). Add a pack size + photo in Admin → Products,
 * then set the status to Active. Re-running refreshes the copy but never touches
 * variants, images or status, so admin edits survive.
 */
import { computeProductAggregates } from '../src/modules/catalog/catalog.mapper';
import { configureDns } from '../src/config/dns';
import { connectDatabase, disconnectDatabase } from '../src/lib/db';
import { Category, Product } from '../src/models/catalog';
import { Types } from 'mongoose';

const CATEGORIES = [
  { slug: 'wafers-chips', name: 'Wafers & Chips', sortOrder: 1 },
  { slug: 'bhakharwadi', name: 'Bhakharwadi', sortOrder: 2 },
  { slug: 'puri-chaat', name: 'Puri & Chaat Items', sortOrder: 3 },
  { slug: 'namkeen-savouries', name: 'Namkeen & Savouries', sortOrder: 4 },
  { slug: 'sweet-snacks-biscuits', name: 'Sweet Snacks & Biscuits', sortOrder: 5 },
];

interface CatalogueItem {
  slug: string;
  name: string;
  category: string;
  short: string;
  description: string;
  highlights: string[];
  storage: string;
  tags: string[];
  seo: { title: string; description: string };
}

const PRODUCTS: CatalogueItem[] = [
  {
    slug: 'kela-wafers',
    name: 'Kela Wafers',
    category: 'wafers-chips',
    short:
      'Crispy and delicious banana wafers, sliced thin and prepared for the perfect anytime snack.',
    description:
      'Enjoy the delightful crunch of traditional Kela Wafers. Made from carefully selected bananas and sliced into thin pieces, these golden wafers bring a satisfying crispness to every bite. Perfect for tea-time, family gatherings or whenever you crave something delicious.',
    highlights: [
      'Thin and crispy banana slices',
      'Delicious traditional flavour',
      'Perfect tea-time companion',
      'Ideal for everyday snacking',
    ],
    storage: 'Store in a cool, dry place. Keep the pack tightly sealed after opening.',
    tags: [
      'kela wafers',
      'banana wafers',
      'banana chips',
      'crispy snacks',
      'Gujarati snacks',
      'tea-time snacks',
    ],
    seo: {
      title: 'Kela Wafers | Crispy Banana Wafers – Jay Ambe Namkeen',
      description:
        'Enjoy crispy and delicious Kela Wafers from Jay Ambe Namkeen. A perfect traditional banana snack for tea-time and everyday cravings.',
    },
  },
  {
    slug: 'bataka-wafers',
    name: 'Bataka Wafers',
    category: 'wafers-chips',
    short:
      'Light, crispy and irresistibly crunchy potato wafers made for every snack-loving moment.',
    description:
      'Bring home the classic taste of Bataka Wafers. Prepared from thinly sliced potatoes, these crunchy delights are perfect for enjoying with your evening tea, sharing with friends or adding a little extra happiness to your everyday moments.',
    highlights: [
      'Made from potato slices',
      'Thin and crispy texture',
      'Classic snack-time favourite',
      'Perfect for sharing',
    ],
    storage: 'Store in a cool, dry place. Reseal the pack after opening.',
    tags: [
      'bataka wafers',
      'batata wafers',
      'potato chips',
      'potato wafers',
      'crispy snacks',
      'Gujarati namkeen',
    ],
    seo: {
      title: 'Bataka Wafers | Crispy Potato Chips – Jay Ambe Namkeen',
      description:
        'Shop delicious Bataka Wafers at Jay Ambe Namkeen. Enjoy crispy, golden potato wafers, perfect for tea-time, gatherings and everyday snacking.',
    },
  },
  {
    slug: 'butter-bhakharwadi',
    name: 'Butter Bhakharwadi',
    category: 'bhakharwadi',
    short:
      'Delicious traditional bhakharwadi with a delightful crunch and rich, flavourful filling.',
    description:
      'Experience the irresistible taste of Butter Bhakharwadi, a beloved Indian savoury snack. With its signature spiral shape, crispy outer layer and flavourful filling, every bite delivers a wonderful combination of textures and traditional taste. A perfect addition to your tea-time snacks and festive celebrations.',
    highlights: [
      'Traditional spiral-shaped snack',
      'Crispy outer texture',
      'Flavourful savoury filling',
      'Perfect for tea-time and celebrations',
    ],
    storage: 'Keep in an airtight container in a cool and dry place. Protect from moisture.',
    tags: [
      'butter bhakharwadi',
      'bhakarwadi',
      'Gujarati snacks',
      'traditional namkeen',
      'crispy snacks',
      'tea-time snacks',
    ],
    seo: {
      title: 'Butter Bhakharwadi | Traditional Gujarati Snack – Jay Ambe',
      description:
        'Enjoy delicious Butter Bhakharwadi from Jay Ambe Namkeen. A traditional crispy savoury snack with a flavourful filling, perfect for tea-time.',
    },
  },
  {
    slug: 'mini-bhakharwadi',
    name: 'Mini Bhakharwadi',
    category: 'bhakharwadi',
    short: 'Bite-sized crispy bhakharwadi packed with traditional flavour in every little roll.',
    description:
      'Small in size, big on flavour! Mini Bhakharwadi brings you the classic taste of traditional bhakharwadi in a convenient bite-sized form. Its crispy texture and delicious savoury filling make it an ideal snack for family gatherings, celebrations and everyday munching.',
    highlights: [
      'Convenient bite-sized pieces',
      'Traditional bhakharwadi flavour',
      'Crispy and crunchy texture',
      'Great for parties and gatherings',
    ],
    storage:
      'Store in a cool, dry place. Keep sealed or transfer to an airtight container after opening.',
    tags: [
      'mini bhakharwadi',
      'mini bhakarwadi',
      'bite-sized snacks',
      'Gujarati namkeen',
      'traditional snacks',
      'crispy namkeen',
    ],
    seo: {
      title: 'Mini Bhakharwadi | Crispy Bite-Sized Snacks – Jay Ambe',
      description:
        'Buy Mini Bhakharwadi from Jay Ambe Namkeen. Enjoy bite-sized crispy traditional snacks, perfect for parties, tea-time and family gatherings.',
    },
  },
  {
    slug: 'paras-chaat-puri',
    name: 'Paras Chaat Puri',
    category: 'puri-chaat',
    short:
      'Crispy and crunchy chaat puris, perfect for preparing your favourite Indian street-style chaat.',
    description:
      'Bring the joy of street-style chaat to your home with Paras Chaat Puri. These crunchy puris make a wonderful base for preparing delicious chaat recipes. Pair them with chutneys, potatoes, chickpeas, yoghurt and your favourite toppings to create exciting snacks for family and friends.',
    highlights: [
      'Crunchy chaat puris',
      'Convenient for homemade chaat',
      'Great for creative snack recipes',
      'Ideal for parties and gatherings',
    ],
    storage:
      'Store in an airtight container in a cool, dry place. Avoid moisture to maintain crispness.',
    tags: [
      'Paras chaat puri',
      'chaat puri',
      'papdi',
      'chaat ingredients',
      'Indian street food',
      'crispy puri',
    ],
    seo: {
      title: 'Paras Chaat Puri | Crispy Puri for Chaat – Jay Ambe',
      description:
        'Prepare delicious street-style chaat at home with Paras Chaat Puri from Jay Ambe Namkeen. Crispy puris for your favourite chaat recipes.',
    },
  },
  {
    slug: 'soya-stick-light-fit',
    name: 'Soya Stick Light & Fit',
    category: 'namkeen-savouries',
    short: 'Crunchy and flavourful soya sticks that make every snack break more enjoyable.',
    description:
      'Add a little crunch to your day with Soya Stick Light & Fit. These delicious savoury sticks are a convenient snack for your tea breaks, office munching and relaxed evenings. Their crunchy texture makes them an enjoyable choice whenever you feel like having something tasty.',
    highlights: [
      'Crunchy stick-shaped snack',
      'Delicious savoury taste',
      'Convenient anytime snack',
      'Perfect for tea-time munching',
    ],
    storage: 'Keep in a cool, dry place. Seal the pack properly after opening.',
    tags: [
      'soya sticks',
      'light and fit',
      'soya snacks',
      'crunchy namkeen',
      'savoury snacks',
      'tea-time snacks',
    ],
    seo: {
      title: 'Soya Stick Light & Fit | Crunchy Soya Snacks – Jay Ambe',
      description:
        'Enjoy crunchy Soya Stick Light & Fit from Jay Ambe Namkeen. A delicious savoury snack for tea-time, office breaks and everyday cravings.',
    },
  },
  {
    slug: 'soya-chips-light-fit',
    name: 'Soya Chips Light & Fit',
    category: 'wafers-chips',
    short:
      'Enjoy the satisfying crunch of delicious Soya Chips Light & Fit, a tasty snack for every occasion.',
    description:
      'Make your snack moments more enjoyable with Soya Chips Light & Fit. Featuring a crunchy texture and savoury flavour, these chips are perfect for enjoying at home, during work breaks or while spending quality time with family and friends.',
    highlights: [
      'Crunchy chip-style snack',
      'Delicious savoury flavour',
      'Convenient snack option',
      'Great for everyday munching',
    ],
    storage: 'Store in a cool and dry place. Keep the packaging tightly sealed after opening.',
    tags: [
      'soya chips',
      'light and fit chips',
      'soya snacks',
      'crispy chips',
      'savoury snacks',
      'Indian snacks',
    ],
    seo: {
      title: 'Soya Chips Light & Fit | Crispy Soya Chips – Jay Ambe',
      description:
        'Shop Soya Chips Light & Fit at Jay Ambe Namkeen. Enjoy crunchy and delicious savoury chips, perfect for everyday snacking and tea-time.',
    },
  },
  {
    slug: 'kaju-biscuit',
    name: 'Kaju Biscuit',
    category: 'sweet-snacks-biscuits',
    short:
      'Delightfully delicious Kaju Biscuits with a rich cashew-inspired taste, perfect for your tea-time moments.',
    description:
      "Treat yourself to the delightful taste of Kaju Biscuit. A delicious biscuit choice for those who enjoy a little sweetness with their everyday tea or coffee. Whether you're hosting guests or enjoying a relaxing break, these biscuits bring a touch of sweetness to every moment.",
    highlights: [
      'Delicious biscuit snack',
      'Cashew-inspired flavour',
      'Perfect tea and coffee companion',
      'Great for serving guests',
    ],
    storage: 'Store in an airtight container in a cool, dry place. Protect from moisture.',
    tags: [
      'kaju biscuit',
      'cashew biscuits',
      'Indian biscuits',
      'sweet snacks',
      'tea-time biscuits',
      'bakery snacks',
    ],
    seo: {
      title: 'Kaju Biscuit | Delicious Cashew Biscuits – Jay Ambe Namkeen',
      description:
        'Enjoy delicious Kaju Biscuits from Jay Ambe Namkeen. A delightful sweet snack to pair with your morning tea, evening coffee or family gatherings.',
    },
  },
  {
    slug: 'ghau-chakari',
    name: 'Ghau Chakari',
    category: 'namkeen-savouries',
    short:
      'Traditional Gujarati wheat chakari with a delightful crunch and authentic savoury taste.',
    description:
      'Enjoy the traditional goodness of Ghau Chakari, a classic snack loved for its distinctive spiral shape and crunchy texture. A wonderful addition to your Gujarati snack collection, it is perfect for enjoying with tea, sharing with family or serving during festive occasions.',
    highlights: [
      'Traditional wheat-based snack',
      'Distinctive chakari shape',
      'Crunchy savoury texture',
      'Perfect for tea-time and celebrations',
    ],
    storage: 'Store in an airtight container in a cool and dry place. Keep away from moisture.',
    tags: [
      'ghau chakari',
      'wheat chakri',
      'Gujarati chakri',
      'traditional snacks',
      'Gujarati namkeen',
      'savoury snacks',
    ],
    seo: {
      title: 'Ghau Chakari | Traditional Gujarati Wheat Chakri – Jay Ambe',
      description:
        'Discover traditional Ghau Chakari at Jay Ambe Namkeen. Enjoy crunchy Gujarati wheat chakri, perfect for tea-time and festive celebrations.',
    },
  },
  {
    slug: 'strawberry-shakkarpara',
    name: 'Strawberry Shakkarpara',
    category: 'sweet-snacks-biscuits',
    short:
      'A delightful twist on traditional shakkarpara with a sweet strawberry-inspired flavour and crunchy bite.',
    description:
      'Give your sweet cravings a delicious twist with Strawberry Shakkarpara. Combining the familiar charm of traditional shakkarpara with a delightful strawberry-inspired flavour, this snack makes every bite a little more special. Perfect for festive celebrations, family gatherings or whenever you want something sweet and crunchy.',
    highlights: [
      'Strawberry-inspired flavour',
      'Sweet and crunchy snack',
      'A twist on traditional shakkarpara',
      'Great for celebrations and sharing',
    ],
    storage: 'Store in a cool, dry place in an airtight container. Protect from moisture.',
    tags: [
      'strawberry shakkarpara',
      'strawberry snacks',
      'sweet shakkarpara',
      'Indian sweets',
      'crunchy sweet snacks',
      'festive snacks',
    ],
    seo: {
      title: 'Strawberry Shakkarpara | Sweet Crunchy Snacks – Jay Ambe',
      description:
        'Try Strawberry Shakkarpara from Jay Ambe Namkeen. Enjoy a delightful strawberry-inspired twist on traditional Indian sweet snacks.',
    },
  },
  {
    slug: 'kshetrapal-methi-puri',
    name: 'Kshetrapal Methi Puri',
    category: 'namkeen-savouries',
    short:
      'Traditional-style Methi Puri with a delicious savoury flavour, perfect for tea-time and everyday snacking.',
    description:
      'Enjoy the familiar taste of traditional Methi Puri. Inspired by classic Gujarati savoury snacks, these puris offer a delicious way to add variety to your everyday snack time. Enjoy them with a cup of tea, serve them to guests or carry them along for a convenient snack.',
    highlights: [
      'Methi-flavoured savoury snack',
      'Traditional-style puri',
      'Perfect tea-time accompaniment',
      'Convenient for sharing and travelling',
    ],
    storage: 'Keep in a cool and dry place. Store in an airtight container after opening.',
    tags: [
      'Kshetrapal methi puri',
      'methi puri',
      'fenugreek snacks',
      'Gujarati snacks',
      'savoury puri',
      'traditional namkeen',
    ],
    seo: {
      title: 'Kshetrapal Methi Puri | Gujarati Savoury Snacks – Jay Ambe',
      description:
        'Enjoy Kshetrapal Methi Puri from Jay Ambe Namkeen. A traditional-style savoury snack with methi flavour, perfect for tea-time and everyday munching.',
    },
  },
];

async function main(): Promise<void> {
  configureDns();
  await connectDatabase();

  const categoryIds = new Map<string, unknown>();
  for (const c of CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: c.slug },
      { $setOnInsert: { ...c, isActive: true, seo: {} } },
      { upsert: true, returnDocument: 'after' },
    );
    categoryIds.set(c.slug, doc._id);
  }

  for (const p of PRODUCTS) {
    const categoryId = categoryIds.get(p.category);
    if (!categoryId) throw new Error(`Unknown category ${p.category}`);
    const existing = await Product.findOne({ slug: p.slug }, { variants: 1 }).lean();
    // Unique index on variants.sku rejects a second empty-variant product, and admin needs >=1 pack.
    // Placeholder pack is disabled (price 0, stock 0) so it can never be bought until edited.
    const variants = existing?.variants?.length
      ? existing.variants
      : [
          {
            _id: new Types.ObjectId(),
            sku: p.slug.toUpperCase(),
            packSize: { value: 250, unit: 'g' as const },
            price: 0,
            salePrice: null,
            stock: 0,
            lowStockThreshold: 5,
            isActive: false,
          },
        ];
    await Product.updateOne(
      { slug: p.slug },
      {
        $set: {
          name: p.name,
          shortDescription: p.short,
          description: p.description,
          highlights: p.highlights,
          storage: p.storage,
          categoryId,
          tags: p.tags,
          seo: p.seo,
          variants,
          ...computeProductAggregates({
            name: p.name,
            shortDescription: p.short,
            tags: p.tags,
            variants,
          }),
        },
        $setOnInsert: {
          slug: p.slug,
          ingredients: [],
          shelfLife: null,
          images: [],
          status: 'inactive',
        },
      },
      { upsert: true },
    );
  }

  console.warn(
    `Imported ${PRODUCTS.length} products into ${CATEGORIES.length} categories (new products start inactive).`,
  );
  await disconnectDatabase();
}

main().catch(async (err: unknown) => {
  console.error(err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
