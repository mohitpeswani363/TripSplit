import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getSupabaseConfigError } from '@/lib/supabase'
import type { Profile } from '@/types/database'
import { fetchProfile, signOut as signOutRequest, subscribeToAuthChanges } from '../api/authService'
import { toDataErrorMessage } from '../lib/authErrors'
import { AuthContext, type AuthContextValue, type AuthStatus, type ProfileStatus } from './AuthContext'

type ProfileState = {
  userId: string
  status: Exclude<ProfileStatus, 'idle' | 'loading'>
  profile: Profile | null
  error: string | null
}

/**
 * Owns the app's authentication state.
 * - Restores a saved session on page load (session persistence).
 * - Reacts to sign-in, sign-out and token refresh from Supabase.
 * - Loads the signed-in user's profile row.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [configError] = useState(() => getSupabaseConfigError()?.message ?? null)
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<AuthStatus>(configError ? 'unauthenticated' : 'loading')
  const [profileState, setProfileState] = useState<ProfileState | null>(null)
  const [profileRequest, setProfileRequest] = useState(0)

  // 1. Session: Supabase reports the stored session first (INITIAL_SESSION), then every change.
  useEffect(() => {
    if (configError) return
    return subscribeToAuthChanges((_event, nextSession) => {
      setSession(nextSession)
      setStatus(nextSession ? 'authenticated' : 'unauthenticated')
    })
  }, [configError])

  // 2. Profile: (re)load whenever a different user signs in, or on reloadProfile().
  const userId = session?.user.id ?? null
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetchProfile(userId).then(
      (profile) => {
        if (cancelled) return
        setProfileState(
          profile
            ? { userId, status: 'ready', profile, error: null }
            : {
                userId,
                status: 'missing',
                profile: null,
                error: 'Your profile wasn’t found. The database migration may not have been applied yet.',
              },
        )
      },
      (error: unknown) => {
        if (!cancelled) setProfileState({ userId, status: 'error', profile: null, error: toDataErrorMessage(error) })
      },
    )
    return () => {
      cancelled = true
    }
  }, [userId, profileRequest])

  const signOut = useCallback(() => signOutRequest(), [])
  const reloadProfile = useCallback(() => setProfileRequest((count) => count + 1), [])

  const value = useMemo<AuthContextValue>(() => {
    // Only trust profile data that belongs to the current user.
    const current = profileState && profileState.userId === userId ? profileState : null
    const profileStatus: ProfileStatus = !userId ? 'idle' : (current?.status ?? 'loading')
    return {
      status,
      session,
      user: session?.user ?? null,
      profile: current?.profile ?? null,
      profileStatus,
      profileError: current?.error ?? null,
      configError,
      signOut,
      reloadProfile,
    }
  }, [status, session, userId, profileState, configError, signOut, reloadProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
