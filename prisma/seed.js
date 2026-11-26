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
  await db.review.deleteMany()
  await db.discount.deleteMany()
  await db.shippingCourier.deleteMany()
  await db.article.deleteMany()
  await db.order.deleteMany()
  await db.customPage.deleteMany()
  await db.socialLink.deleteMany()
  await db.paymentGateway.deleteMany()
  await db.product.deleteMany()
  await db.category.deleteMany()
  await db.flashSale.deleteMany()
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
  // priceBreaks = bulk tier pricing (Alibaba-style): JSON [{qty, price}]
  await db.product.create({ data: { name: 'Pure Sidr Honey 250g', slug: 'pure-sidr-honey-250g', description: 'Premium Sidr (Beri) honey from the hills of KPK. Dark amber, rich and aromatic — considered the king of honeys. Lab-tested for purity, no added sugar, no adulteration.', price: 899, compareAtPrice: 1100, image: img('photo-1587049352846-4ef4520d0a46'), stock: 120, category: 'Honey', tags: '["bestseller","sidr","lab-tested"]', priceBreaks: '[{"qty":3,"price":849},{"qty":6,"price":799},{"qty":12,"price":749}]', rating: 4.9, reviewsCount: 187, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Palosa (Phulai) Honey 250g', slug: 'palosa-phulai-honey-250g', description: 'Light amber Palosa honey sourced from Phulai blossoms in Charsadda. Smooth, naturally sweet with delicate floral notes — perfect for daily use.', price: 499, compareAtPrice: 650, image: img('photo-1558642452-9d2a7deb7f62'), stock: 200, category: 'Honey', tags: '["palosa","phulai","charsadda"]', priceBreaks: '[{"qty":3,"price":469},{"qty":6,"price":439},{"qty":12,"price":399}]', rating: 4.8, reviewsCount: 214, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Acacia (Bari Makhi) Honey 500g', slug: 'acacia-bari-makhi-honey-500g', description: 'Pure Acacia honey from large bees (Bari Makhi). Clear, light, stays liquid for months. Delicate sweetness ideal for tea and drizzling.', price: 750, image: img('photo-1554289775-7c9d2d0e4d2d'), stock: 90, category: 'Honey', tags: '["acacia","bari-makhi"]', priceBreaks: '[{"qty":2,"price":720},{"qty":5,"price":680}]', rating: 4.7, reviewsCount: 67, shopId: shop.id } })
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
  await db.product.create({ data: { name: 'Kashmiri Walnuts (Akhrot) 500g', slug: 'kashmiri-walnuts-500g', description: 'Premium Kashmiri walnuts — light, buttery, fresh. Hand-cracked, no broken pieces. Rich in omega-3.', price: 1450, compareAtPrice: 1800, image: img('photo-1508061253366-f74a1f71b8b6'), stock: 100, category: 'Dry Fruits', tags: '["walnuts","kashmiri"]', priceBreaks: '[{"qty":2,"price":1380},{"qty":5,"price":1290}]', rating: 4.8, reviewsCount: 119, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Chilgoza (Pine Nuts) 250g', slug: 'chilgoza-pine-nuts-250g', description: 'Premium Chilgoza from KPK\'s high-altitude forests. Rare, hand-harvested, nutrient-dense. A luxury dry fruit.', price: 2950, image: img('photo-1599930113854-d6d7fd521f10'), stock: 45, category: 'Dry Fruits', tags: '["chilgoza","pine-nuts","premium"]', rating: 4.9, reviewsCount: 67, shopId: shop.id } })
  await db.product.create({ data: { name: 'Afghani Almonds (Kaghazi) 500g', slug: 'afghani-almonds-500g', description: 'Kaghazi (paper-shell) Afghani almonds — easy to crack, sweet flavor. Premium grade, clean and sorted.', price: 1650, compareAtPrice: 1950, image: img('photo-1570962010189-3a3d4e7f4e9d'), stock: 85, category: 'Dry Fruits', tags: '["almonds","afghani","kaghazi"]', rating: 4.7, reviewsCount: 94, shopId: shop.id } })
  await db.product.create({ data: { name: 'Dried Apricots (Jardalu) 500g', slug: 'dried-apricots-500g', description: 'Sun-dried apricots from Hunza. Naturally sweet, no added sugar. Rich in iron and fiber.', price: 950, image: img('photo-1601493700631-57369c8e3f6b'), stock: 70, category: 'Dry Fruits', tags: '["apricots","hunza","no-sugar"]', rating: 4.6, reviewsCount: 48, shopId: shop.id } })

  // Herbal & Unani
  await db.product.create({ data: { name: 'Pure Shilajit (Gold Grade) 20g', slug: 'pure-shilajit-gold-20g', description: 'Gold-grade Shilajit harvested from KPK\'s high mountains. Lab-tested for heavy metals. Traditional energy & vitality supplement.', price: 1850, compareAtPrice: 2400, image: img('photo-1559181567-c3190ca998b5'), stock: 50, category: 'Herbal & Unani', tags: '["shilajit","lab-tested","vitality"]', rating: 4.9, reviewsCount: 156, featured: true, shopId: shop.id } })
  await db.product.create({ data: { name: 'Kalonji (Black Seed) Oil 100ml', slug: 'kalonji-oil-100ml', description: 'Cold-pressed Kalonji oil from pure black seeds. No additives. Traditionally used for immunity and wellness.', price: 650, image: img('photo-1611073761521-27e3f6771b7f'), stock: 130, category: 'Herbal & Unani', tags: '["kalonji","black-seed","cold-pressed"]', rating: 4.8, reviewsCount: 203, shopId: shop.id } })
  await db.product.create({ data: { name: 'Herbal Hair Oil (Rosemary + Amla) 200ml', slug: 'herbal-hair-oil-200ml', description: 'Traditional herbal hair oil blend — rosemary, amla, coconut. For stronger, healthier hair. Made in small batches.', price: 850, compareAtPrice: 1050, image: img('photo-1602874801006-5dec0d5e7c4f'), stock: 75, category: 'Herbal & Unani', tags: '["hair-care","herbal","amla"]', rating: 4.7, reviewsCount: 89, shopId: shop.id } })

  // Textiles & Khaddar
  await db.product.create({ data: { name: 'Handloom Khaddar Fabric (Winter) — Per Meter', slug: 'khaddar-fabric-winter-per-meter', description: 'Authentic handloom Khaddar fabric from KPK weavers. Warm, durable, perfect for winter shalwar kameez. Sold per meter.', price: 450, image: img('photo-1602810318383-e386cc2a3ccf'), stock: 200, category: 'Textiles & Khaddar', tags: '["khaddar","handloom","winter"]', priceBreaks: '[{"qty":5,"price":430},{"qty":10,"price":410},{"qty":20,"price":385}]', rating: 4.7, reviewsCount: 42, shopId: shop.id } })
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

  // -------- SOCIAL LINKS (all major platforms — admin adds URLs) --------
  const socialLinks = [
    { platform: 'whatsapp', displayName: 'WhatsApp', url: 'https://wa.me/923000000000', sortOrder: 1, isActive: true },
    { platform: 'facebook', displayName: 'Facebook', url: 'https://facebook.com/asifbrothers', sortOrder: 2, isActive: true },
    { platform: 'instagram', displayName: 'Instagram', url: 'https://instagram.com/asifbrothers', sortOrder: 3, isActive: true },
    { platform: 'youtube', displayName: 'YouTube', url: 'https://youtube.com/@asifbrothers', sortOrder: 4, isActive: true },
    { platform: 'tiktok', displayName: 'TikTok', url: 'https://tiktok.com/@asifbrothers', sortOrder: 5, isActive: true },
    { platform: 'x', displayName: 'X / Twitter', url: 'https://twitter.com/asifbrothers', sortOrder: 6, isActive: true },
    { platform: 'email', displayName: 'Email', url: 'mailto:orders@asifbrothers.com', sortOrder: 7, isActive: true },
    { platform: 'linkedin', displayName: 'LinkedIn', url: '', sortOrder: 8, isActive: false },
    { platform: 'pinterest', displayName: 'Pinterest', url: '', sortOrder: 9, isActive: false },
    { platform: 'snapchat', displayName: 'Snapchat', url: '', sortOrder: 10, isActive: false },
    { platform: 'telegram', displayName: 'Telegram', url: '', sortOrder: 11, isActive: false },
  ]
  for (const s of socialLinks) {
    await db.socialLink.create({ data: s })
  }

  // -------- CUSTOM PAGES (admin-created page buttons + footer policy pages) --------
  const customPages = [
    {
      title: 'About Us',
      slug: 'about',
      icon: '🏪',
      excerpt: 'The story of Asif\'s Brothers Store — bringing authentic KPK products to Pakistan.',
      content: `<h2>Our Story</h2><p>Asif's Brothers Store was founded in Charsadda, Khyber Pakhtunkhwa, with a simple mission: to bring the finest authentic products of our region directly to customers across Pakistan — without the middlemen, without the adulteration, and without the markup.</p><p>From pure Charsadda honey harvested by local beekeepers, to Bilona desi ghee made the traditional way, to handcrafted Peshawari chappals stitched by master cobblers — every product we sell is sourced directly from the artisans and farmers of KPK.</p><h2>Our Promise</h2><p>• 100% authentic products, lab-tested where applicable<br/>• Direct sourcing — no middlemen<br/>• Fair prices for both customers and producers<br/>• Nationwide delivery with Cash on Delivery<br/>• Honest customer service on WhatsApp</p>`,
      showInNav: true,
      showInFooter: true,
      footerSection: 'company',
      sortOrder: 1,
      seoTitle: 'About Asif\'s Brothers Store — Authentic KPK Products',
      seoDescription: 'Learn about Asif\'s Brothers Store, founded in Charsadda, KPK, bringing authentic honey, ghee, chappals, dry fruits and more to Pakistan.',
      status: 'published',
    },
    {
      title: 'Contact Us',
      slug: 'contact',
      icon: '📞',
      excerpt: 'Get in touch with Asif\'s Brothers Store — WhatsApp, phone, email.',
      content: `<h2>Get in Touch</h2><p>We're here to help. Reach us on any of these channels:</p><ul><li><strong>WhatsApp:</strong> +92 300 0000000 (fastest)</li><li><strong>Phone:</strong> +92 311 0000000</li><li><strong>Email:</strong> orders@asifbrothers.com</li><li><strong>Address:</strong> Charsadda, Khyber Pakhtunkhwa, Pakistan</li></ul><h2>Business Hours</h2><p>Monday – Saturday: 9 AM – 8 PM (PKT)<br/>Sunday: Closed (orders still accepted online)</p>`,
      showInNav: true,
      showInFooter: true,
      footerSection: 'company',
      sortOrder: 2,
      seoTitle: 'Contact Asif\'s Brothers Store',
      seoDescription: 'Contact Asif\'s Brothers Store on WhatsApp, phone, or email. Based in Charsadda, KPK.',
      status: 'published',
    },
    {
      title: 'Track Order',
      slug: 'track-order',
      icon: '📦',
      excerpt: 'Track your Asif\'s Brothers Store order status.',
      content: `<h2>Track Your Order</h2><p>Enter your order number (e.g. MM-XXXXXX) below, or send it to us on WhatsApp for an instant update.</p><p>Most orders are delivered within 2-5 business days depending on your city. You'll receive a tracking number via WhatsApp once your order ships.</p>`,
      showInNav: true,
      showInFooter: true,
      footerSection: 'customer',
      sortOrder: 3,
      seoTitle: 'Track Your Order — Asif\'s Brothers Store',
      seoDescription: 'Track your Asif\'s Brothers Store order. Enter your order number or message us on WhatsApp.',
      status: 'published',
    },
    {
      title: 'Shipping & Delivery',
      slug: 'shipping',
      icon: '',
      excerpt: 'How we ship your order across Pakistan.',
      content: `<h2>Shipping Policy</h2><p>We deliver across Pakistan via TCS, Leopards, and CallCourier. Orders are processed within 24 hours and typically delivered within:</p><ul><li>Karachi, Lahore, Islamabad, Peshawar: 1-3 days</li><li>Other major cities: 2-4 days</li><li>Remote areas: 3-6 days</li></ul><h2>Shipping Rates</h2><p>• Flat rate: Rs. 200 nationwide<br/>• <strong>FREE shipping on orders above Rs. 4,000</strong><br/>• Large/bulk orders may incur additional charges (we'll confirm on WhatsApp)</p><h2>Cash on Delivery</h2><p>COD is available nationwide. Please have the exact cash ready for the rider. Inspect your parcel before paying.</p>`,
      showInNav: false,
      showInFooter: true,
      footerSection: 'customer',
      sortOrder: 4,
      seoTitle: 'Shipping & Delivery — Asif\'s Brothers Store',
      seoDescription: 'Shipping rates, delivery times, and COD policy for Asif\'s Brothers Store Pakistan.',
      status: 'published',
    },
    {
      title: 'Return & Refund Policy',
      slug: 'returns',
      icon: '',
      excerpt: 'Our return and refund policy.',
      content: `<h2>Returns & Refunds</h2><p>We want you to love your purchase. If something is wrong, here's our policy:</p><ul><li><strong>Damaged/incorrect items:</strong> Full refund or replacement within 7 days. Send a photo on WhatsApp.</li><li><strong>Honey/Ghee/Food items:</strong> Due to food safety, unopened seals only. No returns on opened food products.</li><li><strong>Chappals/Textiles:</strong> Unworn, original packaging, within 7 days. Size exchange available.</li><li><strong>Refund processing:</strong> 5-10 business days to original payment method or via bank transfer.</li></ul><p>To start a return, message us on WhatsApp with your order number and a photo of the item.</p>`,
      showInNav: false,
      showInFooter: true,
      footerSection: 'customer',
      sortOrder: 5,
      seoTitle: 'Return & Refund Policy — Asif\'s Brothers Store',
      seoDescription: 'Return and refund policy for Asif\'s Brothers Store.',
      status: 'published',
    },
    {
      title: 'Privacy Policy',
      slug: 'privacy',
      icon: '',
      excerpt: 'How we handle your data.',
      content: `<h2>Privacy Policy</h2><p>Asif's Brothers Store respects your privacy. We collect only the information needed to process your orders: name, phone, email, and shipping address.</p><ul><li>We never sell your data to third parties.</li><li>We use your phone/email only for order updates and customer service.</li><li>Payment details are processed securely by our payment partners (we never store card numbers).</li><li>You can request deletion of your data at any time via WhatsApp.</li></ul>`,
      showInNav: false,
      showInFooter: true,
      footerSection: 'customer',
      sortOrder: 6,
      seoTitle: 'Privacy Policy — Asif\'s Brothers Store',
      seoDescription: 'Privacy policy for Asif\'s Brothers Store.',
      status: 'published',
    },
    {
      title: 'Terms & Conditions',
      slug: 'terms',
      icon: '',
      excerpt: 'Terms of service.',
      content: `<h2>Terms & Conditions</h2><p>By using Asif's Brothers Store, you agree to:</p><ul><li>Providing accurate contact and shipping information for your orders.</li><li>Paying the agreed amount (via COD or online payment) before delivery.</li><li>Inspecting items at delivery; COD payments are final once accepted.</li><li>Not reselling our products as your own without permission.</li></ul><p>All product images and descriptions are property of Asif's Brothers Store. Prices and availability may change without notice.</p>`,
      showInNav: false,
      showInFooter: true,
      footerSection: 'customer',
      sortOrder: 7,
      seoTitle: 'Terms & Conditions — Asif\'s Brothers Store',
      seoDescription: 'Terms and conditions for Asif\'s Brothers Store.',
      status: 'published',
    },
    {
      title: 'Lifetime Guarantee',
      slug: 'lifetime-guarantee',
      icon: '',
      excerpt: 'Our quality guarantee on authentic products.',
      content: `<h2>Lifetime Quality Guarantee</h2><p>We stand behind the authenticity of every product we sell:</p><ul><li><strong>Pure honey:</strong> Lab-tested for purity. If adulteration is found, we refund 2x your money.</li><li><strong>Bilona ghee:</strong> Made from pure cow/buffalo milk, traditional method.</li><li><strong>Peshawari chappals:</strong> Hand-stitched by master cobblers. Free repair within 1 year.</li></ul><p>This is our promise to you — authentic KPK products, delivered with confidence.</p>`,
      showInNav: false,
      showInFooter: true,
      footerSection: 'customer',
      sortOrder: 8,
      seoTitle: 'Lifetime Guarantee — Asif\'s Brothers Store',
      seoDescription: 'Quality guarantee on all Asif\'s Brothers Store products.',
      status: 'published',
    },
  ]
  for (const p of customPages) {
    await db.customPage.create({ data: p })
  }

  // -------- SHIPPING COURIERS (admin-managed) --------
  const couriers = [
    { name: 'TCS', slug: 'tcs', code: 'TCS', trackingUrl: 'https://www.tcsexpress.com/Tracking?{{tracking}}', rateFlat: 200, rateFreeThreshold: 4000, estimatedDays: '1-3 days', isActive: true, sortOrder: 1 },
    { name: 'Leopards Courier', slug: 'leopards', code: 'LEO', trackingUrl: 'https://www.leopardscourierspk.com/track/?cn={{tracking}}', rateFlat: 180, rateFreeThreshold: 4000, estimatedDays: '2-4 days', isActive: true, sortOrder: 2 },
    { name: 'CallCourier', slug: 'callcourier', code: 'CC', trackingUrl: 'https://callcourier.com.pk/Tacking/?id={{tracking}}', rateFlat: 200, rateFreeThreshold: 4000, estimatedDays: '2-4 days', isActive: true, sortOrder: 3 },
    { name: 'Trax Online', slug: 'trax', code: 'TRX', trackingUrl: 'https://sonic.pk/t/{{tracking}}', rateFlat: 220, rateFreeThreshold: 4000, estimatedDays: '2-5 days', isActive: true, sortOrder: 4 },
    { name: 'Pakistan Post', slug: 'pakistan-post', code: 'PP', trackingUrl: 'https://ep.gov.pk/track/{{tracking}}', rateFlat: 150, rateFreeThreshold: 4000, estimatedDays: '3-7 days', isActive: false, sortOrder: 5 },
  ]
  for (const c of couriers) {
    await db.shippingCourier.create({ data: c })
  }

  // -------- DISCOUNTS / COUPONS (admin-managed) --------
  const discounts = [
    { code: 'WELCOME10', description: '10% off your first order', type: 'percent', value: 10, minOrder: 1000, maxDiscount: 500, isActive: true },
    { code: 'EID15', description: 'Eid special — 15% off (no cap)', type: 'percent', value: 15, minOrder: 2000, isActive: true },
    { code: 'FLAT200', description: 'Rs. 200 off orders above Rs. 3,000', type: 'flat', value: 200, minOrder: 3000, isActive: true },
    { code: 'FREESHIP', description: 'Free shipping on any order', type: 'flat', value: 200, minOrder: 0, isActive: false },
    { code: 'BULK500', description: 'Rs. 500 off bulk orders above Rs. 10,000', type: 'flat', value: 500, minOrder: 10000, isActive: true },
  ]
  for (const d of discounts) {
    await db.discount.create({ data: d })
  }

  // -------- REVIEWS (sample, mixed pending/approved/rejected) --------
  const reviews = [
    { productId: 'sample-sidr-honey', productName: 'Pure Sidr Honey 250g', customerName: 'Imran Khan', customerEmail: 'imran@example.com', rating: 5, title: 'Best honey I have tasted', body: 'Truly pure — the aroma and taste are amazing. Will order again!', status: 'approved' },
    { productId: 'sample-sidr-honey', productName: 'Pure Sidr Honey 250g', customerName: 'Fatima A.', customerEmail: 'fatima@example.com', rating: 5, title: 'Lab tested, real deal', body: 'Got it tested at a local lab — 100% pure. Highly recommend.', status: 'approved' },
    { productId: 'sample-bilona-ghee', productName: 'Cow Desi Ghee (Bilona) 300g', customerName: 'Ayesha M.', customerEmail: 'ayesha@example.com', rating: 5, title: 'Tastes like grandmother\'s ghee', body: 'Aromatic and pure. Reminds me of village ghee. Worth the price.', status: 'approved' },
    { productId: 'sample-bilona-ghee', productName: 'Cow Desi Ghee (Bilona) 300g', customerName: 'Sajid R.', customerEmail: 'sajid@example.com', rating: 4, title: 'Good but pricey', body: 'Quality is excellent but a bit expensive for daily use.', status: 'pending' },
    { productId: 'sample-chappal', productName: 'Classic Charsadda Chappal — Brown', customerName: 'Bilal K.', customerEmail: 'bilal@example.com', rating: 5, title: 'Comfortable and durable', body: 'Wore it for 3 months now — still going strong. Stitching is solid.', status: 'approved', imageUrl: '' },
    { productId: 'sample-chappal', productName: 'Classic Charsadda Chappal — Brown', customerName: 'Anonymous', customerEmail: '', rating: 2, title: 'Size runs small', body: 'Ordered my usual size but it was tight. Quality is good though.', status: 'pending' },
    { productId: 'sample-shilajit', productName: 'Pure Shilajit (Gold Grade) 20g', customerName: 'Dr. Hassan', customerEmail: 'hassan@example.com', rating: 5, title: 'Genuine product', body: 'Lab-tested for heavy metals as advertised. Good quality shilajit.', status: 'approved' },
    { productId: 'sample-walnuts', productName: 'Kashmiri Walnuts (Akhrot) 500g', customerName: 'Zainab F.', customerEmail: 'zainab@example.com', rating: 4, title: 'Fresh and buttery', body: 'Good quality walnuts. Some broken pieces but mostly whole.', status: 'approved' },
    { productId: 'sample-walnuts', productName: 'Kashmiri Walnuts (Akhrot) 500g', customerName: 'Tariq M.', customerEmail: 'tariq@example.com', rating: 1, title: 'Stale batch', body: 'Tasted old and rancid. Disappointed.', status: 'rejected' },
  ]
  for (const r of reviews) {
    await db.review.create({ data: r })
  }

  // -------- BLOG ARTICLES (content marketing for SEO) --------
  const articles = [
    {
      title: '5 Ways to Use Sidr Honey (And Why It\'s Worth the Price)',
      slug: '5-ways-to-use-sidr-honey',
      excerpt: 'Sidr honey is the king of honeys — dark, rich, and packed with natural goodness. Here are 5 ways to use it daily.',
      content: `<h2>Why Sidr Honey?</h2><p>Sidr honey comes from the Sidr (Beri) tree, native to the arid regions of Pakistan. It's darker, thicker, and more aromatic than regular honey — and it's considered the purest, most potent honey in traditional medicine.</p><h2>1. Morning Wellness Drink</h2><p>Add 1 teaspoon of Sidr honey to a glass of warm water with a squeeze of lemon. Drink it on an empty stomach for energy + immunity. Many people report better digestion and fewer seasonal colds.</p><h2>2. Natural Cough Remedy</h2><p>Mix Sidr honey with freshly grated ginger and a pinch of black pepper. Take 1 teaspoon 2-3 times a day. It coats the throat and soothes coughs — a traditional remedy used for generations in KPK.</p><h2>3. Drizzled Over Breakfast</h2><p>Sidr honey's rich, caramel-like flavor makes it perfect over yogurt, oatmeal, or fresh fruit. A little goes a long way — its bold taste means you use less.</p><h2>4. Post-Workout Recovery</h2><p>1 teaspoon straight from the spoon after exercise. Honey provides natural fast-absorbing carbohydrates, and Sidr's mineral content makes it ideal for recovery.</p><h2>5. Natural Face Mask</h2><p>Mix 1 teaspoon Sidr honey with a pinch of turmeric. Apply to clean skin for 10 minutes, then rinse. Honey's antibacterial properties + turmeric's anti-inflammatory make a simple, effective glow mask.</p><h2>How to Spot Fake Sidr Honey</h2><p>Real Sidr honey is dark amber, thick, and has a distinctive woody aroma. It crystallizes over time (a sign of purity). Always buy from a trusted source — at Asif's Brothers Store, our Sidr honey is lab-tested for purity.</p>`,
      coverImage: img('photo-1587049352846-4ef4520d0a46'),
      category: 'Health Tips',
      author: "Asif's Brothers Store",
      tags: '["honey","sidr","health","recipe"]',
      status: 'published',
      seoTitle: '5 Ways to Use Sidr Honey — Health Benefits + Recipes',
      seoDescription: 'Discover 5 ways to use Sidr honey daily — morning wellness drink, natural cough remedy, breakfast drizzle, post-workout recovery, and a face mask. Pure, lab-tested Sidr honey from KPK.',
    },
    {
      title: 'Bilona Ghee vs Regular Ghee: What\'s the Difference?',
      slug: 'bilona-ghee-vs-regular-ghee',
      excerpt: 'Bilona ghee is made the slow, traditional way — hand-churned from yogurt. Here\'s why it tastes better and costs more.',
      content: `<h2>What is Bilona Ghee?</h2><p>Bilona ghee is made using an ancient method: milk is curdled into yogurt, then hand-churned (using a wooden bilona) to extract butter, which is then slow-cooked into ghee. This is in contrast to the modern method, which uses cream directly and industrial machinery.</p><h2>Why the Traditional Method Matters</h2><p>The Bilona method preserves the natural enzymes and probiotics from the yogurt fermentation. The slow churning incorporates air, making the ghee lighter and easier to digest. The low-heat cooking preserves the nutrients that high-heat industrial methods destroy.</p><h2>Taste Difference</h2><p>Bilona ghee has a rich, nutty aroma and a granular texture. It tastes like the ghee your grandmother made. Industrial ghee is smoother but blander — and often made from milk powder or vegetable oils (read the label!).</p><h2>Health Benefits</h2><ul><li><strong>Higher in butyric acid</strong> — supports gut health and reduces inflammation</li><li><strong>Rich in fat-soluble vitamins</strong> — A, D, E, K (preserved by low-heat cooking)</li><li><strong>Easier to digest</strong> — the churning process breaks down fats</li><li><strong>Lower in trans fats</strong> — no industrial processing</li></ul><h2>How to Use Bilona Ghee</h2><p>1 teaspoon daily on warm roti, in daal, or melted over rice. For cooking, use it in place of oil for traditional dishes — the aroma elevates everything. Avoid high-heat frying; Bilona ghee is best for low-medium heat to preserve its nutrients.</p><h2>Why It Costs More</h2><p>Bilona ghee takes 8-10x longer to make than industrial ghee (the churning is slow). It also requires more milk — about 25-30 liters of milk yields 1 liter of Bilona ghee, vs 12-15 liters for industrial. You're paying for purity, tradition, and nutrition.</p>`,
      coverImage: img('photo-1602874801006-5dec0d5e7c4f'),
      category: 'Health Tips',
      author: "Asif's Brothers Store",
      tags: '["ghee","bilona","health","traditional"]',
      status: 'published',
      seoTitle: 'Bilona Ghee vs Regular Ghee — Taste, Health, and Why It Costs More',
      seoDescription: 'Bilona ghee is hand-churned from yogurt the traditional way. Learn why it tastes better, is healthier, and costs more than industrial ghee.',
    },
    {
      title: 'The Story of Charsadda Chappal: 200 Years of Craftsmanship',
      slug: 'story-of-charsadda-chappal',
      excerpt: 'The iconic Peshawari chappal has been made in Charsadda for generations. Meet the cobblers keeping the tradition alive.',
      content: `<h2>A Living Tradition</h2><p>Walk through the bazaars of Charsadda and you'll hear the rhythmic tapping of hammers on leather. The Peshawari chappal — also called the Charsadda chappal — has been made here for over 200 years, passed down through generations of master cobblers.</p><h2>What Makes a Charsadda Chappal Special?</h2><p>Unlike mass-produced sandals, a real Charsadda chappal is:</p><ul><li><strong>Hand-stitched</strong> — each pair takes 4-6 hours to make, with no machines</li><li><strong>Made from buffalo leather</strong> — durable and breathable</li><li><strong>Double-layered sole</strong> — the signature chunky look + long-lasting wear</li><li><strong>Custom-fitted</strong> — cobblers shape the leather to your foot</li></ul><h2>The Making Process</h2><p>1. <strong>Cutting the leather</strong> — patterns are hand-cut from buffalo hide<br/>2. <strong>Shaping the straps</strong> — strips are softened and formed<br/>3. <strong>Stitching</strong> — waxed thread, hand-stitched, no glue<br/>4. <strong>Sole assembly</strong> — two layers of leather + a rubber base<br/>5. <strong>Finishing</strong> — edges polished, leather conditioned</p><h2>Why They Last for Years</h2><p>A genuine Charsadda chappal, with proper care, lasts 3-5 years of regular wear. The leather molds to your foot, becoming more comfortable over time. When the sole wears out, a cobbler can re-sole it — making them more sustainable than throwaway sandals.</p><h2>Supporting Local Artisans</h2><p>By buying directly from Charsadda — like at Asif's Brothers Store — you support the master cobblers, not middlemen. Each purchase keeps a centuries-old craft alive.</p>`,
      coverImage: img('photo-1542291026-7eec264c27ff'),
      category: 'Stories',
      author: "Asif's Brothers Store",
      tags: '["chappal","charsadda","craft","story"]',
      status: 'published',
      seoTitle: 'The Story of Charsadda Chappal — 200 Years of Craftsmanship',
      seoDescription: 'The iconic Peshawari chappal has been hand-stitched in Charsadda for 200 years. Learn the craft process and why each pair lasts for years.',
    },
    {
      title: 'Shilajit: The Ancient Himalayan Secret for Energy',
      slug: 'shilajit-ancient-himalayan-secret',
      excerpt: 'Shilajit has been used in Ayurvedic and Unani medicine for 3,000 years. Here\'s what it does and how to use it safely.',
      content: `<h2>What is Shilajit?</h2><p>Shilajit is a sticky, tar-like substance that oozes from rocks in high mountain ranges — the Himalayas, Karakoram, and Hindu Kush. It forms over centuries from the decomposition of plant matter under pressure. Rich in fulvic acid and 80+ minerals, it's one of the most prized remedies in traditional medicine.</p><h2>Traditional Uses</h2><p>In Unani and Ayurvedic medicine, shilajit has been used for 3,000 years to:</p><ul><li>Boost energy and stamina</li><li>Improve cognitive function and memory</li><li>Support healthy aging</li><li>Enhance nutrient absorption</li><li>Promote testosterone in men (some studies suggest)</li></ul><h2>Modern Research</h2><p>Recent studies have shown shilajit may:</p><ul><li>Reduce inflammation (fulvic acid is anti-inflammatory)</li><li>Support mitochondrial function (cellular energy)</li><li>Protect against cognitive decline</li><li>Help regulate blood sugar</li></ul><h2>How to Take It</h2><p>A pea-sized amount (200-300mg) dissolved in warm water or milk, once daily. Start with a small amount and see how your body responds. Best taken in the morning — it can interfere with sleep if taken late.</p><h2>Safety + Purity</h2><p><strong>This is critical:</strong> shilajit can contain heavy metals (lead, arsenic, mercury) if not properly purified. Always buy lab-tested shilajit from a trusted source. At Asif's Brothers Store, our Gold Grade Shilajit is lab-tested for heavy metals — we provide the lab reports.</p><h2>Who Should Avoid It</h2><p>Don't take shilajit if you're pregnant, breastfeeding, or have a bleeding disorder. Consult your doctor if you take blood thinners or have high blood pressure.</p>`,
      coverImage: img('photo-1559181567-c3190ca998b5'),
      category: 'Health Tips',
      author: "Asif's Brothers Store",
      tags: '["shilajit","himalayan","health","energy"]',
      status: 'published',
      seoTitle: 'Shilajit: The Ancient Himalayan Secret for Energy — Benefits + Safety',
      seoDescription: 'Shilajit has been used for 3,000 years for energy, cognition, and healthy aging. Learn the benefits, how to take it, and why lab-testing for heavy metals is critical.',
    },
  ]
  for (const a of articles) {
    await db.article.create({ data: a })
  }

  // -------- FLASH DEALS (Daraz/Amazon-style lightning deals with countdown) --------
  const dealSpecs = [
    { slug: 'pure-sidr-honey-250g', discountPercent: 20, hours: 36, title: 'Flash Deals' },
    { slug: 'cow-desi-ghee-bilona-300g', discountPercent: 15, hours: 36, title: 'Flash Deals' },
    { slug: 'kashmiri-walnuts-500g', discountPercent: 25, hours: 48, title: 'Flash Deals' },
    { slug: 'charsadda-chappal-brown', discountPercent: 12, hours: 24, title: 'Flash Deals' },
    { slug: 'pure-shilajit-gold-20g', discountPercent: 18, hours: 48, title: 'Flash Deals' },
    { slug: 'afghani-almonds-500g', discountPercent: 20, hours: 36, title: 'Flash Deals' },
  ]
  let dealOrder = 0
  for (const spec of dealSpecs) {
    const p = await db.product.findUnique({ where: { slug: spec.slug } })
    if (!p) continue
    await db.flashSale.create({
      data: {
        title: spec.title,
        productId: p.id,
        discountPercent: spec.discountPercent,
        startsAt: new Date(),
        endsAt: new Date(Date.now() + spec.hours * 3600 * 1000),
        isActive: true,
        sortOrder: ++dealOrder,
      },
    })
  }

  console.log('Seed complete.')
  console.log(`Shop: 1, Categories: 7, Products: 24, FlashSales: ${dealOrder}, HeroSlides: 3, Settings: ${settings.length}, PaymentGateways: 6, SocialLinks: ${socialLinks.length}, CustomPages: ${customPages.length}, Couriers: ${couriers.length}, Discounts: ${discounts.length}, Reviews: ${reviews.length}, Articles: ${articles.length}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
