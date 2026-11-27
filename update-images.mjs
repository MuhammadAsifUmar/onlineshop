/**
 * Replaces external Unsplash image URLs with locally generated images
 * (public/products/*) across the live database: products, hero slides, shop.
 * Run AFTER bun gen-images.mjs completes: bun update-images.mjs
 */
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

// slug → local image
const PRODUCT_IMAGES = {
  'pure-sidr-honey-250g': '/products/honey-sidr.png',
  'palosa-phulai-honey-250g': '/products/honey-light.png',
  'acacia-bari-makhi-honey-500g': '/products/honey-light.png',
  'wildflower-raw-honey-1kg': '/products/honey-sidr.png',
  'honeycomb-block-300g': '/products/honeycomb.png',
  'cow-desi-ghee-bilona-300g': '/products/ghee-jar.png',
  'cow-desi-ghee-bilona-600g': '/products/ghee-jar.png',
  'buffalo-desi-ghee-600g': '/products/ghee-jar.png',
  'charsadda-chappal-brown': '/products/chappal-brown.png',
  'peshawari-chappal-black-formal': '/products/chappal-black.png',
  'wedding-chappal-tan': '/products/chappal-wedding.png',
  'kashmiri-walnuts-500g': '/products/walnuts.png',
  'chilgoza-pine-nuts-250g': '/products/pine-nuts.png',
  'afghani-almonds-500g': '/products/almonds.png',
  'dried-apricots-500g': '/products/apricots.png',
  'pure-shilajit-gold-20g': '/products/shilajit.png',
  'kalonji-oil-100ml': '/products/kalonji-oil.png',
  'herbal-hair-oil-200ml': '/products/hair-oil.png',
  'khaddar-fabric-winter-per-meter': '/products/khaddar.png',
  'peshawari-wool-shawl-charcoal': '/products/shawl.png',
  'eid-sweet-hamper': '/products/hamper-eid.png',
  'wedding-gift-box-chappal-shawl': '/products/hamper-wedding.png',
}

const HERO_IMAGES = {
  honey: '/products/hero-honey.png',
  ghee: '/products/hero-ghee.png',
  chappal: '/products/hero-chappal.png',
}

async function main() {
  // Products
  let updated = 0
  for (const [slug, image] of Object.entries(PRODUCT_IMAGES)) {
    const r = await db.product.updateMany({ where: { slug }, data: { image } })
    updated += r.count
  }
  console.log(`products updated: ${updated}/${Object.keys(PRODUCT_IMAGES).length}`)

  // Hero slides — match by ctaLink / title keywords
  const heroes = await db.heroSlide.findMany()
  for (const slide of heroes) {
    let image = null
    const t = `${slide.title} ${slide.subtitle} ${slide.ctaLink}`.toLowerCase()
    if (t.includes('honey')) image = HERO_IMAGES.honey
    else if (t.includes('ghee')) image = HERO_IMAGES.ghee
    else if (t.includes('chappal')) image = HERO_IMAGES.chappal
    if (image) {
      await db.heroSlide.update({ where: { id: slide.id }, data: { image } })
      console.log(`hero updated: ${slide.title} → ${image}`)
    } else {
      console.log(`hero SKIPPED (no match): ${slide.title}`)
    }
  }

  // Shop logo + banner
  const shop = await db.shop.findFirst()
  if (shop) {
    await db.shop.update({
      where: { id: shop.id },
      data: { logo: '/products/shop-logo.png', banner: '/products/shop-banner.png' },
    })
    console.log(`shop updated: ${shop.name} (logo + banner)`)
  }

  await db.$disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
