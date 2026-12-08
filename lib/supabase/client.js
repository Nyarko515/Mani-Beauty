import { createBrowserClient } from '@supabase/ssr'

let browserClient = null

export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    // Supabase is not configured. In local development, return a stand-in
    // "logged in" user so admin pages can be tried (the server must also allow
    // it with ALLOW_DEV_ADMIN=true). In a production build, report that nobody
    // is logged in.
    const devUser = process.env.NODE_ENV !== 'production'
      ? { email: 'local-dev-admin@localhost' }
      : null
    return {
      auth: {
        getUser: async () => ({ data: { user: devUser } }),
        getSession: async () => ({ data: { session: null } }),
        signOut: async () => ({ error: null }),
      },
    }
  }

  if (!browserClient) {
    browserClient = createBrowserClient(url, key)
  }

  return browserClient
}
