import { isAuthError, isAuthRetryableFetchError } from '@supabase/supabase-js'
import { SupabaseConfigError } from '@/lib/supabase'

const NETWORK_MESSAGE = 'We couldn’t reach the server. Check your internet connection and try again.'
const GENERIC_MESSAGE = 'Something went wrong. Please try again.'

/** Friendly messages for Supabase Auth error codes. */
const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match. Please try again.',
  email_not_confirmed: 'Please confirm your email first. Check your inbox for the link we sent you.',
  user_already_exists: 'An account with this email already exists. Try logging in instead.',
  email_exists: 'An account with this email already exists. Try logging in instead.',
  weak_password: 'That password is too weak. Use at least 8 characters with letters and numbers.',
  over_email_send_rate_limit: 'Too many emails have been sent. Please wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a moment and try again.',
  email_address_invalid: 'Please enter a valid email address.',
  signup_disabled: 'New sign-ups are currently turned off for TripSplit.',
  email_provider_disabled:
    'Email sign-in is turned off for this project. Enable it in Supabase → Authentication → Sign In / Providers.',
  user_banned: 'This account has been suspended.',
  validation_failed: 'Please check your details and try again.',
}

/** Turns any error from the auth flow into a sentence safe to show users. */
export function toAuthErrorMessage(error: unknown): string {
  if (error instanceof SupabaseConfigError) return error.message
  if (isAuthRetryableFetchError(error)) return NETWORK_MESSAGE

  if (isAuthError(error)) {
    if (error.code && AUTH_MESSAGES[error.code]) return AUTH_MESSAGES[error.code]
    if (error.status === 429) return AUTH_MESSAGES.over_request_rate_limit
    return error.message || GENERIC_MESSAGE
  }

  if (error instanceof TypeError) return NETWORK_MESSAGE // fetch() failed
  return GENERIC_MESSAGE
}

/** Friendly message for errors while loading database rows (e.g. the profile). */
export function toDataErrorMessage(error: unknown): string {
  if (error instanceof SupabaseConfigError) return error.message
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''
  // PGRST205 / 42P01: table not found, usually because the migration hasn't been applied yet.
  if (code === 'PGRST205' || code === '42P01') {
    return 'The TripSplit database tables don’t exist yet. Apply the SQL migration in the Supabase SQL Editor.'
  }
  if (error instanceof TypeError) return NETWORK_MESSAGE
  return GENERIC_MESSAGE
}
