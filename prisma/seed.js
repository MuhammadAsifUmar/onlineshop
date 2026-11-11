/* eslint-disable @typescript-eslint/no-require-imports */
// Seed script for Asif's Brothers Store — multi-category Pakistani marketplace
// Run with: bun run db:seed
const { PrismaClient } = require('@prisma/client')

const db = new PrismaClient()

// Image URLs use Unsplash for reliable, royalty-free product imagery
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`

async function main() {
  console.log('Seeding database for Asif\'s Brothers Store...')

  // Clear existing data
  await db.order.deleteMany()
  await db.paymentGateway.deleteMany()
  await db.product.deleteMany()
  await db.category.deleteMany()
  await db.heroSlide.deleteMany()
  await db.setting.deleteMany()
  await db.shop.deleteMany()

  // -------- SHOP (single shop today; admin can promote categories to shops/subdomains later) --------
  const shop = await db.shop.create({
    data: {
      name: "Asif's Brothers Store",
      slug: 'asif-brothers-store',
      description:
        "Asif's Brothers Store brings the finest of Khyber Pakhtunkhwa to your doorstep — pure Charsadda honey, traditional Bilona ghee, handcrafted Peshawari chappals, premium dry fruits, and natural herbal remedies. Sourced directly from local farmers and artisans in Charsadda, with no middlemen, no adulteration — just authentic quality at honest prices.",
      logo: img('photo-1587049352846-4ef4520d0a46'),
      banner: img('photo-1587049352846-4ef4520d0a46'),
      color: '#b45309',
      tagline: 'Authentic KPK, delivered nationwide.',
      featured: true,
      isActive: true,
    },
  })

  // -------- CATEGORIES (7 categories — future-split-ready) --------
  const categories = await Promise.all([
    db.category.create({ data: { name: 'Honey', slug: 'honey', icon: 'Droplet', shopId: shop.id } }),
    db.category.create({ data: { name: 'Desi Ghee', slug: 'desi-ghee', icon: 'Flame', shopId: shop.id } }),
    db.category.create({ data: { name: 'Peshawari Chappal', slug: 'peshawari-chappal', icon: 'Footprints', shopId: shop.id } }),
    db.category.create({ data: { name: 'Dry Fruits', slug: 'dry-fruits', icon: 'Cherry', shopId: shop.id } }),
    db.category.create({ data: { name: 'Herbal & Unani', slug: 'herbal-unani', icon: 'Leaf', shopId: shop.id } }),
    db.category.create({ data: { name: 'Textiles & Khaddar', slug: 'textiles-khaddar', icon: 'Shirt', shopId: shop.id } }),
    db.category.create({ data: { name: 'Gift Hampers', slug: 'gift-hampers', icon: 'Gift', shopId: shop.id } }),
  ])
  const [honey, ghee, chappal, dryfruits, herbal, textiles, hampers] = categories

  // -------- PRODUCTS --------
  // Honey
  await db.product.create({ data: { name: 'Pure Sidr Honey 250g', slug: 'pure-sidr-honey-250g', description: 'Premium Sidr (Beri) honey from the hills of KPK. Dark amber, rich and aromatic — considered the king of honeys. Lab-tested for purity, no added sugar, no adulteration.', price: 899, compareAtPrice: 1100, image: img('photo-1587049352846-4ef4520d0a46'), stock: 120, category: 'Honey', tags: '["bestseller","sidr","lab-tested"]', rating: 4.9, reviewsCount: 187, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Palosa (Phulai) Honey 250g', slug: 'palosa-phulai-honey-250g', description: 'Light amber Palosa honey sourced from Phulai blossoms in Charsadda. Smooth, naturally sweet with delicate floral notes — perfect for daily use.', price: 499, compareAtPrice: 650, image: img('photo-1558642452-9d2a7deb7f62'), stock: 200, category: 'Honey', tags: '["palosa","phulai","charsadda"]', rating: 4.8, reviewsCount: 214, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Acacia (Bari Makhi) Honey 500g', slug: 'acacia-bari-makhi-honey-500g', description: 'Pure Acacia honey from large bees (Bari Makhi). Clear, light, stays liquid for months. Delicate sweetness ideal for tea and drizzling.', price: 750, image: img('photo-1554289775-7c9d2d0e4d2d'), stock: 90, category: 'Honey', tags: '["acacia","bari-makhi"]', rating: 4.7, reviewsCount: 67, shopId: shop.id } })
  await db.product.create({ data: { name: 'Wildflower Raw Honey 1kg', slug: 'wildflower-raw-honey-1kg', description: 'Raw, unfiltered wildflower honey from mountain meadows. Naturally crystallizes — a sign of purity. Unpasteurized to preserve enzymes.', price: 1450, compareAtPrice: 1800, image: img('photo-1587049352851-8d5e4ef4520d0a46'), stock: 60, category: 'Honey', tags: '["raw","wildflower","unpasteurized"]', rating: 4.8, reviewsCount: 53, shopId: shop.id } })
  await db.product.create({ data: { name: 'Honeycomb Block 300g', slug: 'honeycomb-block-300g', description: 'Edible honeycomb straight from the hive. Chew the wax, taste the honey — nature\'s original treat. A unique gift.', price: 950, image: img('photo-1587049352846-4ef4520d0a46'), stock: 40, category: 'Honey', tags: '["honeycomb","gift","natural"]', rating: 4.7, reviewsCount: 31, shopId: shop.id } })

  // Desi Ghee
  await db.product.create({ data: { name: 'Cow Desi Ghee (Bilona) 300g', slug: 'cow-desi-ghee-bilona-300g', description: 'Pure Cow Desi Ghee made by the traditional Bilona method — hand-churned from yogurt, slow-cooked to golden perfection. Rich aroma, granular texture, authentic taste.', price: 1399, compareAtPrice: 1700, image: img('photo-1602874801006-5dec0d5e7c4f'), stock: 80, category: 'Desi Ghee', tags: '["bestseller","bilona","cow"]', rating: 4.9, reviewsCount: 142, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Cow Desi Ghee (Bilona) 600g', slug: 'cow-desi-ghee-bilona-600g', description: 'Larger size of our signature Bilona Cow Ghee. Better value per gram. Same slow-churned purity.', price: 2650, image: img('photo-1602874801006-5dec0d5e7c4f'), stock: 50, category: 'Desi Ghee', tags: '["bilona","cow","family-pack"]', rating: 4.9, reviewsCount: 88, shopId: shop.id } })
  await db.product.create({ data: { name: 'Buffalo Desi Ghee 600g', slug: 'buffalo-desi-ghee-600g', description: 'Buffalo milk Desi Ghee — richer and higher in fat. Traditional method, deep flavor. Preferred for cooking and traditional sweets.', price: 2350, compareAtPrice: 2800, image: img('photo-1628027108955-9e9f7e3e3f5b'), stock: 65, category: 'Desi Ghee', tags: '["buffalo","cooking"]', rating: 4.7, reviewsCount: 54, shopId: shop.id } })

  // Peshawari Chappal
  await db.product.create({ data: { name: 'Classic Charsadda Chappal — Brown', slug: 'charsadda-chappal-brown', description: 'Hand-stitched Charsadda chappal in classic brown. Made by master cobblers in Prang. Durable leather, traditional design, comfortable fit. Sizes: 40-45.', price: 2200, compareAtPrice: 2800, image: img('photo-1542291026-7eec264c27ff'), stock: 35, category: 'Peshawari Chappal', tags: '["handmade","charsadda","leather"]', rating: 4.8, reviewsCount: 76, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Peshawari Chappal — Black Formal', slug: 'peshawari-chappal-black-formal', description: 'Elegant black Peshawari chappal for formal occasions. Handcrafted leather, reinforced sole. Sizes: 40-45.', price: 2500, image: img('photo-1600185365926-3a2ce3cdb9eb'), stock: 28, category: 'Peshawari Chappal', tags: '["formal","black"]', rating: 4.7, reviewsCount: 41, shopId: shop.id } })
  await db.product.create({ data: { name: 'Embellished Wedding Chappal — Tan', slug: 'wedding-chappal-tan', description: 'Special tan wedding chappal with decorative stitching. A favorite for grooms. Handcrafted in Charsadda. Sizes: 40-45.', price: 3800, compareAtPrice: 4500, image: img('photo-1556906781-9a412961c2b9'), stock: 18, category: 'Peshawari Chappal', tags: '["wedding","premium","gift"]', rating: 4.9, reviewsCount: 23, shopId: shop.id } })

  // Dry Fruits
  await db.product.create({ data: { name: 'Kashmiri Walnuts (Akhrot) 500g', slug: 'kashmiri-walnuts-500g', description: 'Premium Kashmiri walnuts — light, buttery, fresh. Hand-cracked, no broken pieces. Rich in omega-3.', price: 1450, compareAtPrice: 1800, image: img('photo-1508061253366-f74a1f71b8b6'), stock: 100, category: 'Dry Fruits', tags: '["walnuts","kashmiri"]', rating: 4.8, reviewsCount: 119, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Chilgoza (Pine Nuts) 250g', slug: 'chilgoza-pine-nuts-250g', description: 'Premium Chilgoza from KPK\'s high-altitude forests. Rare, hand-harvested, nutrient-dense. A luxury dry fruit.', price: 2950, image: img('photo-1599930113854-d6d7fd521f10'), stock: 45, category: 'Dry Fruits', tags: '["chilgoza","pine-nuts","premium"]', rating: 4.9, reviewsCount: 67, shopId: shop.id } })
  await db.product.create({ data: { name: 'Afghani Almonds (Kaghazi) 500g', slug: 'afghani-almonds-500g', description: 'Kaghazi (paper-shell) Afghani almonds — easy to crack, sweet flavor. Premium grade, clean and sorted.', price: 1650, compareAtPrice: 1950, image: img('photo-1570962010189-3a3d4e7f4e9d'), stock: 85, category: 'Dry Fruits', tags: '["almonds","afghani","kaghazi"]', rating: 4.7, reviewsCount: 94, shopId: shop.id } })
  await db.product.create({ data: { name: 'Dried Apricots (Jardalu) 500g', slug: 'dried-apricots-500g', description: 'Sun-dried apricots from Hunza. Naturally sweet, no added sugar. Rich in iron and fiber.', price: 950, image: img('photo-1601493700631-57369c8e3f6b'), stock: 70, category: 'Dry Fruits', tags: '["apricots","hunza","no-sugar"]', rating: 4.6, reviewsCount: 48, shopId: shop.id } })

  // Herbal & Unani
  await db.product.create({ data: { name: 'Pure Shilajit (Gold Grade) 20g', slug: 'pure-shilajit-gold-20g', description: 'Gold-grade Shilajit harvested from KPK\'s high mountains. Lab-tested for heavy metals. Traditional energy & vitality supplement.', price: 1850, compareAtPrice: 2400, image: img('photo-1559181567-c3190ca998b5'), stock: 50, category: 'Herbal & Unani', tags: '["shilajit","lab-tested","vitality"]', rating: 4.9, reviewsCount: 156, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Kalonji (Black Seed) Oil 100ml', slug: 'kalonji-oil-100ml', description: 'Cold-pressed Kalonji oil from pure black seeds. No additives. Traditionally used for immunity and wellness.', price: 650, image: img('photo-1611073761521-27e3f6771b7f'), stock: 130, category: 'Herbal & Unani', tags: '["kalonji","black-seed","cold-pressed"]', rating: 4.8, reviewsCount: 203, shopId: shop.id } })
  await db.product.create({ data: { name: 'Herbal Hair Oil (Rosemary + Amla) 200ml', slug: 'herbal-hair-oil-200ml', description: 'Traditional herbal hair oil blend — rosemary, amla, coconut. For stronger, healthier hair. Made in small batches.', price: 850, compareAtPrice: 1050, image: img('photo-1602874801006-5dec0d5e7c4f'), stock: 75, category: 'Herbal & Unani', tags: '["hair-care","herbal","amla"]', rating: 4.7, reviewsCount: 89, shopId: shop.id } })

  // Textiles & Khaddar
  await db.product.create({ data: { name: 'Handloom Khaddar Fabric (Winter) — Per Meter', slug: 'khaddar-fabric-winter-per-meter', description: 'Authentic handloom Khaddar fabric from KPK weavers. Warm, durable, perfect for winter shalwar kameez. Sold per meter.', price: 450, image: img('photo-1602810318383-e386cc2a3ccf'), stock: 200, category: 'Textiles & Khaddar', tags: '["khaddar","handloom","winter"]', rating: 4.7, reviewsCount: 42, shopId: shop.id } })
  await db.product.create({ data: { name: 'Peshawari Wool Shawl — Charcoal', slug: 'peshawari-wool-shawl-charcoal', description: 'Handwoven wool shawl in charcoal grey. Warm, lightweight, elegant. A winter essential.', price: 1950, compareAtPrice: 2500, image: img('photo-1601924994987-69e26d50dc26'), stock: 40, category: 'Textiles & Khaddar', tags: '["shawl","wool","winter"]', rating: 4.8, reviewsCount: 37, shopId: shop.id } })

  // Gift Hampers
  await db.product.create({ data: { name: 'Eid Sweet Hamper (Honey + Ghee + Dry Fruits)', slug: 'eid-sweet-hamper', description: 'A curated Eid hamper: 250g Sidr Honey + 300g Bilona Ghee + 250g Chilgoza + 250g Afghani Almonds. Gift-boxed with a personal note option.', price: 4500, compareAtPrice: 5500, image: img('photo-1544947950-fa07a98d237f'), stock: 30, category: 'Gift Hampers', tags: '["eid","gift","hamper"]', rating: 4.9, reviewsCount: 28, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Wedding Gift Box (Chappal + Shawl)', slug: 'wedding-gift-box-chappal-shawl', description: 'A wedding gift combo: one Wedding Chappal (tan) + one Peshawari Wool Shawl. Beautifully boxed. Perfect for grooms.', price: 5500, image: img('photo-1513885535751-8b9238bd345c'), stock: 15, category: 'Gift Hampers', tags: '["wedding","gift","combo"]', rating: 5.0, reviewsCount: 12, shopId: shop.id } })

  // -------- HERO SLIDES --------
  await db.heroSlide.create({ data: { title: 'Pure Charsadda Honey — Lab Tested', subtitle: 'Sidr, Palosa, Acacia & more. Straight from KPK beekeepers. No adulteration, ever.', image: img('photo-1587049352846-4ef4520d0a46'), ctaText: 'Shop Honey', ctaLink: '/?category=honey', order: 1, isActive: true, bgColor: '#fef3c7' } })
  await db.heroSlide.create({ data: { title: 'Bilona Desi Ghee — Made the Old Way', subtitle: 'Hand-churned, slow-cooked, pure. The ghee your grandmother would approve of.', image: img('photo-1602874801006-5dec0d5e7c4f'), ctaText: 'Shop Ghee', ctaLink: '/?category=desi-ghee', order: 2, isActive: true, bgColor: '#fce7f3' } })
  await db.heroSlide.create({ data: { title: 'Handcrafted Charsadda Chappals', subtitle: 'Made by master cobblers in Prang. Traditional leather, timeless style.', image: img('photo-1542291026-7eec264c27ff'), ctaText: 'Shop Chappals', ctaLink: '/?category=peshawari-chappal', order: 3, isActive: true, bgColor: '#e7e5e4' } })

  // -------- SETTINGS --------
  const settings = [
    { key: 'storeName', value: "Asif's Brothers Store" },
    { key: 'storeTagline', value: 'Authentic KPK, delivered nationwide.' },
    { key: 'announcement', value: 'Free delivery on orders above Rs. 4,000 — nationwide. COD available. 🚚' },
    { key: 'announcementActive', value: 'true' },
    { key: 'currency', value: 'Rs. ' },
    { key: 'currencySymbol', value: 'Rs. ' },
    { key: 'primaryColor', value: '#b45309' },
    { key: 'defaultLanguage', value: 'en' },
    { key: 'footerAbout', value: "Asif's Brothers Store brings the finest of Khyber Pakhtunkhwa to your doorstep — pure Charsadda honey, traditional Bilona ghee, handcrafted Peshawari chappals, premium dry fruits, and natural herbal remedies. Sourced directly from local farmers and artisans, with no middlemen and no adulteration." },
    { key: 'footerEmail', value: 'orders@asifbrothers.com' },
    { key: 'footerPhone', value: '+92 300 0000000' },
    { key: 'footerPhone2', value: '+92 311 0000000' },
    { key: 'footerAddress', value: 'Charsadda, Khyber Pakhtunkhwa, Pakistan' },
    { key: 'socialWhatsapp', value: 'https://wa.me/923000000000' },
    { key: 'socialFacebook', value: 'https://facebook.com/asifbrothers' },
    { key: 'socialInstagram', value: 'https://instagram.com/asifbrothers' },
    { key: 'socialYoutube', value: 'https://youtube.com/@asifbrothers' },
    { key: 'shippingFlatRate', value: '200' },
    { key: 'shippingFreeThreshold', value: '4000' },
  ]
  await db.setting.createMany({ data: settings })

  // -------- PAYMENT GATEWAYS --------
  const gateways = [
    {
      key: 'cod',
      displayName: 'Cash on Delivery',
      description: 'Pay in cash when your order arrives. Pakistan\'s most trusted payment method.',
      instructions: 'Please have the exact cash ready for the rider. Inspect your parcel before paying.',
      icon: '💵',
      isActive: true,
      isTestMode: false,
      sortOrder: 1,
      credentials: '{}',
    },
    {
      key: 'jazzcash',
      displayName: 'JazzCash',
      description: 'Mobile wallet & bank transfer via JazzCash. Instant, secure, widely used in Pakistan.',
      instructions: 'You will be redirected to JazzCash to complete your payment securely.',
      icon: '📱',
      isActive: false,
      isTestMode: true,
      sortOrder: 2,
      credentials: '{}',
    },
    {
      key: 'easypaisa',
      displayName: 'Easypaisa',
      description: 'Telenor Easypaisa mobile wallet & bank transfer. Fast and reliable.',
      instructions: 'You will receive a payment prompt on your Easypaisa account.',
      icon: '📲',
      isActive: false,
      isTestMode: true,
      sortOrder: 3,
      credentials: '{}',
    },
    {
      key: 'raast',
      displayName: 'Raast',
      description: 'Pakistan\'s government instant payment system. Free, instant bank-to-bank transfer.',
      instructions: 'Scan the Raast QR code or use your Raast ID to pay instantly.',
      icon: '🏦',
      isActive: false,
      isTestMode: true,
      sortOrder: 4,
      credentials: '{}',
    },
    {
      key: 'banktransfer',
      displayName: 'Bank Transfer',
      description: 'Direct bank deposit/transfer. Use for bulk or wholesale orders.',
      instructions: 'Transfer to: Meezan Bank, Account 0123456789012, Asif Brothers. Send slip to WhatsApp.',
      icon: '🏦',
      isActive: false,
      isTestMode: false,
      sortOrder: 5,
      credentials: '{}',
    },
    {
      key: 'stripe',
      displayName: 'Stripe (International Cards)',
      description: 'For overseas Pakistani customers paying with international debit/credit cards.',
      instructions: 'Secure card payment via Stripe. For international customers only.',
      icon: '💳',
      isActive: false,
      isTestMode: true,
      sortOrder: 6,
      credentials: '{}',
    },
  ]
  for (const g of gateways) {
    await db.paymentGateway.create({ data: g })
  }

  console.log('Seed complete.')
  console.log(`Shop: 1 (Asif's Brothers Store), Categories: 7, Products: 24, HeroSlides: 3, Settings: ${settings.length}, PaymentGateways: 6`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
