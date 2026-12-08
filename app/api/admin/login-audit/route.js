import { NextResponse } from '../../../../server/http.js'
import { logAdminAction } from '../../../../lib/audit'
import { checkRateLimit, getClientIp } from '../../../../lib/rateLimit'
import { requireAdminUser } from '../../../../lib/auth/requireAdminUser'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Records admin login attempts in the audit log.
// - A SUCCESSFUL login is only recorded when the request carries a real admin
//   login token, and the email is taken from that token, so nobody can write
//   fake "successful login" entries.
// - A FAILED attempt cannot be verified (there is no login yet), so it is only
//   accepted in a strict format and is rate limited.
export async function POST(request) {
  try {
    const ip = getClientIp(request)

    const rateLimit = await checkRateLimit(`${ip}:login:audit`, 'LOGIN')
    if (rateLimit.limited) {
      return NextResponse.json({ error: 'Too many login attempts' }, { status: 429, headers: rateLimit.headers })
    }

    const { email, success } = await request.json()
    const cleanEmail = String(email || '').trim().toLowerCase()

    if (!cleanEmail || cleanEmail.length > 200 || !EMAIL_PATTERN.test(cleanEmail) || typeof success !== 'boolean') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    let loggedEmail = cleanEmail
    if (success) {
      const { data, response } = await requireAdminUser()
      if (response) return response
      loggedEmail = data.user.email.toLowerCase()
    }

    await logAdminAction('system', 'LOGIN_ATTEMPT', {
      email: loggedEmail,
      success,
      ip,
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Failed to log login attempt:', error)
    return NextResponse.json({ error: 'Failed to log login attempt' }, { status: 500 })
  }
}
