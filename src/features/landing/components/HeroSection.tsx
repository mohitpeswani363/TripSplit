import { ArrowDown, ArrowRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Globe } from '@/components/three/Globe'
import { ButtonLink } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { useAuth } from '@/features/auth/hooks/useAuth'

const promises = ['Accurate to the paisa', 'Equal, exact or by shares', 'Fewest payments to settle']

const delay = (ms: number) => ({ animationDelay: `${ms}ms` }) as CSSProperties

/** Full-screen opening: editorial headline on the left, the 3D globe filling the right. */
export function HeroSection() {
  const { status } = useAuth()
  const signedIn = status === 'authenticated'

  return (
    <section aria-labelledby="hero-heading" className="relative isolate flex min-h-[100svh] items-center overflow-hidden">
      {/* 3D globe: full-bleed on desktop (shifted right), lower half on phones. */}
      <Globe
        variant="hero"
        showCaption
        className="absolute inset-x-0 bottom-0 -z-10 h-[60%] opacity-80 lg:inset-0 lg:h-auto lg:opacity-100"
        fallbackClassName="lg:translate-x-[20%]"
        captionClassName="right-8 bottom-10 hidden lg:block xl:right-14"
      />
      {/* Legibility: darken behind the text and fade into the next section. */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(5_8_23/0.9)_0%,rgb(5_8_23/0.35)_45%,transparent_60%)] lg:bg-[linear-gradient(90deg,rgb(5_8_23/0.92)_0%,rgb(5_8_23/0.55)_38%,transparent_62%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-void-950"
        aria-hidden
      />

      <div className="pointer-events-none mx-auto w-full max-w-7xl px-5 pt-28 pb-[58vh] sm:px-8 lg:pt-24 lg:pb-24">
        <div className="pointer-events-auto max-w-2xl">
          <p
            className="flex animate-fade-up items-center gap-3 font-mono text-[0.7rem] tracking-[0.24em] text-pulse-200 uppercase"
            style={delay(100)}
          >
            <span className="h-px w-8 bg-pulse-400/60" aria-hidden />
            Group travel · Shared money
          </p>

          <h1
            id="hero-heading"
            className="mt-6 animate-fade-up font-display text-[clamp(3.4rem,9vw,7.6rem)] leading-[0.9] tracking-[-0.02em] text-ink-50"
            style={delay(200)}
          >
            Every journey
            <br />
            <em className="text-ember-300">connects.</em>
          </h1>

          <p className="mt-7 max-w-md animate-fade-up text-lg leading-relaxed text-ink-200" style={delay(350)}>
            Plan unforgettable group journeys, keep every expense in sync and settle fairly — all in one place.
          </p>

          <div className="mt-9 flex animate-fade-up flex-col gap-3 sm:flex-row" style={delay(500)}>
            <ButtonLink to={signedIn ? '/app/trips/new' : '/signup'} variant="primary" size="lg">
              Plan your journey
              <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            {signedIn ? (
              <ButtonLink to="/app/trips" variant="glow" size="lg">
                Explore trips
              </ButtonLink>
            ) : (
              <a href="#planner" className={buttonClasses({ variant: 'glow', size: 'lg' })}>
                Explore trips
              </a>
            )}
          </div>

          <ul className="mt-12 hidden animate-fade-up flex-wrap gap-x-6 gap-y-2 sm:flex" style={delay(650)}>
            {promises.map((promise) => (
              <li key={promise} className="flex items-center gap-2 font-mono text-[0.7rem] tracking-wide text-ink-400">
                <span className="size-1 rounded-full bg-pulse-200" aria-hidden />
                {promise}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <a
        href="#how-it-works"
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 items-center gap-2 font-mono text-[0.65rem] tracking-[0.22em] text-ink-400 uppercase transition-colors hover:text-ink-50 lg:left-8 lg:flex lg:translate-x-0 xl:left-[max(2rem,calc((100vw-80rem)/2+2rem))]"
      >
        <ArrowDown className="size-3.5" aria-hidden />
        Scroll to explore
      </a>
    </section>
  )
}
