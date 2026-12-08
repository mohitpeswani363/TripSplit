import { formatPaise } from '@/lib/money'
import type { Json } from '@/types/database'

/** One row of public.activity_logs, written by database triggers (never by the browser). */
export type ActivityRow = {
  id: number
  actor_id: string | null
  action: string
  metadata: Json
  created_at: string
}

type NameOf = (userId: string | null | undefined) => string

function field(metadata: Json, key: string): Json | undefined {
  return metadata && typeof metadata === 'object' && !Array.isArray(metadata) ? metadata[key] : undefined
}

function text(metadata: Json, key: string): string | null {
  const value = field(metadata, key)
  return typeof value === 'string' ? value : null
}

function money(metadata: Json, key: string): string | null {
  const value = field(metadata, key)
  return typeof value === 'number' && Number.isSafeInteger(value) ? formatPaise(value) : null
}

/** Turns a logged database event into a sentence, e.g. "Asha added Ravi to the trip". */
export function describeActivity(row: ActivityRow, nameOf: NameOf): string {
  const actor = nameOf(row.actor_id)
  const subjectId = text(row.metadata, 'user_id')
  const subject = nameOf(subjectId)
  const role = text(row.metadata, 'role')

  switch (row.action) {
    case 'trip.created':
      return `${actor} created the trip`
    case 'trip.updated':
      return `${actor} updated the trip details`
    case 'route.updated':
      return `${actor} updated the route`
    case 'member.joined':
      if (!row.actor_id || row.actor_id === subjectId) {
        return `${subject} joined as ${role === 'admin' ? 'admin' : 'a member'}`
      }
      return `${actor} added ${subject} to the trip`
    case 'member.left':
      return `${subject} left the trip`
    case 'member.removed':
      return `${actor} removed ${subject} from the trip`
    case 'member.role_changed':
      return `${actor} made ${subject} ${text(row.metadata, 'to') === 'admin' ? 'an admin' : 'a member'}`
    case 'expense.created':
    case 'expense.updated':
    case 'expense.deleted': {
      const verb = row.action === 'expense.created' ? 'added' : row.action === 'expense.updated' ? 'edited' : 'deleted'
      const title = text(row.metadata, 'title')
      const amount = money(row.metadata, 'amount_paise')
      return `${actor} ${verb} an expense${title ? `: ${title}` : ''}${amount ? ` (${amount})` : ''}`
    }
    case 'settlement.recorded': {
      const amount = money(row.metadata, 'amount_paise')
      return `${actor} recorded a settlement${amount ? ` of ${amount}` : ''}`
    }
    case 'settlement.deleted':
      return `${actor} deleted a settlement`
    default:
      return `${actor}: ${row.action}`
  }
}
