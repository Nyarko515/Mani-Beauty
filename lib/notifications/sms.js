/**
 * SMS Notification Module
 * Primary provider: Mnotify
 * Fallback: BulkieMsg
 */

import {
  isMnotifySmsConfigured,
  normalizeMnotifyPhoneNumber,
  sendQuickSms as mnotifySendQuickSms,
  sendGroupSms as mnotifySendGroupSms,
} from './mnotify.js'
import { stripLinks } from './safeText.js'

// Shortens long text for an SMS; the full text is in the salon email.
function shorten(value, maxLength) {
  const text = String(value || '').replace(/\s+/g, ' ').trim()
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text
}

const BULKIEMSG_DEFAULT_AUTH_PREFIX = 'Bearer'
const BULKIEMSG_SEND_ENDPOINT = 'https://api.bulkiemsg.net/api/sms/send'

function isBulkieMsgSmsConfigured() {
  return Boolean(process.env.BULKIEMSG_API_KEY && process.env.BULKIEMSG_SENDER_ID)
}


function getBulkieMsgHeaders() {
  const apiKey = String(process.env.BULKIEMSG_API_KEY || '').trim()
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `${BULKIEMSG_DEFAULT_AUTH_PREFIX} ${apiKey}`,
  }
  return headers
}

function normalizeE164PhoneNumber(value) {
  const digitsOnly = String(value || '').replace(/[^\d]/g, '')

  if (!digitsOnly) return ''
  
  // Ghana: 0241234567 (10 digits starting with 0) → +233241234567
  if (digitsOnly.startsWith('0') && digitsOnly.length === 10) {
    return `+233${digitsOnly.slice(1)}`
  }

  // Ghana: 233241234567 (12 digits starting with 233) → +233241234567
  if (digitsOnly.startsWith('233') && digitsOnly.length === 12) {
    return `+${digitsOnly}`
  }

  // US/Canada: 1xxxxxxxxxx (11 digits starting with 1) → +1xxxxxxxxxx
  if (digitsOnly.startsWith('1') && digitsOnly.length === 11) {
    return `+${digitsOnly}`
  }

  // Generic: assume it's already a valid number and add + prefix
  if (digitsOnly.length >= 10 && digitsOnly.length <= 15) {
    return `+${digitsOnly}`
  }

  return ''
}

function normalizePhoneNumber(value) {
  const text = String(value || '').trim()

  if (!text) return ''

  const hasPlus = text.startsWith('+')
  const digitsOnly = text.replace(/[^\d]/g, '')

  return hasPlus ? `+${digitsOnly}` : digitsOnly
}

function getSmsRecipient(value) {
  return normalizeE164PhoneNumber(value)
}


function getBulkieMsgRecipient(value) {
  return normalizeE164PhoneNumber(value).replace(/^\+/, '')
}

function getBulkieMsgPayload({ to, body }) {
  const senderId = String(process.env.BULKIEMSG_SENDER_ID || '').trim()
  return {
    sender_id: senderId,
    message: body,
    to: [to],
  }
}

async function sendBulkieMsgSms({ to, body }) {
  if (!isBulkieMsgSmsConfigured()) {
    return { sent: false, reason: 'not-configured' }
  }

  const recipient = getBulkieMsgRecipient(to)
  if (!recipient) {
    return { sent: false, reason: 'invalid-recipient' }
  }

  const payload = getBulkieMsgPayload({ to: recipient, body })
  

  const response = await fetch(BULKIEMSG_SEND_ENDPOINT, {
    method: 'POST',
    headers: getBulkieMsgHeaders(),
    body: JSON.stringify(payload),
  })

  const raw = await response.text()
  let json
  try {
    json = JSON.parse(raw)
  } catch (e) {
    json = null
  }


  if (!response.ok || (json && json.success === false)) {
    const details = (json && (json.error || json.message)) || raw || `HTTP ${response.status}`
    console.error('📱 [SMS ERROR] Failed:', details.substring(0, 300))
    throw new Error(`SMS notification failed: ${details}`)
  }

  console.log('📱 [SMS SUCCESS] BulkieMsg SMS sent')
  return { sent: true }
}

