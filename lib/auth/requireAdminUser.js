import { NextResponse } from '../../server/http.js'
import { isAdminEmail, getAdminAllowlist } from './admin'
import { createSupabaseServerClient } from '../supabase/server'
import { getRequestContext } from '../../server/request-context.js'

export async function requireAdminUser() {
  try {
    const supabase = createSupabaseServerClient()
    const request = getRequestContext()?.request
    const authHeader = request?.headers.get('authorization') || ''
    const bearerToken = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : ''
    const { data, error } = bearerToken
      ? await supabase.auth.getUser(bearerToken)
      : await supabase.auth.getUser()

    if (error || !data?.user) {
      return {
        data: null,
        response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      }
    }

    if (!isAdminEmail(data.user.email)) {
      return {
        data: null,
        response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
      }
    }

    return { data: { user: data.user }, response: null }
  } catch (err) {
    // Local development shortcut ONLY. When Supabase is not set up on a
    // developer's computer, admin pages can still be tried against the local
    // JSON files, but only if ALLOW_DEV_ADMIN=true is set in .env.local AND the
    // server is not in production mode. Without both, access is refused, so a
    // misconfigured live server can never open the admin area to everyone.
    if (process.env.ALLOW_DEV_ADMIN === 'true' && process.env.NODE_ENV !== 'production') {
      const devEmail = (getAdminAllowlist()[0]) || 'admin@manibeauty.com'
      return { data: { user: { email: devEmail } }, response: null }
    }

    return {
      data: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }
}
