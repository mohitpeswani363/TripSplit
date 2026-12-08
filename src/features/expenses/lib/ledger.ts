import type { Database, ExpenseCategory } from '@/types/database'

type Tables = Database['public']['Tables']
export type MemberPeriod = {
  user_id: string
  display_name: string
  role: 'admin' | 'member'
  joined_on: string
  left_on: string | null
}
export type Expense = Tables['expenses']['Row'] & {
  shares: Pick<Tables['expense_shares']['Row'], 'user_id' | 'share_paise'>[]
}
export type Settlement = Tables['settlements']['Row']
export type Ledger = {
  trip: { id: string; name: string }
  stops: { id: string; name: string }[]
  members: MemberPeriod[]
  expenses: Expense[]
  settlements: Settlement[]
}

export const categories: Record<ExpenseCategory, string> = {
  accommodation: 'Accommodation',
  food: 'Food',
  transport: 'Transport',
  activities: 'Activities',
  shopping: 'Shopping',
  fees: 'Fees',
  other: 'Other',
}

export function ledgerToday() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
}

export function parsePaise(value: string): number {
  const match = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(value.trim())
  if (!match) throw new Error('Enter an amount in rupees with up to two decimal places.')
  const paise = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  if (paise > 100_000_000_000) throw new Error('The amount exceeds the expense limit.')
  return paise
}

export function membersOnDate(members: MemberPeriod[], date: string) {
  return uniqueMembers(members.filter((member) =>
    member.joined_on <= date && (member.left_on === null || date <= member.left_on),
  ))
}

export function uniqueMembers(members: MemberPeriod[]) {
  return [...new Map(members.map((member) => [member.user_id, member])).values()]
}

function addAmount<Key>(amounts: Map<Key, number>, key: Key, paise: number) {
  const total = (amounts.get(key) ?? 0) + paise
  if (!Number.isSafeInteger(total)) throw new RangeError('The ledger total is too large.')
  amounts.set(key, total)
}

export function calculateLedger(ledger: Ledger) {
  const balances = new Map(uniqueMembers(ledger.members).map((member) => [member.user_id, 0]))
  const byCategory = new Map<ExpenseCategory, number>()
  const byDay = new Map<string, number>()
  const byMember = new Map<string, number>()
  for (const expense of ledger.expenses) {
    addAmount(balances, expense.paid_by, expense.amount_paise)
    addAmount(byCategory, expense.category, expense.amount_paise)
    addAmount(byDay, expense.spent_on, expense.amount_paise)
    for (const share of expense.shares) {
      addAmount(balances, share.user_id, -share.share_paise)
      addAmount(byMember, share.user_id, share.share_paise)
    }
  }
  for (const payment of ledger.settlements) {
    addAmount(balances, payment.from_user_id, payment.amount_paise)
    addAmount(balances, payment.to_user_id, -payment.amount_paise)
  }
  return { balances, byCategory, byDay, byMember }
}

export type SuggestedPayment = { from: string; to: string; amount: number }

export function suggestPayments(balances: ReadonlyMap<string, number>): SuggestedPayment[] {
  const ordered = [...balances.entries()].filter(([, amount]) => amount !== 0)
    .sort(([a], [b]) => a.localeCompare(b))
  // Finding a global minimum is exponential. Keep it exact for small groups
  // and use deterministic matching when the search would hold up the page.
  if (ordered.length > 14) return matchPayments(ordered)
  const size = 1 << ordered.length
  const totals: bigint[] = Array(size).fill(0n)
  const groups = new Uint8Array(size)
  const previous = new Uint16Array(size)
  for (let mask = 1; mask < size; mask++) {
    const first = mask & -mask
    totals[mask] = totals[mask ^ first] + BigInt(ordered[31 - Math.clz32(first)][1])
    const closesGroup = totals[mask] === 0n ? 1 : 0
    for (let bits = mask; bits; bits &= bits - 1) {
      const without = mask ^ (bits & -bits)
      const count = groups[without] + closesGroup
      if (count >= groups[mask]) {
        groups[mask] = count
        previous[mask] = without
      }
    }
  }

  // Every zero-sum group can settle independently. Maximizing the number of
  // independent groups minimizes the number of payments across the trip.
  const payments: SuggestedPayment[] = []
  let group: [string, number][] = []
  for (let mask = size - 1; mask; mask = previous[mask]) {
    const bit = mask ^ previous[mask]
    group.push(ordered[31 - Math.clz32(bit)])
    if (totals[previous[mask]] === 0n) {
      payments.push(...matchPayments(group))
      group = []
    }
  }
  return payments
}

function matchPayments(ordered: [string, number][]): SuggestedPayment[] {
  const debtors = ordered.filter(([, amount]) => amount < 0)
    .map(([id, amount]) => ({ id, amount: -amount })).sort((a, b) => b.amount - a.amount)
  const creditors = ordered.filter(([, amount]) => amount > 0)
    .map(([id, amount]) => ({ id, amount })).sort((a, b) => b.amount - a.amount)
  const payments: SuggestedPayment[] = []
  let debtorIndex = 0
  let creditorIndex = 0
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex]
    const creditor = creditors[creditorIndex]
    const amount = Math.min(debtor.amount, creditor.amount)
    payments.push({ from: debtor.id, to: creditor.id, amount })
    debtor.amount -= amount
    creditor.amount -= amount
    if (debtor.amount === 0) debtorIndex++
    if (creditor.amount === 0) creditorIndex++
  }
  return payments
}
