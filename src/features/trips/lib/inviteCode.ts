import { z } from 'zod'

/** Same alphabet and length as private.new_invite_code() in migration 003 (no I, O, 0 or 1). */
export const INVITE_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{10}$/

/** "abcde-fgh23 " → "ABCDEFGH23" (the database normalises the same way). */
export function normalizeInviteCode(input: string): string {
  return input.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
}

/** "ABCDEFGH23" → "ABCDE-FGH23", easier to read aloud or type. */
export function formatInviteCode(code: string): string {
  return code.length === 10 ? `${code.slice(0, 5)}-${code.slice(5)}` : code
}

export const inviteCodeSchema = z
  .string()
  .transform(normalizeInviteCode)
  .pipe(
    z
      .string()
      .min(1, 'Enter the invitation code.')
      .regex(INVITE_CODE_PATTERN, 'Invitation codes have 10 letters and numbers, like ABCDE-FGH23.'),
  )

/** The link people open to join. */
export function inviteLink(code: string, origin = window.location.origin): string {
  return `${origin}/join/${code}`
}

/** Opens WhatsApp (app or web) with a ready-to-send message. */
export function whatsAppShareUrl(tripName: string, link: string): string {
  const message = `Join my trip "${tripName}" on TripSplit, so we can plan and split costs together: ${link}`
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}
