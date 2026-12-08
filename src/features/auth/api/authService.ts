import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { getSupabase } from '@/lib/supabase'
import type { Profile } from '@/types/database'

/**
 * Thin wrappers around the real Supabase Auth API.
 * They throw the original Supabase error. UI code turns errors into friendly
 * text with toAuthErrorMessage().
 */

export type SignUpInput = {
  displayName: string
  email: string
  password: string
}

export type SignUpResult =
  /** Email confirmation is off in Supabase: the user is signed in right away. */
  | { status: 'signed_in' }
  /** Email confirmation is on: the user must click the link we emailed them. */
  | { status: 'confirmation_required'; email: string }

export async function signUpWithEmail({ displayName, email, password }: SignUpInput): Promise<SignUpResult> {
  const { data, error } = await getSupabase().auth.signUp({
    email,
    password,
    options: {
      // Read by the database trigger that creates the profile row.
      data: { display_name: displayName },
      // Where the confirmation email link sends the user back to.
      emailRedirectTo: `${window.location.origin}/`,
    },
  })
  if (error) throw error

  if (data.session) return { status: 'signed_in' }
  // Note: Supabase deliberately returns this same response when the email is
  // already registered, so attackers can't discover which emails have accounts.
  return { status: 'confirmation_required', email }
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function signOut(): Promise<void> {
  const { error } = await getSupabase().auth.signOut()
  if (error) throw error
}

/**
 * Subscribes to sign-in / sign-out / token-refresh events.
 * Fires immediately with the stored session (INITIAL_SESSION).
 * Returns an unsubscribe function.
 */
export function subscribeToAuthChanges(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  const { data } = getSupabase().auth.onAuthStateChange(callback)
  return () => data.subscription.unsubscribe()
}

/** Loads the signed-in user's profile row. Returns null if it doesn't exist. */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('id, display_name, avatar_url, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function updateDisplayName(userId: string, displayName: string) {
  const { error } = await getSupabase().from('profiles').update({ display_name: displayName })
    .eq('id', userId).select('id').single()
  if (error) throw error
}
