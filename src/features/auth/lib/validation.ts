export const PASSWORD_MIN_LENGTH = 8
/** Supabase (bcrypt) ignores characters beyond 72 bytes, so we cap it. */
export const PASSWORD_MAX_LENGTH = 72
export const DISPLAY_NAME_MAX_LENGTH = 80

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(email: string): string | undefined {
  const value = email.trim()
  if (!value) return 'Enter your email address.'
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address, like name@example.com.'
  return undefined
}

export function validateDisplayName(name: string): string | undefined {
  const value = name.trim()
  if (!value) return 'Tell us what your trip-mates should call you.'
  if (value.length > DISPLAY_NAME_MAX_LENGTH) return `Keep it under ${DISPLAY_NAME_MAX_LENGTH} characters.`
  return undefined
}

export type PasswordCheck = { label: string; met: boolean }

export function getPasswordChecks(password: string): PasswordCheck[] {
  return [
    { label: `${PASSWORD_MIN_LENGTH}+ characters`, met: password.length >= PASSWORD_MIN_LENGTH },
    { label: 'A letter', met: /[A-Za-z]/.test(password) },
    { label: 'A number', met: /\d/.test(password) },
  ]
}

/** Rules for choosing a NEW password (sign-up). */
export function validateNewPassword(password: string): string | undefined {
  if (!password) return 'Choose a password.'
  if (password.length > PASSWORD_MAX_LENGTH) return `Use at most ${PASSWORD_MAX_LENGTH} characters.`
  if (getPasswordChecks(password).some((check) => !check.met)) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters, including a letter and a number.`
  }
  return undefined
}
