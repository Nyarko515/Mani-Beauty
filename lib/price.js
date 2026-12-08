// One place that understands prices, used by the website, the admin page and
// the payment server so they always agree on what a price means.
//
// Prices in the catalog are text, for example:
//   "From GHS 150"   "GH₵180"   "₵1,200.50"   "300"   "Price on request"
// and a service can have several lines (an array), e.g. different lengths.

// Anything already written as a Ghana cedi currency mark.
const CURRENCY_MARK = /(GHS|GH₵|GH¢|GHC|₵|¢)/i

// Highest price the admin can save (protects against typing mistakes such as
// an extra zero and keeps payment amounts sensible).
export const MAX_PRICE_GHS = 100000

// The first price when there are several lines.
function firstPriceText(value) {
  const first = Array.isArray(value) ? value[0] : value
  return String(first ?? '')
}

// Returns the first amount in cedis as a number, or 0 when there is no usable
// amount ("Price on request", empty, zero, negative or nonsense).
//   "From GHS 150" -> 150   "GH₵1,200.50" -> 1200.5   ["From GHS 55 (x)", ...] -> 55
export function parsePriceAmount(value) {
  const text = firstPriceText(value).replace(/(\d),(?=\d{3}\b)/g, '$1')
  const match = text.match(/(\d+(?:\.\d{1,2})?)/)
  if (!match) return 0
  // A minus sign right before the number means it is not a real price.
  if (/-\s*$/.test(text.slice(0, match.index))) return 0
  const amount = Number(match[1])
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

// True when the text has an amount above zero.
export function hasPayablePrice(value) {
  return parsePriceAmount(value) > 0
}

// Adds the currency in front of the first number when the admin left it out.
//   "300" -> "GHS 300"   "From 150" -> "From GHS 150"   "GHS 300" -> unchanged
// Text without a number ("Price on request") is returned unchanged.
export function ensureCurrency(text, currency = 'GHS ') {
  const value = String(text ?? '').trim()
  if (!value || CURRENCY_MARK.test(value)) return value
  return value.replace(/\d/, (digit) => `${currency}${digit}`)
}

// The same, for a single price or a list of tier lines.
export function ensureCurrencyAll(price, currency = 'GHS ') {
  return Array.isArray(price)
    ? price.map((line) => ensureCurrency(line, currency))
    : ensureCurrency(price, currency)
}

// How a price is shown to visitors: always with the cedi sign "₵".
//   "From GHS 150" -> "From ₵ 150"   "300" -> "₵ 300"   "GH₵180" -> "₵180"
export function displayPrice(text) {
  return ensureCurrency(text)
    .replace(/GH\s*[₵¢]/gi, '₵')
    .replace(/\bGH[SC]\b/gi, '₵')
}

// Formats a number as a cedi amount: 1200 -> "GH₵1,200", 99.5 -> "GH₵99.50".
export function formatCedis(amount) {
  const value = Number(amount) || 0
  return `GH₵${value.toLocaleString('en-GH', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}
