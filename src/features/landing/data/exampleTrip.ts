/**
 * EXAMPLE TRIP: static showcase data for the public landing page only.
 *
 * - Every view that uses it carries an "Example trip" badge.
 * - Nothing here is calculated at runtime; the numbers were worked out by hand
 *   and are written down as constants (integer paise, like the real app).
 * - Never import this inside the logged-in app.
 *
 * Hand check:
 *   Expenses: 24,000 + 4,800 + 6,400 + 8,800 = ₹44,000 → split equally by 4 = ₹11,000 each.
 *   Per expense each person owes: 6,000 + 1,200 + 1,600 + 2,200 = 11,000 ✓
 *   Net (paid − share): Aarav +13,000 · Meera −6,200 · Kabir −4,600 · Zoya −2,200 → sums to 0 ✓
 *   Settle: Meera→Aarav 6,200 · Kabir→Aarav 4,600 · Zoya→Aarav 2,200 = 13,000 ✓
 */

export type MemberId = 'aarav' | 'meera' | 'kabir' | 'zoya'

export type ExampleMember = {
  id: MemberId
  name: string
  initials: string
  /** Avatar background (decorative identity colour). */
  color: string
}

export const EXAMPLE_MEMBERS: ExampleMember[] = [
  { id: 'aarav', name: 'Aarav', initials: 'AA', color: '#315BFF' },
  { id: 'meera', name: 'Meera', initials: 'ME', color: '#7955F4' },
  { id: 'kabir', name: 'Kabir', initials: 'KA', color: '#B9741F' },
  { id: 'zoya', name: 'Zoya', initials: 'ZO', color: '#2F86B8' },
]

export const MEMBER_BY_ID = Object.fromEntries(EXAMPLE_MEMBERS.map((member) => [member.id, member])) as Record<
  MemberId,
  ExampleMember
>

export const EXAMPLE_TRIP = {
  name: 'Konkan Coast Escape',
  dates: '11 – 18 Dec',
  members: 4,
}

export type ExampleStop = {
  place: string
  region: string
  dates: string
  note: string
  /** How you travel to the NEXT stop. */
  leg?: { mode: 'train' | 'car' | 'bus'; label: string }
}

export const EXAMPLE_ITINERARY: ExampleStop[] = [
  { place: 'Mumbai', region: 'Maharashtra', dates: '11 Dec', note: 'Meet at CSMT', leg: { mode: 'train', label: 'Overnight train · 9h' } },
  { place: 'Goa', region: 'South Goa', dates: '12 – 15 Dec', note: 'Beach villa, 3 nights', leg: { mode: 'car', label: 'Coastal drive · 3h' } },
  { place: 'Gokarna', region: 'Karnataka', dates: '15 – 16 Dec', note: 'Om Beach trek', leg: { mode: 'bus', label: 'Sleeper bus · 7h' } },
  { place: 'Hampi', region: 'Karnataka', dates: '17 – 18 Dec', note: 'Ruins at sunrise' },
]

export type ExpenseCategory = 'Stay' | 'Activities' | 'Food' | 'Transport'

export type ExampleExpense = {
  title: string
  category: ExpenseCategory
  paidBy: MemberId
  date: string
  amountPaise: number
  /** Each person's equal share of this expense. */
  sharePaise: number
}

export const EXAMPLE_EXPENSES: ExampleExpense[] = [
  { title: 'Beach villa, 3 nights', category: 'Stay', paidBy: 'aarav', date: '12 Dec', amountPaise: 2_400_000, sharePaise: 600_000 },
  { title: 'Scooter rental', category: 'Transport', paidBy: 'meera', date: '12 Dec', amountPaise: 480_000, sharePaise: 120_000 },
  { title: 'Seafood dinner, Palolem', category: 'Food', paidBy: 'kabir', date: '13 Dec', amountPaise: 640_000, sharePaise: 160_000 },
  { title: 'Dudhsagar falls day trip', category: 'Activities', paidBy: 'zoya', date: '14 Dec', amountPaise: 880_000, sharePaise: 220_000 },
]

export const EXAMPLE_TOTAL_PAISE = 4_400_000
export const EXAMPLE_SHARE_PAISE = 1_100_000

/** Net position per person (positive = is owed money). */
export const EXAMPLE_BALANCES: { member: MemberId; netPaise: number }[] = [
  { member: 'aarav', netPaise: 1_300_000 },
  { member: 'meera', netPaise: -620_000 },
  { member: 'kabir', netPaise: -460_000 },
  { member: 'zoya', netPaise: -220_000 },
]

export const EXAMPLE_SETTLEMENTS: { from: MemberId; to: MemberId; amountPaise: number }[] = [
  { from: 'meera', to: 'aarav', amountPaise: 620_000 },
  { from: 'kabir', to: 'aarav', amountPaise: 460_000 },
  { from: 'zoya', to: 'aarav', amountPaise: 220_000 },
]

/** Repaying every expense one by one: 4 expenses × 3 people each. */
export const NAIVE_PAYMENT_COUNT = 12

/**
 * Chart data. Colours were checked with the dataviz palette validator
 * (dark surface #080D20: lightness band, chroma, colour-blind separation, contrast all pass).
 * Percentages are written out by hand (one decimal).
 */
export const EXAMPLE_BY_CATEGORY: { category: ExpenseCategory; amountPaise: number; percent: string; color: string }[] = [
  { category: 'Stay', amountPaise: 2_400_000, percent: '54.5%', color: '#548BFF' },
  { category: 'Activities', amountPaise: 880_000, percent: '20.0%', color: '#CF8526' },
  { category: 'Food', amountPaise: 640_000, percent: '14.5%', color: '#7955F4' },
  { category: 'Transport', amountPaise: 480_000, percent: '10.9%', color: '#3A97CC' },
]

export const EXAMPLE_BY_DAY: { day: string; amountPaise: number }[] = [
  { day: '12 Dec', amountPaise: 2_880_000 },
  { day: '13 Dec', amountPaise: 640_000 },
  { day: '14 Dec', amountPaise: 880_000 },
  { day: '15 Dec', amountPaise: 0 },
]