/**
 * Send SMS using Mnotify (primary) or BulkieMsg (fallback)
 */
async function sendSms({ to, body }) {
  // Prioritize Mnotify
  if (isMnotifySmsConfigured()) {
    return mnotifySendQuickSms({
      recipients: to,
      message: body,
    })
  }

  // Fallback to BulkieMsg
  if (isBulkieMsgSmsConfigured()) {
    return sendBulkieMsgSms({ to, body })
  }

  console.log('📱 [SMS] SMS not configured - skipping')
  return { sent: false, reason: 'not-configured' }
}

// ===== Message Builders =====

function buildAdminBookingSms(booking) {
  const salonName = process.env.NEXT_PUBLIC_SITE_NAME || 'Mani Beauty'
  return [
    `${salonName}: New booking received`,
    `Ref: ${booking.id}`,
    `Name: ${booking.name}`,
    `Phone: ${booking.phone}`,
    `Service: ${booking.serviceLabel || booking.service}`,
    `Date: ${booking.date}`,
    `Time: ${booking.time}`,
    booking.notes ? `Notes: ${shorten(booking.notes, 160)}` : '',
  ].filter(Boolean).join('\n')
}

function buildCustomerConfirmationSms(booking) {
  const salonName = process.env.NEXT_PUBLIC_SITE_NAME || 'Mani Beauty'
  // Sent to the number the visitor typed: strip links from visitor text.
  return [
    `Hi ${stripLinks(booking.name, 60)},`,
    `${salonName}: your booking has been received.`,
    `Ref: ${booking.id}`,
    `Service: ${stripLinks(booking.serviceLabel || booking.service, 100)}`,
    `Date: ${booking.date}`,
    `Time: ${booking.time}`,
  ].join('\n')
}

function buildContactConfirmationSms(contact) {
  const salonName = process.env.NEXT_PUBLIC_SITE_NAME || 'Mani Beauty'
  // Sent to the number the visitor typed: do not repeat their own text.
  return [
    `Hi ${stripLinks(contact.name, 60)},`,
    `${salonName}: we received your message and will get back to you soon.`,
    `Ref: ${contact.id}`,
  ].join('\n')
}

function buildAdminContactSms(contact) {
  const salonName = process.env.NEXT_PUBLIC_SITE_NAME || 'Mani Beauty'
  return [
    `${salonName}: New contact message received`,
    `Ref: ${contact.id}`,
    `Name: ${contact.name}`,
    `Phone: ${contact.phone || 'N/A'}`,
    `Email: ${contact.email || 'N/A'}`,
    `Subject: ${contact.subject}`,
  ].join('\n')
}

function buildAdminProductOrderSms(order) {
  const salonName = process.env.NEXT_PUBLIC_SITE_NAME || 'Mani Beauty'
  return [
    `${salonName}: New product order received`,
    `Ref: ${order.id}`,
    `Name: ${order.name}`,
    `Phone: ${order.phone}`,
    `Address: ${order.address}`,
    `Items: ${order.items.map((item) => `${item.name} x${item.quantity || 1}`).join(', ')}`,
  ].join('\n')
}

function buildCustomerProductOrderSms(order) {
  const salonName = process.env.NEXT_PUBLIC_SITE_NAME || 'Mani Beauty'
  // Sent to the number the visitor typed: strip links from visitor text.
  return [
    `Hi ${stripLinks(order.name, 60)},`,
    `${salonName}: your product order has been received.`,
    `Ref: ${order.id}`,
    `Items: ${order.items.map((item) => `${stripLinks(item.name, 60)} x${Number(item.quantity) || 1}`).join(', ')}`,
  ].join('\n')
}

function getProductOrderSmsTo() {
  return process.env.PRODUCT_ORDER_SMS_TO || process.env.BOOKING_SMS_TO || ''
}

