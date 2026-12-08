import { ArrowRight, CalendarRange, ChartNoAxesColumn, HandCoins, ReceiptText, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

type SectionLink = { to: string; title: string; description: string; icon: LucideIcon }

/** Navigation from a trip to its itinerary and expenses. */
export function TripSectionLinks({ tripId }: { tripId: string }) {
  const links: SectionLink[] = [
    {
      to: `/app/trips/${tripId}/itinerary`,
      title: 'Itinerary',
      description: 'Route planner: stops, travel modes and map.',
      icon: CalendarRange,
    },
    {
      to: `/app/trips/${tripId}/expenses`,
      title: 'Expenses',
      description: 'Shared costs and who paid.',
      icon: ReceiptText,
    },
    {
      to: `/app/trips/${tripId}/settlements`,
      title: 'Settlements',
      description: 'Balances, suggested payments and payment history.',
      icon: HandCoins,
    },
    {
      to: `/app/trips/${tripId}/insights`,
      title: 'Insights',
      description: 'Spending by category, person and day.',
      icon: ChartNoAxesColumn,
    },
  ]

  return (
    <nav aria-label="Trip sections" className="grid gap-4 sm:grid-cols-2">
      {links.map(({ to, title, description, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="group flex items-center gap-4 rounded-xl border border-white/[0.08] bg-void-900/80 p-5 shadow-panel transition-[border-color,box-shadow] duration-300 hover:border-pulse-400/40 hover:shadow-pulse"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-void-800">
            <Icon className="size-5 text-pulse-200" strokeWidth={1.7} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-ink-50">{title}</span>
            <span className="block text-sm text-ink-400">{description}</span>
          </span>
          <ArrowRight
            className="size-4 text-ink-400 transition-[color,transform] duration-300 group-hover:text-ink-50 motion-safe:group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
      ))}
    </nav>
  )
}
