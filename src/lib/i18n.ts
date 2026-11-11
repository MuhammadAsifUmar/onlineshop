/**
 * Lightweight i18n for Asif's Brothers Store.
 * Three locales: English (en), Urdu (ur), Pashto (ps).
 * Urdu & Pashto are RTL (Arabic script).
 *
 * Persisted in localStorage + cookie (cookie sent to server for SSR/default locale).
 * Single-route app — locale is app-state, not URL-based, per project constraint.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Locale = 'en' | 'ur' | 'ps'

export const LOCALES: { code: Locale; label: string; nativeLabel: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl' },
  { code: 'ps', label: 'Pashto', nativeLabel: 'پښتو', dir: 'rtl' },
]

type LocaleState = {
  locale: Locale
  setLocale: (l: Locale) => void
}

export const useLocale = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'en',
      setLocale: (l) => set({ locale: l }),
    }),
    { name: 'abs-locale' }
  )
)

export const getDir = (l: Locale): 'ltr' | 'rtl' =>
  LOCALES.find((x) => x.code === l)?.dir ?? 'ltr'

/**
 * Translation dictionary. Keys are grouped by namespace.
 * For unmapped keys, the English (or the key itself) is returned.
 */
type Dict = Record<string, string>

const en: Dict = {
  // Header / nav
  'nav.home': 'Home',
  'nav.shop': 'Shop',
  'nav.shops': 'Shops',
  'nav.trackOrder': 'Track Order',
  'nav.about': 'About',
  'nav.contact': 'Contact',
  'nav.admin': 'Admin',
  'nav.cart': 'Cart',
  'search.placeholder': 'Search products…',
  'search.acrossShops': 'Search across all shops…',
  'search.results': 'Search results',
  'search.noResults': 'No products match "{q}". Try a different keyword.',
  'search.clear': 'Clear',

  // Home sections
  'home.shopsEyebrow': 'Our marketplace',
  'home.shopsTitle': 'Explore our categories',
  'home.shopsSubtitle': 'A curated collection of authentic KPK specialties, all under one roof.',
  'home.featuredEyebrow': 'Featured',
  'home.featuredTitle': 'Featured products',
  'home.allEyebrow': 'Everything',
  'home.allTitle': 'All products',
  'home.browseByShop': 'Browse by category',
  'home.handpicked': 'Handpicked',
  'home.welcome': 'Welcome',

  // Product card
  'product.addToCart': 'Add to cart',
  'product.quickView': 'Quick view',
  'product.outOfStock': 'Out of stock',
  'product.inStock': 'In stock',
  'product.buyNow': 'Buy now',
  'product.selectOption': 'Select option',

  // Cart
  'cart.title': 'Your cart',
  'cart.empty': 'Your cart is empty',
  'cart.subtotal': 'Subtotal',
  'cart.shipping': 'Shipping',
  'cart.total': 'Total',
  'cart.freeShipping': 'Free shipping',
  'cart.checkout': 'Checkout',
  'cart.continueShopping': 'Continue shopping',
  'cart.remove': 'Remove',
  'cart.freeShippingProgress': 'Add {amount} more for free shipping',
  'cart.freeShippingUnlocked': 'You unlocked free shipping!',

  // Checkout
  'checkout.title': 'Checkout',
  'checkout.fullName': 'Full name',
  'checkout.email': 'Email',
  'checkout.phone': 'Phone',
  'checkout.address': 'Street address',
  'checkout.city': 'City',
  'checkout.zip': 'ZIP / Postal code',
  'checkout.notes': 'Order notes (optional)',
  'checkout.summary': 'Order summary',
  'checkout.placeOrder': 'Place order',
  'checkout.paymentMethod': 'Payment method',
  'checkout.orderConfirmed': 'Order confirmed!',
  'checkout.continueShopping': 'Continue shopping',

  // Footer
  'footer.about': 'About',
  'footer.customerService': 'Customer Service',
  'footer.company': 'Company',
  'footer.contact': 'Contact',
  'footer.rights': 'All rights reserved.',
  'footer.shopNow': 'Shop Now',
  'footer.visit': 'Visit',

  // Misc
  'common.loading': 'Loading…',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'common.currency': 'Rs. ',
}

