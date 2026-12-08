import { ExampleBadge } from '../components/ExampleBadge'
import { MemberAvatar } from '../components/MemberAvatar'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { EXAMPLE_TRIP, MEMBER_BY_ID, type MemberId } from '../data/exampleTrip'

/** Positions are percentages of the constellation box (desktop). */
const people: { member: MemberId; note: string; x: number; y: number }[] = [
  { member: 'aarav', note: 'added Beach villa', x: 16, y: 22 },
  { member: 'meera', note: 'added Scooter rental', x: 84, y: 18 },
  { member: 'kabir', note: 'added Seafood dinner', x: 12, y: 78 },
  { member: 'zoya', note: 'added Dudhsagar day trip', x: 86, y: 80 },
]

/** 04: a constellation of trip-mates linked to one shared trip. */
export function GroupCollaborationSection() {
  return (
    <section id="collaborate" aria-labelledby="collaborate-heading" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          id="collaborate-heading"
          index="04"
          label="Group collaboration"
          align="center"
          title={
            <>
              Everyone on the <em className="text-ember-300">same page.</em>
            </>
          }
          description="Invite your trip-mates and each of them adds plans and costs from their own phone. Only members can see a trip."
        />

        <Reveal className="relative mx-auto mt-16 max-w-4xl">
          <div className="absolute top-0 right-0 z-10 md:top-2">
            <ExampleBadge />
          </div>

          {/* Desktop: constellation */}
          <div className="relative hidden aspect-[16/9] md:block">
            <svg
              viewBox="0 0 100 56.25"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              aria-hidden
            >
              <circle cx="50" cy="28.125" r="17" fill="none" stroke="#548BFF" strokeOpacity="0.12" vectorEffect="non-scaling-stroke" />
              <circle cx="50" cy="28.125" r="26" fill="none" stroke="#548BFF" strokeOpacity="0.07" strokeDasharray="1 2" vectorEffect="non-scaling-stroke" />
              {people.map((person) => (
                <line
                  key={person.member}
                  x1="50"
                  y1="28.125"
                  x2={person.x}
                  y2={(person.y / 100) * 56.25}
                  stroke="#82C4FF"
                  strokeOpacity="0.35"
                  strokeDasharray="0.6 1.2"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            {/* Trip core */}
            <div className="absolute top-1/2 left-1/2 flex size-40 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-pulse-400/30 bg-[radial-gradient(circle,rgb(49_91_255/0.28),rgb(8_13_32/0.95)_70%)] text-center shadow-pulse">
              <p className="font-mono text-[0.6rem] tracking-[0.2em] text-pulse-200 uppercase">Shared trip</p>
              <p className="mt-1.5 px-4 font-display text-xl leading-tight text-ink-50">{EXAMPLE_TRIP.name}</p>
              <p className="mt-1 font-mono text-[0.65rem] text-ink-400">{EXAMPLE_TRIP.members} members</p>
            </div>

            {people.map((person) => {
              const member = MEMBER_BY_ID[person.member]
              return (
                <div
                  key={person.member}
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-lg border border-white/[0.08] bg-void-900/95 py-2 pr-4 pl-2 shadow-panel"
                  style={{ left: `${person.x}%`, top: `${person.y}%` }}
                >
                  <MemberAvatar member={member} />
                  <div className="whitespace-nowrap">
                    <p className="text-sm font-medium text-ink-50">{member.name}</p>
                    <p className="font-mono text-[0.65rem] text-ink-400">{person.note}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Phones: activity list */}
          <div className="pt-12 md:hidden">
            <p className="font-display text-2xl text-ink-50">{EXAMPLE_TRIP.name}</p>
            <ul className="mt-5 divide-y divide-white/[0.06] border-y border-white/[0.06]">
              {people.map((person) => {
                const member = MEMBER_BY_ID[person.member]
                return (
                  <li key={person.member} className="flex items-center gap-3 py-3.5">
                    <MemberAvatar member={member} />
                    <p className="text-sm text-ink-200">
                      <span className="font-medium text-ink-50">{member.name}</span> {person.note}
                    </p>
                  </li>
                )
              })}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
