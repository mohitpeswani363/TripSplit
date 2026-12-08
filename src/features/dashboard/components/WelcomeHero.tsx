import { ArrowRight, Plus } from 'lucide-react'
import { Globe } from '@/components/three/Globe'
import { ButtonLink } from '@/components/ui/Button'
import { Eyebrow } from '@/components/ui/PageHeader'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { getDisplayName, getFirstName } from '@/features/auth/lib/displayName'

function getGreeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function WelcomeHero() {
  const { user, profile } = useAuth()
  const firstName = getFirstName(getDisplayName(user, profile))

  return (
    <section
      aria-labelledby="welcome-heading"
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-void-900 shadow-panel md:grid md:min-h-[22rem] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_90%_at_85%_50%,rgb(49_91_255/0.16),transparent_70%)]"
        aria-hidden
      />

      <div className="relative px-6 py-10 sm:px-10 sm:py-12 lg:px-12">
        <Eyebrow>
          {getGreeting()}, {firstName}
        </Eyebrow>
        <h1 id="welcome-heading" className="mt-4 font-display text-[2.6rem] leading-[1.02] tracking-tight sm:text-6xl">
          Where to <span className="text-ember-300 italic">next?</span>
        </h1>
        <p className="mt-4 max-w-md leading-relaxed text-ink-300 sm:text-lg">
          Plan group trips, log shared expenses and settle up fairly, all in one place.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink to="/app/trips/new" variant="primary" size="lg">
            <Plus className="size-5" aria-hidden />
            Create a trip
          </ButtonLink>
          <ButtonLink to="/app/trips" variant="secondary" size="lg">
            View my trips
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </div>
      </div>

      <Globe
        variant="compact"
        className="hidden md:block md:[mask-image:radial-gradient(closest-side,black_80%,transparent)]"
      />
    </section>
  )
}