const ur: Dict = {
  // Header / nav
  'nav.home': 'ہوم',
  'nav.shop': 'دکان',
  'nav.shops': 'دکانیں',
  'nav.trackOrder': 'آرڈر ٹریک کریں',
  'nav.about': 'ہمارے بارے میں',
  'nav.contact': 'رابطہ',
  'nav.admin': 'ایڈمن',
  'nav.cart': 'کارٹ',
  'search.placeholder': 'پروڈکٹس تلاش کریں…',
  'search.acrossShops': 'تمام دکانوں میں تلاش کریں…',
  'search.results': 'تلاش کے نتائج',
  'search.noResults': '"{q}" سے ملنے والی کوئی پروڈکٹ نہیں۔ دوسرا لفظ آزمائیں۔',
  'search.clear': 'صاف کریں',

  // Home sections
  'home.shopsEyebrow': 'ہماری مارکیٹ',
  'home.shopsTitle': 'ہماری categoris دیکھیں',
  'home.shopsSubtitle': 'مستند KPK کی خصوصیات، ایک چھت کے نیچے۔',
  'home.featuredEyebrow': 'نمایاں',
  'home.featuredTitle': 'نمایاں پروڈکٹس',
  'home.allEyebrow': 'سب کچھ',
  'home.allTitle': 'تمام پروڈکٹس',
  'home.browseByShop': 'Category کے مطابق دیکھیں',
  'home.handpicked': 'منتخب',
  'home.welcome': 'خوش آمدید',

  // Product card
  'product.addToCart': 'کارٹ میں شامل کریں',
  'product.quickView': 'فوری جائزہ',
  'product.outOfStock': 'ختم ہو گیا',
  'product.inStock': 'دستیاب',
  'product.buyNow': 'ابھی خریدیں',
  'product.selectOption': 'آپشن منتخب کریں',

  // Cart
  'cart.title': 'آپ کا کارٹ',
  'cart.empty': 'آپ کا کارٹ خالی ہے',
  'cart.subtotal': 'کل قیمت',
  'cart.shipping': 'ڈیلیوری',
  'cart.total': 'کل',
  'cart.freeShipping': 'مفت ڈیلیوری',
  'cart.checkout': 'چیک آؤٹ',
  'cart.continueShopping': 'خرداری جاری رکھیں',
  'cart.remove': 'ہٹائیں',
  'cart.freeShippingProgress': 'مفت ڈیلیوری کے لیے {amount} مزید درکار',
  'cart.freeShippingUnlocked': 'آپ نے مفت ڈیلیوری حاصل کر لی!',

  // Checkout
  'checkout.title': 'چیک آؤٹ',
  'checkout.fullName': 'پورا نام',
  'checkout.email': 'ای میل',
  'checkout.phone': 'فون',
  'checkout.address': 'پتہ',
  'checkout.city': 'شہر',
  'checkout.zip': 'پوسٹل کوڈ',
  'checkout.notes': 'آرڈر نوٹ (اختیاری)',
  'checkout.summary': 'آرڈر خلاصہ',
  'checkout.placeOrder': 'آرڈر دیں',
  'checkout.paymentMethod': 'ادائیگی کا طریقہ',
  'checkout.orderConfirmed': 'آرڈر کی تصدیق ہو گئی!',
  'checkout.continueShopping': 'خرداری جاری رکھیں',

  // Footer
  'footer.about': 'ہمارے بارے میں',
  'footer.customerService': 'کسٹمر سروس',
  'footer.company': 'کمپنی',
  'footer.contact': 'رابطہ',
  'footer.rights': 'جملہ حقوق محفوظ ہیں۔',
  'footer.shopNow': 'ابھی خریدیں',
  'footer.visit': 'دیکھیں',

  // Misc
  'common.loading': 'لوڈ ہو رہا ہے…',
  'common.save': 'محفوظ کریں',
  'common.cancel': 'منسوخ',
  'common.delete': 'حذف',
  'common.edit': 'ترمیم',
  'common.currency': 'روپے ',
}

