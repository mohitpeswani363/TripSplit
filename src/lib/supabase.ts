import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/**
 * The single Supabase client for the browser.
 *
 * Uses ONLY the publishable key, which is safe to ship to browsers because
 * Row Level Security in the database decides what each user can access.
 * Secret / service_role keys are refused outright.
 *
 * Usage: `const supabase = getSupabase()`: throws SupabaseConfigError with a
 * human-readable message if .env.local is missing or wrong. Values are never logged.
 */

export type TypedSupabaseClient = SupabaseClient<Database>

export class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SupabaseConfigError'
  }
}

const ENV_HELP =
  'Add it to .env.local in the project root (next to package.json), then restart `npm run dev`. ' +
  'You can find the values in Supabase → Project Settings → API Keys.'

function readConfig(): { url: string; key: string } {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  const missing = [!url && 'VITE_SUPABASE_URL', !key && 'VITE_SUPABASE_PUBLISHABLE_KEY'].filter(Boolean)
  if (!url || !key) {
    throw new SupabaseConfigError(`Missing ${missing.join(' and ')}. ${ENV_HELP}`)
  }

  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    throw new SupabaseConfigError(
      'VITE_SUPABASE_URL is not a valid URL. It should look like https://your-project.supabase.co',
    )
  }

  const isLocalhost = parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1'
  if (parsedUrl.protocol !== 'https:' && !isLocalhost) {
    throw new SupabaseConfigError('VITE_SUPABASE_URL must start with https://')
  }

  if (isServerOnlyKey(key)) {
    throw new SupabaseConfigError(
      'VITE_SUPABASE_PUBLISHABLE_KEY contains a SECRET server-only key. Never put a secret or ' +
        'service_role key in the browser. Replace it with the publishable key (starts with ' +
        '"sb_publishable_") and rotate the exposed secret key in Supabase.',
    )
  }

  return { url, key }
}

/** Detects new-style secret keys and legacy service_role JWTs. */
function isServerOnlyKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true

  const parts = key.split('.')
  if (parts.length !== 3) return false
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: unknown }
    return payload.role === 'service_role'
  } catch {
    return false
  }
}

let client: TypedSupabaseClient | null = null

export function getSupabase(): TypedSupabaseClient {
  if (client) return client

  const { url, key } = readConfig()
  client = createClient<Database>(url, key, {
    auth: {
      persistSession: true, // keep users signed in across reloads (localStorage)
      autoRefreshToken: true, // silently renew the session before it expires
      detectSessionInUrl: true, // finish sign-in when returning from an email confirmation link
      storageKey: 'tripsplit-auth',
    },
  })
  return client
}

/** Returns the configuration problem (if any) without throwing. */
export function getSupabaseConfigError(): SupabaseConfigError | null {
  try {
    getSupabase()
    return null
  } catch (error) {
    return error instanceof SupabaseConfigError
      ? error
      : new SupabaseConfigError('Supabase could not be initialised. Check your .env.local values.')
  }
}
