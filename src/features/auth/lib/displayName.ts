import type { User } from '@supabase/supabase-js'
import type { Profile } from '@/types/database'

/** Best available name for the signed-in user: profile → sign-up metadata → email. */
export function getDisplayName(user: User | null, profile: Profile | null): string {
  if (profile?.display_name) return profile.display_name
  const fromMetadata: unknown = user?.user_metadata?.display_name
  if (typeof fromMetadata === 'string' && fromMetadata.trim()) return fromMetadata.trim()
  return user?.email?.split('@')[0] ?? 'Traveller'
}

export function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  const initials = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0]?.slice(0, 2) ?? '')
  return initials.toUpperCase() || 'T'
}
