import type { Session, User } from '@supabase/supabase-js'
import { createContext } from 'react'
import type { Profile } from '@/types/database'

/** loading = checking for a saved session; then authenticated or unauthenticated. */
export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

/** idle = nobody signed in; missing = signed in but no profile row found. */
export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'error'

export type AuthContextValue = {
  status: AuthStatus
  session: Session | null
  user: User | null
  profile: Profile | null
  profileStatus: ProfileStatus
  profileError: string | null
  /** Set when .env.local is missing/invalid. The app shows a setup screen instead. */
  configError: string | null
  signOut: () => Promise<void>
  reloadProfile: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