const ps: Dict = {
  // Header / nav
  'nav.home': 'کور',
  'nav.shop': 'دکان',
  'nav.shops': 'دکاني',
  'nav.trackOrder': 'سپارلی پیښۍ وڅارئ',
  'nav.about': 'زموږ په اړه',
  'nav.contact': 'اړیکه',
  'nav.admin': 'اداره',
  'nav.cart': 'ټوکرۍ',
  'search.placeholder': 'محصولات ولټوئ…',
  'search.acrossShops': 'په ټولو دکانو کې ولټوئ…',
  'search.results': 'د لټون پایلې',
  'search.noResults': '"{q}" سره کوم محصول نشته. بله کلمه هڅه وکړئ.',
  'search.clear': 'پاک کړئ',

  // Home sections
  'home.shopsEyebrow': 'زموږ بازار',
  'home.shopsTitle': 'زموږ کټګوري وګورئ',
  'home.shopsSubtitle': 'اصيل KPK ځانګړتیاوې، یوه چت لاندې.',
  'home.featuredEyebrow': 'ځانګړي',
  'home.featuredTitle': 'ځانګړي محصولات',
  'home.allEyebrow': 'ټول',
  'home.allTitle': 'ټول محصولات',
  'home.browseByShop': 'د کټګورۍ له مخې وګورئ',
  'home.handpicked': 'ټاکل شوي',
  'home.welcome': 'ښه راغلاست',

  // Product card
  'product.addToCart': 'ټوکرۍ ته یې ور اضافه کړئ',
  'product.quickView': 'چټک کتنه',
  'product.outOfStock': 'خلاص شو',
  'product.inStock': 'شته',
  'product.buyNow': 'اوس یې واخلئ',
  'product.selectOption': 'بزینه وټاکئ',

  // Cart
  'cart.title': 'ستاسو ټوکرۍ',
  'cart.empty': 'ستاسو ټوکرۍ خالي ده',
  'cart.subtotal': 'فرعي مجموعه',
  'cart.shipping': 'لېږد',
  'cart.total': 'ټوله',
  'cart.freeShipping': 'وړیا لېږد',
  'cart.checkout': 'تادیه',
  'cart.continueShopping': 'پیرود ته دوام ورکړئ',
  'cart.remove': 'لرې کړئ',
  'cart.freeShippingProgress': 'د وړیا لېږد لپاره {amount} نور اړین',
  'cart.freeShippingUnlocked': 'تاسو وړیا لېږد ترلاسه کړ!',

  // Checkout
  'checkout.title': 'تادیه',
  'checkout.fullName': 'بشپړ نوم',
  'checkout.email': 'بریښنالیک',
  'checkout.phone': 'تلیفون',
  'checkout.address': 'پته',
  'checkout.city': 'ښار',
  'checkout.zip': 'پوسټ کوډ',
  'checkout.notes': 'سپارښت (اختیاري)',
  'checkout.summary': 'د سپارښتنې لنډیز',
  'checkout.placeOrder': 'سپارښتنه واستوئ',
  'checkout.paymentMethod': 'د تادیې طریقه',
  'checkout.orderConfirmed': 'سپارښتنه تایید شوه!',
  'checkout.continueShopping': 'پیرود ته دوام ورکړئ',

  // Footer
  'footer.about': 'زموږ په اړه',
  'footer.customerService': 'د پیرودونکو خدمتونه',
  'footer.company': 'شرکت',
  'footer.contact': 'اړیکه',
  'footer.rights': 'ټول حقوق خوندي دي.',
  'footer.shopNow': 'اوس یې واخلئ',
  'footer.visit': 'وګورئ',

  // Misc
  'common.loading': 'بارېږي…',
  'common.save': 'خوندي',
  'common.cancel': 'لغوه',
  'common.delete': 'ړنګول',
  'common.edit': 'سمون',
  'common.currency': 'روپۍ ',
}

const DICTS: Record<Locale, Dict> = { en, ur, ps }

/**
 * Translate a key for the given locale, interpolating {placeholders}.
 * Falls back to English, then to the key itself.
 */
export function t(key: string, locale: Locale = 'en', vars?: Record<string, string | number>): string {
  let str = DICTS[locale]?.[key] ?? DICTS.en[key] ?? key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
    }
  }
  return str
}

/** React hook: returns { t, locale, setLocale, dir } bound to current store state. */
export function useT() {
  const locale = useLocale((s) => s.locale)
  const setLocale = useLocale((s) => s.setLocale)
  return {
    locale,
    setLocale,
    dir: getDir(locale),
    t: (key: string, vars?: Record<string, string | number>) => t(key, locale, vars),
  }
}
