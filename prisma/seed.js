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
  await db.order.deleteMany()
  await db.customPage.deleteMany()
  await db.socialLink.deleteMany()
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

  console.log('Seed complete.')
  console.log(`Shop: 1, Categories: 7, Products: 24, HeroSlides: 3, Settings: ${settings.length}, PaymentGateways: 6, SocialLinks: ${socialLinks.length}, CustomPages: ${customPages.length}, Couriers: ${couriers.length}, Discounts: ${discounts.length}, Reviews: ${reviews.length}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
