import { ArrowRight } from 'lucide-react'
import { Globe } from '@/components/three/Globe'
import { ButtonLink } from '@/components/ui/Button'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { Reveal } from '../components/Reveal'

/** 08: closing call to action under a small globe and a wide radial glow. */
export function FinalCtaSection() {
  const { status } = useAuth()
  const signedIn = status === 'authenticated'

  return (
    <section aria-labelledby="cta-heading" className="relative isolate overflow-hidden py-24 sm:py-32">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_60%_at_50%_45%,rgb(49_91_255/0.18),transparent_70%)]"
        aria-hidden
      />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-5 text-center sm:px-8">
        <Globe
          variant="compact"
          className="size-64 [mask-image:radial-gradient(closest-side,black_75%,transparent)] sm:size-80"
        />
        <Reveal>
          <h2 id="cta-heading" className="mt-6 font-display text-5xl leading-[0.98] tracking-tight text-ink-50 sm:text-7xl">
            Plan your next <em className="text-ember-300">journey.</em>
          </h2>
          <p className="mx-auto mt-6 max-w-md text-lg text-ink-300">
            Bring the whole group, keep every rupee clear, and come home friends.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            {signedIn ? (
              <ButtonLink to="/app" variant="primary" size="lg">
                Open TripSplit
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            ) : (
              <>
                <ButtonLink to="/signup" variant="primary" size="lg">
                  Create your free account
                  <ArrowRight className="size-4" aria-hidden />
                </ButtonLink>
                <ButtonLink to="/login" variant="secondary" size="lg">
                  Log in
                </ButtonLink>
              </>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
