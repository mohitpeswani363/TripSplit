import { HandCoins, Map as MapIcon, ReceiptText, Users, type LucideIcon } from 'lucide-react'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'

const steps: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: MapIcon, title: 'Plan', text: 'Create a trip, set the dates and map out every stop along the way.' },
  { icon: Users, title: 'Collaborate', text: 'Invite your crew. Everyone sees the same plan and the same numbers.' },
  { icon: ReceiptText, title: 'Track', text: 'Log costs as they happen and split them equally, exactly or by shares.' },
  { icon: HandCoins, title: 'Settle', text: 'See who owes whom and clear it all in the fewest possible payments.' },
]

/** 02: four-step route timeline. Horizontal on desktop, vertical on phones. */
export function HowItWorksSection() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          id="how-heading"
          index="02"
          label="How it works"
          title={
            <>
              From first idea to <em className="text-ember-300">all square.</em>
            </>
          }
          description="One shared space for the whole trip, so nobody keeps a spreadsheet and nobody chases payments."
        />

        <ol className="relative mt-16 grid gap-10 md:mt-20 md:grid-cols-4 md:gap-8">
          {/* The route line joining the steps */}
          <span
            className="absolute top-5 bottom-5 left-5 w-px bg-gradient-to-b from-pulse-400/60 via-pulse-400/25 to-ember-500/50 md:top-5 md:right-[12.5%] md:bottom-auto md:left-[12.5%] md:h-px md:w-auto md:bg-gradient-to-r"
            aria-hidden
          />
          {steps.map(({ icon: Icon, title, text }, index) => (
            <Reveal as="li" key={title} delay={index * 120} className="relative flex gap-6 md:flex-col md:items-center md:text-center">
              <span
                className={
                  index === steps.length - 1
                    ? 'relative flex size-10 shrink-0 items-center justify-center rounded-full border border-ember-500/60 bg-void-950 font-mono text-xs text-ember-300 shadow-ember'
                    : 'relative flex size-10 shrink-0 items-center justify-center rounded-full border border-pulse-400/50 bg-void-950 font-mono text-xs text-pulse-200 shadow-pulse'
                }
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="md:mt-7">
                <Icon className="size-5 text-ink-400 md:mx-auto" strokeWidth={1.6} aria-hidden />
                <h3 className="mt-3 font-display text-3xl text-ink-50">{title}</h3>
                <p className="mt-2 max-w-[17rem] text-sm leading-relaxed text-ink-300 md:mx-auto">{text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
