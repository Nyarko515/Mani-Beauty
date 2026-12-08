import { NextResponse } from '../../../server/http.js'
import { requireAdminUser } from '../../../lib/auth/requireAdminUser'
import { getCatalog, saveCatalog } from '../../../lib/dataStore'
import { checkRateLimit, getClientIp } from '../../../lib/rateLimit'
import { logAdminAction } from '../../../lib/audit'
import { isValidCsrfRequest } from '../../../lib/csrf'
import { CatalogError, validateCatalog } from '../../../lib/catalogValidation'

// The whole catalog is about 11 KB today; this leaves plenty of room.
const MAX_CATALOG_BYTES = 512 * 1024

export async function GET() {
  try {
    const catalog = await getCatalog()
    return NextResponse.json(catalog)
  } catch (error) {
    console.error('Failed to load catalog:', error)
    return NextResponse.json({ error: 'Failed to load catalog' }, { status: 500 })
  }
}

export async function PUT(request) {
  try {
    const ip = getClientIp(request)
    const rateLimit = await checkRateLimit(`${ip}:catalog:put`, 'API_WRITE')
    if (rateLimit.limited) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429, headers: rateLimit.headers })
    }

    const { data, response } = await requireAdminUser()
    if (response) return response

    if (!isValidCsrfRequest(request)) {
      return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 })
    }

    const body = await request.text()
    if (body.length > MAX_CATALOG_BYTES) {
      return NextResponse.json({ error: 'Catalog is too large to save.' }, { status: 413 })
    }

    let payload
    try {
      payload = JSON.parse(body)
    } catch {
      return NextResponse.json({ error: 'Invalid catalog format.' }, { status: 400 })
    }

    let catalog
    try {
      catalog = validateCatalog(payload)
    } catch (error) {
      if (error instanceof CatalogError) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      throw error
    }

    await saveCatalog(catalog)

    await logAdminAction(data.user.email, 'UPDATE_CATALOG', {
      serviceCount: catalog.services.length,
      productCount: catalog.products.length,
      extensionCount: catalog.extensions?.length ?? 0,
    })

    return NextResponse.json({ ok: true, catalog })
  } catch (error) {
    console.error('Failed to save catalog:', error)
    return NextResponse.json({ error: 'Failed to save catalog' }, { status: 500 })
  }
}
