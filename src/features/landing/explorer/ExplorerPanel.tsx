import { ArrowRight, MapPin } from 'lucide-react'
import type { RefObject } from 'react'
import { DESTINATIONS } from '@/components/three/destinations'
import { cn } from '@/lib/cn'
import { connectedDestinations, formatCoordinates, type ExplorerTarget } from './geo'
import { PreviewBadge } from './PreviewBadge'

type ExplorerPanelProps = {
  target: ExplorerTarget
  selected: number | null
  onSelect: (index: number) => void
  headingId: string
  headingRef: RefObject<HTMLHeadingElement | null>
  className?: string
}

/** Floating information panel: the selected destination, its preview routes, and every destination. */
export function ExplorerPanel({ target, selected, onSelect, headingId, headingRef, className }: ExplorerPanelProps) {
  const destination = selected !== null ? DESTINATIONS[selected] : null
  const neighbours = selected !== null ? connectedDestinations(selected) : []

  return (
    <aside
      aria-label="Destination details"
      className={cn(
        'overflow-y-auto overscroll-contain border border-white/10 bg-void-900/90 shadow-panel backdrop-blur-md',
        className,
      )}
    >
      <div className="p-5">
        <PreviewBadge />

        {destination ? (
          <>
            <p className="mt-5 font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">{destination.country}</p>
            <h2
              id={headingId}
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 font-display text-4xl leading-none text-ink-50 outline-none"
            >
              {destination.name}
            </h2>
            <p className="mt-1 text-sm text-ember-300">{destination.tagline}</p>
            <p className="mt-3 text-sm leading-relaxed text-ink-300">{destination.description}</p>
            <p className="mt-3 flex items-center gap-1.5 font-mono text-xs text-ink-400 tabular">
              <MapPin className="size-3.5" aria-hidden />
              {formatCoordinates(destination)}
            </p>

            {neighbours.length > 0 && (
              <>
                <h3 className="mt-6 font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">Preview routes</h3>
                <ul className="mt-2 space-y-1.5">
                  {neighbours.map((index) => (
                    <li key={index}>
                      <button
                        type="button"
                        onClick={() => onSelect(index)}
                        className="group flex w-full items-center justify-between gap-3 rounded-lg border border-ember-500/25 bg-ember-500/[0.06] px-3 py-2.5 text-left text-sm text-ink-100 transition-colors hover:border-ember-300/50 hover:bg-ember-500/10"
                      >
                        <span>
                          {destination.name} <span className="text-ink-400">→</span> {DESTINATIONS[index].name}
                        </span>
                        <ArrowRight
                          className="size-4 text-ember-300 transition-transform group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        ) : (
          <>
            <p className="mt-5 font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">Region</p>
            <h2
              id={headingId}
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 font-display text-4xl leading-none text-ink-50 outline-none"
            >
              Somewhere new
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-300">
              No preview destinations near here yet. Pick one below to see its routes.
            </p>
            <p className="mt-3 flex items-center gap-1.5 font-mono text-xs text-ink-400 tabular">
              <MapPin className="size-3.5" aria-hidden />
              {formatCoordinates(target)}
            </p>
          </>
        )}

        <h3 className="mt-6 font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">All preview destinations</h3>
        <ul className="mt-2 grid grid-cols-2 gap-1.5">
          {DESTINATIONS.map((item, index) => (
            <li key={item.name}>
              <button
                type="button"
                aria-pressed={selected === index}
                onClick={() => onSelect(index)}
                className={cn(
                  'w-full rounded-md border px-2.5 py-2 text-left text-sm transition-colors',
                  selected === index
                    ? 'border-ember-300/50 bg-ember-500/10 text-ink-50'
                    : 'border-white/8 text-ink-300 hover:border-white/20 hover:text-ink-50',
                )}
              >
                {item.name}
              </button>
            </li>
          ))}
        </ul>

        <p className="mt-5 text-xs leading-relaxed text-ink-500">
          Illustrative destinations and routes for exploring, not anyone&apos;s real trip.
        </p>
      </div>
    </aside>
  )
}
