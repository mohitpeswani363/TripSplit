const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const withPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/**
 * Formats an integer amount of paise for display: 2400000 → "₹24,000", 620050 → "₹6,200.50".
 * Display only. Never use the result (or floats) for money arithmetic.
 */
export function formatPaise(paise: number): string {
  if (!Number.isSafeInteger(paise)) throw new RangeError('formatPaise expects an integer number of paise.')
  const formatter = paise % 100 === 0 ? wholeRupees : withPaise
  return formatter.format(paise / 100)
}

/**
 * Adds integer paise amounts exactly. Throws instead of returning a wrong total
 * if any amount is not an integer or the total leaves the safe-integer range.
 */
export function sumPaise(amounts: readonly number[]): number {
  let total = 0
  for (const amount of amounts) {
    if (!Number.isSafeInteger(amount)) throw new RangeError('sumPaise expects integer amounts of paise.')
    total += amount
    if (!Number.isSafeInteger(total)) throw new RangeError('The total is too large to add up exactly.')
  }
  return total
}
