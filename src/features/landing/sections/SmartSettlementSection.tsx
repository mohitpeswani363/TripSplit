import { ArrowRight } from 'lucide-react'
import { formatPaise } from '@/lib/money'
import { ExampleBadge } from '../components/ExampleBadge'
import { MemberAvatar } from '../components/MemberAvatar'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { EXAMPLE_BALANCES, EXAMPLE_SETTLEMENTS, MEMBER_BY_ID, NAIVE_PAYMENT_COUNT } from '../data/exampleTrip'

const creditor = MEMBER_BY_ID.aarav
const creditorNet = EXAMPLE_BALANCES.find((balance) => balance.member === 'aarav')?.netPaise ?? 0
const debtorNet = (id: string) => EXAMPLE_BALANCES.find((balance) => balance.member === id)?.netPaise ?? 0

/** Vertical centres (0–100) of the three debtor rows, and where their curves meet the creditor. */
const ROWS = [16.67, 50, 83.33]

/** 06: flow diagram. Three payments route into one creditor. */
export function SmartSettlementSection() {
  return (
    <section id="settle" aria-labelledby="settle-heading" className="relative scroll-mt-20 py-24 sm:py-32">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_50%_at_50%_60%,rgb(121_85_244/0.08),transparent)]"
        aria-hidden
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            id="settle-heading"
            index="06"
            label="Smart settlement"
            title={
              <>
                Settle up in <em className="text-ember-300">fewer moves.</em>
              </>
            }
            description="TripSplit nets out everyone’s balance first, then suggests the smallest set of payments that squares the trip."
          />
          <Reveal delay={150} className="flex items-baseline gap-4 lg:pb-2">
            <p className="font-display text-7xl leading-none text-ink-50">{EXAMPLE_SETTLEMENTS.length}</p>
            <p className="max-w-[12rem] text-sm text-ink-300">
              payments instead of <span className="text-ink-50">{NAIVE_PAYMENT_COUNT}</span> one-by-one repayments
            </p>
          </Reveal>
        </div>

        <Reveal className="mt-14 rounded-xl border border-white/[0.08] bg-void-900/90 p-5 shadow-panel sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <p className="font-mono text-[0.7rem] tracking-[0.18em] text-ink-400 uppercase">Suggested payments</p>
            <ExampleBadge />
          </div>

          {/* Desktop: flow diagram */}
          <div className="hidden grid-cols-[13rem_minmax(0,1fr)_13rem] items-stretch md:grid">
            <ul className="grid grid-rows-3 gap-4">
              {EXAMPLE_SETTLEMENTS.map((payment) => {
                const member = MEMBER_BY_ID[payment.from]
                return (
                  <li key={payment.from} className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-void-800/60 px-4 py-3">
                    <MemberAvatar member={member} />
                    <div>
                      <p className="text-sm font-medium text-ink-50">{member.name}</p>
                      <p className="tabular font-mono text-xs text-ink-400">
                        owes {formatPaise(-debtorNet(payment.from))}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="relative min-h-64">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
                {ROWS.map((y) => (
                  <path
                    key={y}
                    d={`M0 ${y} C 45 ${y}, 55 50, 100 50`}
                    fill="none"
                    stroke="#F5A641"
                    strokeOpacity="0.55"
                    strokeWidth="1.25"
                    strokeDasharray="5 5"
                    vectorEffect="non-scaling-stroke"
                    className="settle-flow"
                  />
                ))}
              </svg>
              {EXAMPLE_SETTLEMENTS.map((payment, index) => (
                <span
                  key={payment.from}
                  className="tabular absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border border-ember-500/30 bg-void-950 px-2.5 py-1 font-mono text-xs text-ember-300"
                  style={{ top: `${(ROWS[index] + 50) / 2}%` }}
                >
                  {formatPaise(payment.amountPaise)}
                </span>
              ))}
            </div>

            <div className="flex items-center">
              <div className="w-full rounded-lg border border-ember-500/30 bg-ember-500/[0.06] px-5 py-6 text-center">
                <MemberAvatar member={creditor} size="lg" className="mx-auto" />
                <p className="mt-3 font-medium text-ink-50">{creditor.name}</p>
                <p className="mt-0.5 text-xs text-ink-400">paid for the villa</p>
                <p className="tabular mt-3 font-mono text-lg text-ember-300">gets {formatPaise(creditorNet)}</p>
              </div>
            </div>
          </div>

          {/* Phones: list */}
          <ul className="space-y-3 md:hidden">
            {EXAMPLE_SETTLEMENTS.map((payment) => {
              const member = MEMBER_BY_ID[payment.from]
              return (
                <li key={payment.from} className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-void-800/60 px-4 py-3">
                  <MemberAvatar member={member} size="sm" />
                  <span className="text-sm text-ink-50">{member.name}</span>
                  <ArrowRight className="size-4 text-ink-500" aria-hidden />
                  <MemberAvatar member={creditor} size="sm" />
                  <span className="text-sm text-ink-50">{creditor.name}</span>
                  <span className="tabular ml-auto font-mono text-sm text-ember-300">{formatPaise(payment.amountPaise)}</span>
                </li>
              )
            })}
          </ul>

          <p className="mt-6 border-t border-white/[0.06] pt-5 text-sm text-ink-400">
            After these payments every balance is exactly ₹0, with no rounding left over.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
