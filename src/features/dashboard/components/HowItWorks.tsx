import { HandCoins, ReceiptText, Users, type LucideIcon } from 'lucide-react'

type Step = {
  icon: LucideIcon
  title: string
  description: string
}

const steps: Step[] = [
  {
    icon: Users,
    title: 'Create a trip',
    description: 'Set up your trip and invite everyone who’s coming along.',
  },
  {
    icon: ReceiptText,
    title: 'Log shared expenses',
    description: 'Add costs as they happen: hotels, meals, tickets, cabs.',
  },
  {
    icon: HandCoins,
    title: 'Settle up fairly',
    description: 'See clear balances and settle with the fewest payments.',
  },
]

/** Compact "getting started" strip: three steps joined by a route line. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works-heading">
      <h2 id="how-it-works-heading" className="font-display text-3xl tracking-tight text-ink-50">
        Getting started
      </h2>
      <p className="mt-1 text-sm text-ink-300">Three steps from first booking to final settlement.</p>

      <ol className="relative mt-6 grid gap-px overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.06] sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, description }, index) => (
          <li key={title} className="relative bg-void-900 p-6">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-ember-300" aria-hidden>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="h-px flex-1 bg-gradient-to-r from-pulse-400/40 to-transparent" aria-hidden />
              <Icon className="size-5 text-pulse-200" strokeWidth={1.6} aria-hidden />
            </div>
            <h3 className="mt-5 font-medium text-ink-50">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-300">{description}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
