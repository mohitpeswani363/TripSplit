import { BedDouble, Bike, Mountain, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import { formatPaise } from '@/lib/money'
import { cn } from '@/lib/cn'
import { ExampleBadge } from '../components/ExampleBadge'
import { MemberAvatar } from '../components/MemberAvatar'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import {
  EXAMPLE_EXPENSES,
  EXAMPLE_MEMBERS,
  EXAMPLE_SHARE_PAISE,
  EXAMPLE_TOTAL_PAISE,
  MEMBER_BY_ID,
  type ExpenseCategory,
} from '../data/exampleTrip'

const categoryIcons: Record<ExpenseCategory, LucideIcon> = {
  Stay: BedDouble,
  Transport: Bike,
  Food: UtensilsCrossed,
  Activities: Mountain,
}

const splitModes = [
  { name: 'Equally', text: 'Everyone pays the same.' },
  { name: 'Exact amounts', text: 'Type what each person owes.' },
  { name: 'By shares', text: 'Two shares for the couple, one for the rest.' },
]

/** 05: asymmetric layout. A trip ledger on the left, how splitting works on the right. */
export function ExpenseTrackingSection() {
  return (
    <section id="expenses" aria-labelledby="expenses-heading" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl gap-16 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:gap-20">
        <Reveal className="order-2 lg:order-1">
          <div className="rounded-xl border border-white/[0.08] bg-void-900/90 shadow-panel">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4 sm:px-6">
              <p className="font-mono text-[0.7rem] tracking-[0.18em] text-ink-400 uppercase">Trip ledger</p>
              <ExampleBadge />
            </div>

            <ul>
              {EXAMPLE_EXPENSES.map((expense, index) => {
                const Icon = categoryIcons[expense.category]
                const payer = MEMBER_BY_ID[expense.paidBy]
                const expanded = index === 0
                return (
                  <li
                    key={expense.title}
                    className={cn('border-b border-white/[0.05] px-5 py-4 sm:px-6', expanded && 'bg-white/[0.02]')}
                  >
                    <div className="flex items-center gap-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-void-800">
                        <Icon className="size-[18px] text-pulse-200" strokeWidth={1.6} aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink-50">{expense.title}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-400">
                          <MemberAvatar member={payer} size="sm" className="size-4 text-[0.45rem] ring-0" />
                          Paid by {payer.name} · {expense.date}
                        </p>
                      </div>
                      <p className="tabular font-mono text-sm text-ink-50 sm:text-base">{formatPaise(expense.amountPaise)}</p>
                    </div>

                    {expanded && (
                      <div className="mt-4 ml-14 flex flex-wrap items-center gap-2">
                        <span className="mr-1 font-mono text-[0.65rem] tracking-wide text-ink-400 uppercase">
                          Split equally
                        </span>
                        {EXAMPLE_MEMBERS.map((member) => (
                          <span
                            key={member.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-void-950/70 py-0.5 pr-2.5 pl-0.5 font-mono text-[0.7rem] text-ink-200"
                          >
                            <MemberAvatar member={member} size="sm" className="size-5 text-[0.45rem] ring-0" />
                            {formatPaise(expense.sharePaise)}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>

            <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-5 sm:px-6">
              <div>
                <p className="font-mono text-[0.65rem] tracking-[0.18em] text-ink-400 uppercase">Trip total</p>
                <p className="tabular mt-1 font-mono text-2xl text-ink-50">{formatPaise(EXAMPLE_TOTAL_PAISE)}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[0.65rem] tracking-[0.18em] text-ink-400 uppercase">Each person’s share</p>
                <p className="tabular mt-1 font-mono text-2xl text-ember-300">{formatPaise(EXAMPLE_SHARE_PAISE)}</p>
              </div>
            </div>
          </div>
        </Reveal>

        <div className="order-1 lg:order-2">
          <SectionHeading
            id="expenses-heading"
            index="05"
            label="Expense tracking"
            title={
              <>
                Every rupee, <em className="text-ember-300">accounted for.</em>
              </>
            }
            description="Log a cost in seconds, pick who it’s split between and how. Amounts are kept in whole paise, so every split adds up exactly."
          />
          <dl className="mt-10 divide-y divide-white/[0.06] border-y border-white/[0.06]">
            {splitModes.map((mode, index) => (
              <Reveal key={mode.name} delay={index * 100} className="flex items-baseline justify-between gap-6 py-4">
                <dt className="font-display text-2xl text-ink-50">{mode.name}</dt>
                <dd className="text-right text-sm text-ink-300">{mode.text}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
