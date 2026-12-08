import { BusFront, CalendarDays, Car, MapPinned, Route, TrainFront, Users, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { ExampleBadge } from '../components/ExampleBadge'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { EXAMPLE_ITINERARY, EXAMPLE_TRIP, type ExampleStop } from '../data/exampleTrip'

const legIcons: Record<NonNullable<ExampleStop['leg']>['mode'], LucideIcon> = {
  train: TrainFront,
  car: Car,
  bus: BusFront,
}

const features: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Route, title: 'Multi-stop routes', text: 'String cities together in order, however winding the road.' },
  { icon: CalendarDays, title: 'Dates for every stop', text: 'Know where the group sleeps each night.' },
  { icon: Users, title: 'One plan for everyone', text: 'The same itinerary on every phone in the group.' },
]

/** 03: split layout. Copy on the left, a multi-stop itinerary on the right. */
export function JourneyPlannerSection() {
  return (
    <section id="planner" aria-labelledby="planner-heading" className="relative scroll-mt-20 py-24 sm:py-32">
      <div
        className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-2/3 bg-[radial-gradient(50%_50%_at_70%_50%,rgb(49_91_255/0.08),transparent)]"
        aria-hidden
      />
      <div className="mx-auto grid max-w-7xl gap-16 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-20">
        <div>
          <SectionHeading
            id="planner-heading"
            index="03"
            label="Journey planner"
            title={
              <>
                Map the route <em className="text-ember-300">together.</em>
              </>
            }
            description="Lay out every stop, date and transfer in one itinerary the whole group can see."
          />
          <ul className="mt-10 space-y-6">
            {features.map(({ icon: Icon, title, text }, index) => (
              <Reveal as="li" key={title} delay={index * 100} className="flex gap-4">
                <Icon className="mt-0.5 size-5 shrink-0 text-pulse-200" strokeWidth={1.6} aria-hidden />
                <span>
                  <span className="block font-medium text-ink-50">{title}</span>
                  <span className="block text-sm text-ink-300">{text}</span>
                </span>
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal delay={150}>
          <div className="rounded-xl border border-white/[0.08] bg-void-900/90 shadow-panel">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-6 py-4">
              <div className="flex items-center gap-3">
                <MapPinned className="size-4 text-pulse-200" aria-hidden />
                <p className="font-medium text-ink-50">{EXAMPLE_TRIP.name}</p>
                <p className="font-mono text-xs text-ink-400">{EXAMPLE_TRIP.dates}</p>
              </div>
              <ExampleBadge />
            </div>

            <ol className="px-6 py-7">
              {EXAMPLE_ITINERARY.map((stop, index) => {
                const isCurrent = index === 1
                const LegIcon = stop.leg ? legIcons[stop.leg.mode] : null
                return (
                  <li key={stop.place} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-5">
                    {/* Node */}
                    <span className="relative flex h-7 items-center justify-center">
                      <span
                        className={cn(
                          'size-3 rounded-full border-2',
                          isCurrent
                            ? 'border-ember-300 bg-ember-500 shadow-ember'
                            : 'border-pulse-200/70 bg-void-950',
                        )}
                        aria-hidden
                      />
                    </span>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="font-display text-[1.75rem] leading-7 text-ink-50">
                        {stop.place}
                        {isCurrent && (
                          <span className="ml-3 align-middle font-mono text-[0.6rem] tracking-[0.2em] text-ember-300 uppercase">
                            Staying now
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-xs text-ink-300">{stop.dates}</p>
                    </div>

                    {/* Dashed leg to the next stop */}
                    <span className="relative flex justify-center" aria-hidden={!stop.leg}>
                      {stop.leg && <span className="absolute inset-y-1 w-px border-l border-dashed border-pulse-400/40" />}
                    </span>
                    <div className={cn('pt-1', stop.leg ? 'pb-7' : 'pb-1')}>
                      <p className="text-sm text-ink-400">
                        {stop.region} · {stop.note}
                      </p>
                      {stop.leg && LegIcon && (
                        <p className="mt-4 inline-flex items-center gap-2 rounded-md border border-white/[0.07] bg-void-800/70 px-2.5 py-1.5 font-mono text-[0.7rem] text-ink-200">
                          <LegIcon className="size-3.5 text-pulse-200" aria-hidden />
                          {stop.leg.label}
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
