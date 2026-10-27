/* eslint-disable @typescript-eslint/no-require-imports */
// Seed script for the multi-shop ecommerce platform
// Run with: bun run db:seed
const { PrismaClient } = require('@prisma/client')

const db = new PrismaClient()

// Image URLs use Unsplash for reliable, royalty-free product imagery
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`

async function main() {
  console.log('Seeding database...')

  // Clear existing data
  await db.order.deleteMany()
  await db.product.deleteMany()
  await db.category.deleteMany()
  await db.heroSlide.deleteMany()
  await db.setting.deleteMany()
  await db.shop.deleteMany()

  // -------- SHOPS --------
  const shops = await Promise.all([
    db.shop.create({
      data: {
        name: 'Golden Hive',
        slug: 'golden-hive',
        description: 'Pure, raw honey harvested from wild mountain meadows. From classic wildflower to rare manuka, every jar is unfiltered and unpasteurized to preserve natural goodness.',
        logo: img('photo-1587049352846-4ef4520d0a46'),
        banner: img('photo-1587049352846-4ef4520d0a46'),
        color: '#d97706',
        tagline: 'Raw. Pure. Natural.',
        featured: true,
        isActive: true,
      },
    }),
    db.shop.create({
      data: {
        name: 'Loom & Thread',
        slug: 'loom-thread',
        description: 'Timeless clothing crafted from organic fabrics. Minimal essentials, breathable silhouettes, and pieces designed to last for seasons — not trends.',
        logo: img('photo-1490481651871-ab68de25d43d'),
        banner: img('photo-1490481651871-ab68de25d43d'),
        color: '#0f766e',
        tagline: 'Wear fewer, better things.',
        featured: true,
        isActive: true,
      },
    }),
    db.shop.create({
      data: {
        name: 'Maison de Parfum',
        slug: 'maison-parfum',
        description: 'Artisan fragrances blending rare absolutes and modern molecules. Each scent tells a story — from sun-warmed citrus groves to smoky midnight oud.',
        logo: img('photo-1592945403244-b3fbafd7f539'),
        banner: img('photo-1592945403244-b3fbafd7f539'),
        color: '#7c3aed',
        tagline: 'Your story, bottled.',
        featured: true,
        isActive: true,
      },
    }),
    db.shop.create({
      data: {
        name: 'Voltmart Electronics',
        slug: 'voltmart',
        description: 'Smart gadgets, audio gear, and home tech that actually make life easier. Curated, tested, and backed by honest specs — no marketing fluff.',
        logo: img('photo-1498049794561-7780e7233301'),
        banner: img('photo-1498049794561-7780e7233301'),
        color: '#dc2626',
        tagline: 'Tech that just works.',
        featured: true,
        isActive: true,
      },
    }),
    db.shop.create({
      data: {
        name: 'Chapter & Verse',
        slug: 'chapter-verse',
        description: 'A handpicked bookshop of fiction, design, and thought. New releases, timeless classics, and indie press gems delivered to your door.',
        logo: img('photo-1521587760476-6c12a4b040da'),
        banner: img('photo-1521587760476-6c12a4b040da'),
        color: '#0369a1',
        tagline: 'Stories worth your shelves.',
        featured: false,
        isActive: true,
      },
    }),
    db.shop.create({
      data: {
        name: 'Terra Greens',
        slug: 'terra-greens',
        description: 'Living plants, seeds, and garden essentials. Bring the outdoors in with hardy houseplants, organic soil, and tools that last a lifetime.',
        logo: img('photo-1485955900006-10f4d324d411'),
        banner: img('photo-1485955900006-10f4d324d411'),
        color: '#16a34a',
        tagline: 'Grow something good.',
        featured: false,
        isActive: true,
      },
    }),
  ])

  const [honey, cloth, parfum, volt, books, plants] = shops

  // -------- CATEGORIES --------
  await Promise.all([
    db.category.create({ data: { name: 'Raw Honey', slug: 'raw-honey', icon: 'Droplet', shopId: honey.id } }),
    db.category.create({ data: { name: 'Honeycomb', slug: 'honeycomb', icon: 'Hexagon', shopId: honey.id } }),
    db.category.create({ data: { name: 'Beeswax', slug: 'beeswax', icon: 'Flame', shopId: honey.id } }),
    db.category.create({ data: { name: 'Tops', slug: 'tops', icon: 'Shirt', shopId: cloth.id } }),
    db.category.create({ data: { name: 'Bottoms', slug: 'bottoms', icon: 'Shirt', shopId: cloth.id } }),
    db.category.create({ data: { name: 'Outerwear', slug: 'outerwear', icon: 'Shirt', shopId: cloth.id } }),
    db.category.create({ data: { name: 'Eau de Parfum', slug: 'eau-de-parfum', icon: 'Sparkles', shopId: parfum.id } }),
    db.category.create({ data: { name: 'Eau de Toilette', slug: 'eau-de-toilette', icon: 'Sparkles', shopId: parfum.id } }),
    db.category.create({ data: { name: 'Candles', slug: 'candles', icon: 'Flame', shopId: parfum.id } }),
    db.category.create({ data: { name: 'Audio', slug: 'audio', icon: 'Headphones', shopId: volt.id } }),
    db.category.create({ data: { name: 'Wearables', slug: 'wearables', icon: 'Watch', shopId: volt.id } }),
    db.category.create({ data: { name: 'Smart Home', slug: 'smart-home', icon: 'House', shopId: volt.id } }),
    db.category.create({ data: { name: 'Fiction', slug: 'fiction', icon: 'Book', shopId: books.id } }),
    db.category.create({ data: { name: 'Design', slug: 'design', icon: 'Book', shopId: books.id } }),
    db.category.create({ data: { name: 'Houseplants', slug: 'houseplants', icon: 'Sprout', shopId: plants.id } }),
    db.category.create({ data: { name: 'Garden Tools', slug: 'garden-tools', icon: 'Sprout', shopId: plants.id } }),
  ])

  // -------- PRODUCTS --------
  // Golden Hive — Honey
  await db.product.create({ data: { name: 'Wildflower Raw Honey 500g', slug: 'wildflower-raw-honey-500g', description: 'Unfiltered wildflower honey from alpine meadows. Light amber, floral notes, naturally crystallizes over time.', price: 18.5, compareAtPrice: 24, image: img('photo-1558642452-9d2a7deb7f62'), stock: 120, category: 'Raw Honey', tags: '["bestseller","raw","organic"]', rating: 4.8, reviewsCount: 214, featured: true, shopId: honey.id } })
  await db.product.create({ data: { name: 'Manuka Honey MGO 250+ 250g', slug: 'manuka-honey-mgo-250', description: 'Premium New Zealand manuka honey with verified MGO 250+. Rich, earthy, and renowned for its natural potency.', price: 42.0, compareAtPrice: 52, image: img('photo-1587049352851-8d5e4ef4520d0a46'), stock: 45, category: 'Raw Honey', tags: '["premium","manuka"]', rating: 4.9, reviewsCount: 98, featured: true, shopId: honey.id } })
  await db.product.create({ data: { name: 'Acacia Honey 350g', slug: 'acacia-honey-350g', description: 'Pale, clear acacia honey that stays liquid for months. Delicate and sweet — perfect for tea and drizzling.', price: 14.0, image: img('photo-1554289775-7c9d2d0e4d2d'), stock: 200, category: 'Raw Honey', tags: '["light","sweet"]', rating: 4.6, reviewsCount: 67, shopId: honey.id } })
  await db.product.create({ data: { name: 'Pure Honeycomb Block 300g', slug: 'pure-honeycomb-block-300g', description: 'Edible honeycomb straight from the hive. Chew the wax, taste the honey — a true nature treat.', price: 22.5, image: img('photo-1587049352846-4ef4520d0a46'), stock: 60, category: 'Honeycomb', tags: '["natural","gift"]', rating: 4.7, reviewsCount: 41, featured: true, shopId: honey.id } })
  await db.product.create({ data: { name: 'Beeswax Candle Trio', slug: 'beeswax-candle-trio', description: 'Three hand-poured beeswax candles with a natural honey aroma. Clean-burning and long-lasting.', price: 28.0, compareAtPrice: 35, image: img('photo-1602874801006-5dec0d5e7c4f'), stock: 80, category: 'Beeswax', tags: '["candle","handmade"]', rating: 4.8, reviewsCount: 53, shopId: honey.id } })

  // Loom & Thread — Clothing
  await db.product.create({ data: { name: 'Organic Cotton Oversized Tee', slug: 'organic-cotton-oversized-tee', description: 'Heavyweight 240gsm organic cotton tee with a relaxed, lived-in fit. Pre-shrunk and garment-dyed.', price: 38.0, image: img('photo-1521572163476-78957e879df4'), stock: 300, category: 'Tops', tags: '["bestseller","organic","unisex"]', rating: 4.7, reviewsCount: 412, featured: true, shopId: cloth.id } })
  await db.product.create({ data: { name: 'Linen Relaxed Shirt', slug: 'linen-relaxed-shirt', description: 'Breathable European linen shirt with a soft, broken-in feel. Perfect for warm days and layering.', price: 72.0, compareAtPrice: 89, image: img('photo-1602810318383-e386cc2a3ccf'), stock: 140, category: 'Tops', tags: '["linen","summer"]', rating: 4.6, reviewsCount: 88, shopId: cloth.id } })
  await db.product.create({ data: { name: 'Wide-Leg Tencel Trousers', slug: 'wide-leg-tencel-trousers', description: 'Flowy wide-leg trousers in sustainable Tencel. Effortlessly elegant with a comfortable elastic waistband.', price: 86.0, image: img('photo-1594633312681-425c7b97ccd1'), stock: 95, category: 'Bottoms', tags: '["tencel","sustainable"]', rating: 4.5, reviewsCount: 64, shopId: cloth.id } })
  await db.product.create({ data: { name: 'Merino Wool Overcoat', slug: 'merino-wool-overcoat', description: 'Timeless mid-length overcoat in 100% merino wool. Tailored shoulders, satin lining, horn buttons.', price: 245.0, compareAtPrice: 320, image: img('photo-1539533018447-63fcce2678e3'), stock: 30, category: 'Outerwear', tags: '["premium","wool","winter"]', rating: 4.9, reviewsCount: 27, featured: true, shopId: cloth.id } })
  await db.product.create({ data: { name: 'Recycled Wool Scarf', slug: 'recycled-wool-scarf', description: 'Soft, oversized scarf knit from recycled wool. Generous length for multiple styling options.', price: 48.0, image: img('photo-1601924994987-69e26d50dc26'), stock: 110, category: 'Accessories', tags: '["recycled","winter"]', rating: 4.7, reviewsCount: 39, shopId: cloth.id } })

  // Maison de Parfum — Perfumes
  await db.product.create({ data: { name: 'Citrus Soleil Eau de Parfum 50ml', slug: 'citrus-soleil-edp-50ml', description: 'Sun-drenched bergamot, neroli, and warm cedar. A radiant daytime signature scent.', price: 95.0, image: img('photo-1541643600914-78265e9e3df3'), stock: 70, category: 'Eau de Parfum', tags: '["citrus","fresh","new"]', rating: 4.8, reviewsCount: 156, featured: true, shopId: parfum.id } })
  await db.product.create({ data: { name: 'Oud Nuit Eau de Parfum 50ml', slug: 'oud-nuit-edp-50ml', description: 'Smoky oud, black rose, and amber. A deep, mysterious fragrance for evenings.', price: 145.0, compareAtPrice: 175, image: img('photo-1592945403244-b3fbafd7f539'), stock: 40, category: 'Eau de Parfum', tags: '["oud","night","luxury"]', rating: 4.9, reviewsCount: 73, featured: true, shopId: parfum.id } })
  await db.product.create({ data: { name: 'Rose Velvet Eau de Toilette 100ml', slug: 'rose-velvet-edt-100ml', description: 'Damask rose, peony, and white musk. A soft, romantic everyday classic.', price: 68.0, image: img('photo-1541643600914-78265e9e3df3'), stock: 90, category: 'Eau de Toilette', tags: '["rose","floral"]', rating: 4.6, reviewsCount: 124, shopId: parfum.id } })
  await db.product.create({ data: { name: 'Soy Wax Scented Candle — Amber', slug: 'soy-wax-candle-amber', description: 'Hand-poured soy candle with amber, vanilla, and sandalwood. 50-hour burn time.', price: 32.0, compareAtPrice: 40, image: img('photo-1602874801006-5dec0d5e7c4f'), stock: 130, category: 'Candles', tags: '["candle","home","gift"]', rating: 4.7, reviewsCount: 88, shopId: parfum.id } })
  await db.product.create({ data: { name: 'Discovery Set — 5x5ml', slug: 'discovery-set-5x5ml', description: 'Five miniature vials of our signature scents. The perfect way to find your fragrance.', price: 45.0, image: img('photo-1587019688452-ef4520d0a46e'), stock: 100, category: 'Sets', tags: '["gift","sample","bestseller"]', rating: 4.9, reviewsCount: 203, featured: true, shopId: parfum.id } })

  // Voltmart — Electronics
  await db.product.create({ data: { name: 'Studio Wireless Headphones', slug: 'studio-wireless-headphones', description: 'Over-ear headphones with active noise cancellation, 40-hour battery, and Hi-Res certified audio.', price: 199.0, compareAtPrice: 249, image: img('photo-1505740420928-5e560c06d30e'), stock: 150, category: 'Audio', tags: '["audio","anc","wireless","bestseller"]', rating: 4.7, reviewsCount: 587, featured: true, shopId: volt.id } })
  await db.product.create({ data: { name: 'Pulse True Wireless Earbuds', slug: 'pulse-true-wireless-earbuds', description: 'Compact earbuds with adaptive EQ, IPX5 water resistance, and a 24-hour charging case.', price: 89.0, image: img('photo-1606220588913-b3aacb4d2f46'), stock: 220, category: 'Audio', tags: '["earbuds","wireless"]', rating: 4.5, reviewsCount: 342, shopId: volt.id } })
  await db.product.create({ data: { name: 'Trail GPS Smartwatch', slug: 'trail-gps-smartwatch', description: 'Rugged smartwatch with 14-day battery, multi-band GPS, and 100+ sport modes.', price: 279.0, compareAtPrice: 329, image: img('photo-1523275335684-37898b6baf30'), stock: 65, category: 'Wearables', tags: '["watch","gps","sports"]', rating: 4.8, reviewsCount: 128, featured: true, shopId: volt.id } })
  await db.product.create({ data: { name: 'Home Smart Hub 7"', slug: 'home-smart-hub-7', description: '7-inch smart home hub with voice control, routines, and a vibrant touchscreen.', price: 129.0, image: img('photo-1558089687-f282ffcbc0d4'), stock: 85, category: 'Smart Home', tags: '["smart","home"]', rating: 4.4, reviewsCount: 76, shopId: volt.id } })
  await db.product.create({ data: { name: 'Fast Wireless Charger Pad', slug: 'fast-wireless-charger-pad', description: '15W Qi wireless charging pad with foreign object detection and a non-slip surface.', price: 29.0, compareAtPrice: 39, image: img('photo-1583863788434-e58a36330cf3'), stock: 300, category: 'Accessories', tags: '["charger","wireless"]', rating: 4.6, reviewsCount: 214, shopId: volt.id } })

  // Chapter & Verse — Books
  await db.product.create({ data: { name: 'The Quiet Tide — Hardcover', slug: 'the-quiet-tide-hardcover', description: 'A bestselling novel about memory, longing, and the small choices that change everything.', price: 24.0, image: img('photo-1544947950-fa07a98d237f'), stock: 180, category: 'Fiction', tags: '["bestseller","fiction"]', rating: 4.7, reviewsCount: 1432, featured: true, shopId: books.id } })
  await db.product.create({ data: { name: 'Modern Scandinavian Design', slug: 'modern-scandinavian-design', description: 'A visual guide to Scandinavian design philosophy — furniture, textiles, and the art of living with less.', price: 38.0, image: img('photo-1481627834876-b7833e8f5570'), stock: 70, category: 'Design', tags: '["design","coffee-table"]', rating: 4.8, reviewsCount: 215, shopId: books.id } })
  await db.product.create({ data: { name: 'Letters to a Young Gardener', slug: 'letters-to-a-young-gardener', description: 'A heartfelt collection of essays on patience, growth, and tending to living things.', price: 19.5, compareAtPrice: 25, image: img('photo-1532012197267-da84d127e765'), stock: 120, category: 'Non-Fiction', tags: '["gift","essays"]', rating: 4.6, reviewsCount: 87, shopId: books.id } })

  // Terra Greens — Plants
  await db.product.create({ data: { name: 'Monstera Deliciosa — Medium', slug: 'monstera-deliciosa-medium', description: 'A statement plant with iconic split leaves. Thrives in bright indirect light. Potted in a 6" nursery pot.', price: 38.0, image: img('photo-1614594975525-e45190c55d0b'), stock: 60, category: 'Houseplants', tags: '["bestseller","indoor"]', rating: 4.8, reviewsCount: 256, featured: true, shopId: plants.id } })
  await db.product.create({ data: { name: 'Snake Plant — Laurentii', slug: 'snake-plant-laurentii', description: 'Nearly indestructible and air-purifying. Tolerates low light and infrequent watering.', price: 28.0, image: img('photo-1593482892290-f54927ae1bb1'), stock: 90, category: 'Houseplants', tags: '["easy","air-purifying"]', rating: 4.7, reviewsCount: 174, shopId: plants.id } })
  await db.product.create({ data: { name: 'Garden Pruning Shears', slug: 'garden-pruning-shears', description: 'Japanese steel bypass pruners with ergonomic handles. Cuts up to 1" branches cleanly.', price: 34.0, compareAtPrice: 45, image: img('photo-1416879592907-86be0f6417cd'), stock: 140, category: 'Garden Tools', tags: '["tool","steel"]', rating: 4.9, reviewsCount: 98, shopId: plants.id } })

  // -------- HERO SLIDES --------
  await db.heroSlide.create({ data: { title: 'Golden Hive — Pure Mountain Honey', subtitle: 'Raw, unfiltered, harvested by hand. Taste the meadow.', image: img('photo-1587049352846-4ef4520d0a46'), ctaText: 'Shop Honey', ctaLink: '/?shop=golden-hive', order: 1, isActive: true, bgColor: '#fef3c7' } })
  await db.heroSlide.create({ data: { title: 'Maison de Parfum — Your Story, Bottled', subtitle: 'Artisan fragrances from rare absolutes and modern molecules.', image: img('photo-1592945403244-b3fbafd7f539'), ctaText: 'Discover Scents', ctaLink: '/?shop=maison-parfum', order: 2, isActive: true, bgColor: '#f5d0fe' } })
  await db.heroSlide.create({ data: { title: 'Loom & Thread — Fewer, Better Things', subtitle: 'Organic fabrics, timeless silhouettes, designed to last.', image: img('photo-1490481651871-ab68de25d43d'), ctaText: 'Shop Clothing', ctaLink: '/?shop=loom-thread', order: 3, isActive: true, bgColor: '#ccfbf1' } })

  // -------- SETTINGS --------
  const settings = [
    { key: 'storeName', value: 'MallMart' },
    { key: 'storeTagline', value: 'One marketplace. Many stories.' },
    { key: 'announcement', value: 'Free shipping on orders over $50 — across all our shops.' },
    { key: 'announcementActive', value: 'true' },
    { key: 'currency', value: '$' },
    { key: 'primaryColor', value: '#d97706' },
    { key: 'footerAbout', value: 'MallMart brings together independent makers under one roof — honey artisans, fashion houses, perfumers, and more. Every shop is handpicked for craft and quality.' },
    { key: 'footerEmail', value: 'hello@mallmart.shop' },
    { key: 'footerPhone', value: '+1 (555) 010-2024' },
    { key: 'footerAddress', value: '128 Market Lane, Portland, OR' },
    { key: 'socialTwitter', value: 'https://twitter.com' },
    { key: 'socialInstagram', value: 'https://instagram.com' },
    { key: 'socialFacebook', value: 'https://facebook.com' },
    { key: 'shippingFlatRate', value: '5.99' },
    { key: 'shippingFreeThreshold', value: '50' },
  ]
  await db.setting.createMany({ data: settings })

  console.log('Seed complete.')
  console.log(`Shops: ${shops.length}, Categories: 16, Products: 28, HeroSlides: 3, Settings: ${settings.length}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
