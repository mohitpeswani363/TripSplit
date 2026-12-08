import { lazy, Suspense } from 'react'
import { useInView } from '@/hooks/useInView'
import { ExampleBadge } from '../components/ExampleBadge'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'

// Recharts is only downloaded when this section approaches the screen.
const AnalyticsCharts = lazy(() => import('./AnalyticsCharts'))

/** 07: spending insights with real chart components on example data. */
export function AnalyticsSection() {
  const [ref, nearScreen] = useInView<HTMLDivElement>({ rootMargin: '400px', once: true })

  return (
    <section id="insights" aria-labelledby="insights-heading" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            id="insights-heading"
            index="07"
            label="Analytics"
            title={
              <>
                See where the <em className="text-ember-300">money went.</em>
              </>
            }
            description="Spending by category and by day, so the group can see the whole trip at a glance."
          />
          <ExampleBadge className="self-start sm:self-auto" />
        </div>

        <Reveal className="mt-14">
          <div ref={ref} className="min-h-[26rem]">
            {nearScreen && (
              <Suspense fallback={<div className="h-[26rem] rounded-xl border border-white/[0.06] bg-void-900/60" />}>
                <AnalyticsCharts />
              </Suspense>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
