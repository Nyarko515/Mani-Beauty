import { NextResponse } from '../../../server/http.js'
import { checkRateLimit, getClientIp } from '../../../lib/rateLimit'
import { isBotSubmission } from '../../../lib/botTrap'
import { sendContactConfirmationEmail, sendContactNotificationEmail } from '../../../lib/notifications/email'
import { sendContactConfirmationSms, sendContactNotificationSms } from '../../../lib/notifications/sms'

function settledResultToStatus(result) {
  if (result.status === 'fulfilled') {
    return result.value
  }

  return {
    sent: false,
    reason: 'send-failed',
    details: result.reason instanceof Error ? result.reason.message : String(result.reason || 'unknown-error'),
  }
}

export async function POST(request) {
  try {
    const ip = getClientIp(request)
    const rateLimit = await checkRateLimit(`${ip}:contact:post`, 'BOOKING_PUBLIC')
    if (rateLimit.limited) {
      return NextResponse.json({ error: 'Too many contact attempts. Please try again shortly.' }, { status: 429, headers: rateLimit.headers })
    }

    const body = await request.json()

    // Spam bot filled in the hidden trap field: pretend success, send nothing.
    if (isBotSubmission(body)) {
      return NextResponse.json({ ok: true, notice: 'Message received.' })
    }

    const required = ['name', 'phone', 'subject', 'message']

    for (const key of required) {
      if (!body[key]) {
        return NextResponse.json({ error: `Missing required field: ${key}` }, { status: 400 })
      }
    }

    const contact = {
      id: `MC-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
      name: String(body.name || '').trim().slice(0, 120),
      email: String(body.email || '').trim().toLowerCase().slice(0, 200),
      phone: String(body.phone || '').trim().slice(0, 40),
      subject: String(body.subject || '').trim().slice(0, 180),
      message: String(body.message || '').trim().slice(0, 4000),
      receivedAt: new Date().toISOString(),
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (contact.email && !emailPattern.test(contact.email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 })
    }

    if (contact.message.length < 10) {
      return NextResponse.json({ error: 'Message must be at least 10 characters long' }, { status: 400 })
    }

    const [adminEmailResult, customerEmailResult, customerSmsResult, adminSmsResult] = await Promise.allSettled([
      sendContactNotificationEmail(contact),
      contact.email ? sendContactConfirmationEmail(contact) : Promise.resolve({ sent: false, reason: 'no-email-provided' }),
      sendContactConfirmationSms(contact),
      sendContactNotificationSms(contact),
    ])

    const notification = {
      email: {
        admin: settledResultToStatus(adminEmailResult),
        customer: settledResultToStatus(customerEmailResult),
      },
      sms: {
        admin: settledResultToStatus(adminSmsResult),
        customer: settledResultToStatus(customerSmsResult),
      },
    }

    const adminDelivered = Boolean(notification.email.admin?.sent)

    if (!adminDelivered) {
      // Contact messages are not stored anywhere, so if the email to the salon
      // fails the message is lost. Tell the visitor plainly; put the technical
      // reason in the server log (check CONTACT_NOTIFICATION_TO and the Resend
      // sender settings).
      console.error(`Contact message ${contact.id} could not be emailed to the salon:`, notification.email.admin)
      return NextResponse.json(
        {
          error: 'Sorry, we could not send your message right now. Please call or WhatsApp us, or try again later.',
        },
        { status: 502 }
      )
    }

    return NextResponse.json({
      ok: true,
      contactId: contact.id,
      notice: notification.email.customer?.sent || notification.sms.customer?.sent
        ? 'Message received and confirmation sent.'
        : 'Message received and notification processed.',
    })
  } catch (error) {
    console.error('Failed to submit contact message:', error)
    return NextResponse.json({ error: 'Failed to submit contact message' }, { status: 500 })
  }
}