function getProductOrderWhatsAppTo() {
  return process.env.PRODUCT_ORDER_WHATSAPP_TO || process.env.BOOKING_WHATSAPP_TO || ''
}

async function sendWhatsAppMessage() {
  return { sent: false, reason: 'not-configured' }
}

export async function sendBookingNotificationSms(booking) {
  const adminTo = process.env.BOOKING_SMS_TO
  if (!adminTo) {
    console.log('📱 [SMS] Booking notification SMS - admin phone not configured')
    return { sent: false, reason: 'not-configured' }
  }

  const result = await sendSms({
    to: adminTo,
    body: buildAdminBookingSms(booking),
  })
  console.log('📱 [SMS] Booking notification sent:', Boolean(result?.sent))
  return result
}

export async function sendBookingConfirmationSms(booking) {
  const result = await sendSms({
    to: booking.phone,
    body: buildCustomerConfirmationSms(booking),
  })
  console.log('📱 [SMS] Booking confirmation sent:', Boolean(result?.sent))
  return result
}

export async function sendBookingNotificationWhatsApp(booking) {
  const adminTo = process.env.BOOKING_WHATSAPP_TO || ''
  if (!adminTo) return { sent: false, reason: 'not-configured' }

  return sendWhatsAppMessage({
    to: adminTo,
    body: buildAdminBookingSms(booking),
  })
}

export async function sendBookingConfirmationWhatsApp(booking) {
  return sendWhatsAppMessage({
    to: booking.phone,
    body: buildCustomerConfirmationSms(booking),
  })
}


function buildAdminProductOrderWhatsApp(order) {
  const salonName = process.env.NEXT_PUBLIC_SITE_NAME || 'Mani Beauty'
  return [
    `${salonName}: New product order received`,
    `Ref: ${order.id}`,
    `Name: ${order.name}`,
    `Phone: ${order.phone}`,
    `Address: ${order.address}`,
    `Items: ${order.items.map((item) => `${item.name} x${item.quantity || 1}`).join(', ')}`,
  ].join('\n')
}

function buildCustomerProductOrderWhatsApp(order) {
  return buildCustomerProductOrderSms(order)
}

export async function sendProductOrderNotificationWhatsApp(order) {
  const adminTo = getProductOrderWhatsAppTo()
  if (!adminTo) {
    return { sent: false, reason: 'not-configured' }
  }

  return sendWhatsAppMessage({
    to: adminTo,
    body: buildAdminProductOrderWhatsApp(order),
  })
}

export async function sendProductOrderConfirmationWhatsApp(order) {
  return sendWhatsAppMessage({
    to: order.phone,
    body: buildCustomerProductOrderWhatsApp(order),
  })
}

export async function sendProductOrderNotificationSms(order) {
  const adminTo = getProductOrderSmsTo()
  if (!adminTo) {
    console.log('📱 [SMS] Product order notification SMS - admin phone not configured')
    return { sent: false, reason: 'not-configured' }
  }

  const result = await sendSms({
    to: adminTo,
    body: buildAdminProductOrderSms(order),
  })
  console.log('📱 [SMS] Product order notification sent:', Boolean(result?.sent))
  return result
}

export async function sendProductOrderConfirmationSms(order) {
  const result = await sendSms({
    to: order.phone,
    body: buildCustomerProductOrderSms(order),
  })
  console.log('📱 [SMS] Product order confirmation sent:', Boolean(result?.sent))
  return result
}

export async function sendContactConfirmationSms(contact) {
  return sendSms({
    to: contact.phone,
    body: buildContactConfirmationSms(contact),
  })
}

export async function sendContactNotificationSms(contact) {
  const adminTo = process.env.CONTACT_NOTIFICATION_SMS_TO || process.env.BOOKING_SMS_TO || ''
  if (!adminTo) return { sent: false, reason: 'not-configured' }

  return sendSms({
    to: adminTo,
    body: buildAdminContactSms(contact),
  })
}

// Export helper functions
export {
  isMnotifySmsConfigured,
  isBulkieMsgSmsConfigured,
  normalizeMnotifyPhoneNumber,
}
