/**
 * Generates local product/hero/shop images and stores them in public/products/.
 * Run: bun gen-images.mjs
 */
import ZAI from 'z-ai-web-dev-sdk'
import fs from 'node:fs'
import path from 'node:path'

const OUT = path.join(process.cwd(), 'public', 'products')
fs.mkdirSync(OUT, { recursive: true })

const style = 'professional e-commerce product photography, clean warm cream background, soft natural lighting, high quality, detailed, centered composition'

const IMAGES = [
  // Hero banners (wide)
  { f: 'hero-honey.png', s: '1536x768', p: 'Wide banner: rustic wooden table with glass jars of golden Pakistani honey, honey dipper drizzling honey, honeycomb pieces, wildflowers, warm golden morning light, artisanal farm atmosphere, cinematic wide composition' },
  { f: 'hero-ghee.png', s: '1536x768', p: 'Wide banner: traditional clay pot and glass jar of golden desi ghee (clarified butter), hand-churned Bilona method, brass utensils, rustic Pakistani kitchen, warm amber tones, cinematic wide composition' },
  { f: 'hero-chappal.png', s: '1536x768', p: 'Wide banner: handcrafted Peshawari chappal leather sandals on rustic wooden workbench, leather crafting tools, tan and brown leather, artisan workshop, warm dramatic lighting, cinematic wide composition' },
  // Shop assets
  { f: 'shop-logo.png', s: '1024x1024', p: 'Minimal logo emblem for a Pakistani artisan marketplace: stylized honeybee and mountain silhouette in amber gold, circular badge, flat vector style, clean cream background' },
  { f: 'shop-banner.png', s: '1344x768', p: 'Wide marketplace display: collection of Pakistani artisan goods — honey jars, ghee pot, leather sandals, dried fruits, wool shawls arranged beautifully on wooden shelves, warm market atmosphere, natural light' },
  // Honey products
  { f: 'honey-sidr.png', s: '1024x1024', p: `Glass jar of dark amber Sidr honey with wooden honey dipper and label, ${style}` },
  { f: 'honey-light.png', s: '1024x1024', p: `Glass jar of light golden acacia honey with a few white flowers beside it, ${style}` },
  { f: 'honeycomb.png', s: '1024x1024', p: `Golden edible honeycomb block on a wooden plate, dripping honey, ${style}` },
  // Ghee
  { f: 'ghee-jar.png', s: '1024x1024', p: `Glass jar of golden granular desi ghee (clarified butter) with spoon, traditional Bilona method, ${style}` },
  // Chappals
  { f: 'chappal-brown.png', s: '1024x1024', p: `Pair of handcrafted brown Peshawari chappal leather sandals, traditional Norozi style with crossed straps, ${style}` },
  { f: 'chappal-black.png', s: '1024x1024', p: `Pair of elegant black Peshawari chappal leather sandals, formal style, ${style}` },
  { f: 'chappal-wedding.png', s: '1024x1024', p: `Pair of ornate tan wedding Peshawari chappals with decorative embroidery and stitching, festive premium look, ${style}` },
  // Dry fruits
  { f: 'walnuts.png', s: '1024x1024', p: `Wooden bowl of premium Kashmiri walnuts in shell, some cracked open, ${style}` },
  { f: 'pine-nuts.png', s: '1024x1024', p: `Small bowl of premium chilgoza pine nuts, elongated shape, ${style}` },
  { f: 'almonds.png', s: '1024x1024', p: `Wooden bowl of paper-shell Afghani kaghazi almonds, some shells cracked, ${style}` },
  { f: 'apricots.png', s: '1024x1024', p: `Bowl of sun-dried Hunza apricots, deep orange color, ${style}` },
  // Herbal
  { f: 'shilajit.png', s: '1024x1024', p: `Small glass jar of pure black shilajit resin with golden spoon, rocky mountain mineral, ${style}` },
  { f: 'kalonji-oil.png', s: '1024x1024', p: `Small amber glass bottle of black seed (kalonji) oil with dropper, black seeds scattered, ${style}` },
  { f: 'hair-oil.png', s: '1024x1024', p: `Glass bottle of herbal hair oil with rosemary sprigs and amla fruit beside it, ${style}` },
  // Textiles
  { f: 'khaddar.png', s: '1024x1024', p: `Folded bolts of handloom khaddar cotton fabric in earthy autumn colors, woven texture visible, ${style}` },
  { f: 'shawl.png', s: '1024x1024', p: `Charcoal grey handwoven wool shawl draped elegantly, soft fringe detail, ${style}` },
  // Hampers
  { f: 'hamper-eid.png', s: '1024x1024', p: `Elegant gift hamper box with honey jar, ghee jar, dry fruits and nuts, decorative ribbon, festive presentation, ${style}` },
  { f: 'hamper-wedding.png', s: '1024x1024', p: `Premium wedding gift box with tan leather chappals and folded wool shawl, elegant presentation, ${style}` },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function generateWithRetry(zai, prompt, size, retries = 5) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await zai.images.generations.create({ prompt, size })
    } catch (e) {
      const msg = String(e.message)
      const is429 = msg.includes('429') || msg.includes('Too many')
      const is4xx = msg.includes('status 4') && !is429
      if (is4xx) throw e // bad request — retrying won't help
      if (attempt === retries) throw e
      const wait = is429 ? 30000 * attempt : 5000 * attempt
      console.log(`  retry ${attempt}/${retries} in ${wait / 1000}s…`)
      await sleep(wait)
    }
  }
  throw new Error('unreachable')
}

async function main() {
  const zai = await ZAI.create()
  const done = []
  for (const img of IMAGES) {
    const out = path.join(OUT, img.f)
    if (fs.existsSync(out) && fs.statSync(out).size > 10000) {
      console.log(`skip (exists): ${img.f}`)
      done.push(img.f)
      continue
    }
    try {
      const res = await generateWithRetry(zai, img.p, img.s)
      const b64 = res?.data?.[0]?.base64
      if (!b64) throw new Error('no base64 in response')
      fs.writeFileSync(out, Buffer.from(b64, 'base64'))
      console.log(`generated: ${img.f}`)
      done.push(img.f)
      // pace requests to avoid 429s
      await sleep(4000)
    } catch (e) {
      console.error(`FAILED: ${img.f} — ${e.message}`)
    }
  }
  console.log(`\n${done.length}/${IMAGES.length} images ready in public/products/`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
