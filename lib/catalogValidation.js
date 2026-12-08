// Checks and cleans the catalog the admin page sends before it is saved.
// The server never trusts the browser: every field is checked here, unknown
// fields are dropped, and prices are given a currency and must be valid, so
// the website and Paystack always receive prices they can read.

import { ensureCurrency, MAX_PRICE_GHS, parsePriceAmount } from './price.js'

const TONES = ['pink', 'orange', 'green', 'pinkDark']
const LIMITS = {
  categories: 50,
  itemsPerCategory: 100,
  products: 300,
  extensions: 300,
  priceLines: 10,
}

// A problem the admin can fix; the message is shown on the admin page.
export class CatalogError extends Error {}

const fail = (message) => {
  throw new CatalogError(message)
}

// Plain one-line text: no control characters or angle brackets, trimmed.
function cleanText(value, maxLength) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

function requiredText(value, maxLength, what) {
  const text = cleanText(value, maxLength + 1)
  if (!text) fail(`${what} is missing.`)
  if (text.length > maxLength) fail(`${what} is too long (max ${maxLength} characters).`)
  return text
}

// Photos must be one of the site's own images or an https:// link.
function cleanImage(value, what, required) {
  const image = String(value ?? '').trim()
  if (!image) {
    if (required) fail(`${what} needs a photo.`)
    return ''
  }
  const isSiteImage = image.startsWith('/images/') && !image.includes('..') && !image.includes('\\')
  let isHttpsLink = false
  try {
    isHttpsLink = new URL(image).protocol === 'https:'
  } catch {
    isHttpsLink = false
  }
  if (image.length > 500 || /[\u0000-\u001f\u007f"<>`]/.test(image) || (!isSiteImage && !isHttpsLink)) {
    fail(`${what} has an invalid photo link. Upload the photo again.`)
  }
  return image
}

function checkAmount(amount, what) {
  if (amount > MAX_PRICE_GHS) fail(`${what}: price is too high (max GH₵${MAX_PRICE_GHS.toLocaleString('en-GH')}).`)
}

// Service prices keep the admin's wording ("From GHS 150 (Own Product)") but
// every line must contain an amount, and the currency is added if missing.
function cleanServicePrice(value, what) {
  const lines = (Array.isArray(value) ? value : String(value ?? '').split('\n'))
    .map((line) => cleanText(line, 151))
    .filter(Boolean)
  if (!lines.length) fail(`${what} needs a price.`)
  if (lines.length > LIMITS.priceLines) fail(`${what} has too many price lines (max ${LIMITS.priceLines}).`)
  const priced = lines.map((line) => {
    if (line.length > 150) fail(`${what}: a price line is too long (max 150 characters).`)
    const amount = parsePriceAmount(line)
    if (!amount) fail(`${what}: every price line needs an amount above 0, for example "From GHS 150".`)
    checkAmount(amount, what)
    return ensureCurrency(line)
  })
  return priced.length > 1 ? priced : priced[0]
}

// Product and extension prices are stored in one standard form: "GH₵180".
function standardPrice(value, what) {
  const amount = parsePriceAmount(value)
  if (!amount) return null
  checkAmount(amount, what)
  return `GH₵${Number(amount.toFixed(2))}`
}

// Keeps an item's id only if it has one: the shop builds its own id from the
// name otherwise, and shoppers' carts already hold those ids.
function withId(item, value) {
  const id = String(value ?? '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 100)
  return id ? { id, ...item } : item
}

function nameKey(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '')
}

export function validateCatalog(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) fail('Invalid catalog format.')
  if (!Array.isArray(payload.services) || !Array.isArray(payload.products)) fail('Invalid catalog format.')
  if (payload.extensions !== undefined && !Array.isArray(payload.extensions)) fail('Invalid catalog format.')

  if (!payload.services.length) fail('At least one service category must remain.')
  if (payload.services.length > LIMITS.categories) fail(`Too many service categories (max ${LIMITS.categories}).`)
  if (payload.products.length > LIMITS.products) fail(`Too many products (max ${LIMITS.products}).`)
  if ((payload.extensions || []).length > LIMITS.extensions) fail(`Too many hair extensions (max ${LIMITS.extensions}).`)

  // Bookings are matched to their price by service name, so names must be unique.
  const serviceNames = new Map()
  const services = payload.services.map((group, groupIndex) => {
    if (!group || typeof group !== 'object') fail('Invalid service category.')
    const category = requiredText(group.category, 80, `Service category ${groupIndex + 1} name`)
    const items = Array.isArray(group.items) ? group.items : fail(`Category "${category}" is invalid.`)
    if (items.length > LIMITS.itemsPerCategory) fail(`Category "${category}" has too many services (max ${LIMITS.itemsPerCategory}).`)

    return {
      category,
      tone: TONES.includes(group.tone) ? group.tone : 'pink',
      note: cleanText(group.note, 200),
      items: items.map((item, itemIndex) => {
        if (!item || typeof item !== 'object') fail(`Category "${category}" has an invalid service.`)
        const name = requiredText(item.name, 120, `Service ${itemIndex + 1} in "${category}"`)
        const what = `Service "${name}"`
        const key = nameKey(name)
        if (serviceNames.has(key)) fail(`${what} appears twice (also in "${serviceNames.get(key)}"). Give each service a different name.`)
        serviceNames.set(key, category)

        const cleaned = {
          name,
          price: cleanServicePrice(item.price, what),
          duration: cleanText(item.duration, 40),
          popular: item.popular === true,
        }
        const image = cleanImage(item.image, what, false)
        if (image) cleaned.image = image
        return cleaned
      }),
    }
  })

  // Shop orders are matched to their price by item name, so names must be
  // unique across products and hair extensions.
  const shopNames = new Map()
  const claimShopName = (name, what) => {
    const key = nameKey(name)
    if (shopNames.has(key)) fail(`${what} has the same name as another ${shopNames.get(key)}. Give each item a different name.`)
    shopNames.set(key, what.startsWith('Product') ? 'product' : 'hair extension')
  }

  const products = payload.products.map((item, index) => {
    if (!item || typeof item !== 'object') fail(`Product ${index + 1} is invalid.`)
    const name = requiredText(item.name, 120, `Product ${index + 1} name`)
    const what = `Product "${name}"`
    claimShopName(name, what)
    const price = standardPrice(item.price, what)
    if (!price) fail(`${what} needs a price above 0.`)
    return withId({ name, price, image: cleanImage(item.image, what, true) }, item.id)
  })

  const cleanedCatalog = { services, products }

  if (Array.isArray(payload.extensions)) {
    cleanedCatalog.extensions = payload.extensions.map((item, index) => {
      if (!item || typeof item !== 'object') fail(`Hair extension ${index + 1} is invalid.`)
      const name = requiredText(item.name, 120, `Hair extension ${index + 1} name`)
      const what = `Hair extension "${name}"`
      claimShopName(name, what)
      // No amount means the customer is told the price before paying.
      const price = standardPrice(item.price, what)
      const cleaned = {
        name,
        price: price || 'Price on request',
        image: cleanImage(item.image, what, true),
        requiresQuote: !price,
      }
      const details = cleanText(item.details, 300)
      if (details || typeof item.details === 'string') cleaned.details = details
      return withId(cleaned, item.id)
    })
  }

  return cleanedCatalog
}
