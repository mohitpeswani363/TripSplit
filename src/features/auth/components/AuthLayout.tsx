import { HandCoins, ReceiptText, Scale, ShieldCheck, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Globe } from '@/components/three/Globe'
import { Logo } from '@/components/ui/Logo'
import { Eyebrow } from '@/components/ui/PageHeader'

type AuthLayoutProps = {
  eyebrow: string
  title: ReactNode
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

/** Split-screen frame for auth pages: brand story with the globe on the left (desktop), form on the right. */
export function AuthLayout({ eyebrow, title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="min-h-dvh bg-void-950 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <BrandPanel />

      <div className="relative flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-14 xl:px-20">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_0%,rgb(49_91_255/0.1),transparent)] lg:hidden"
          aria-hidden
        />
        <Link to="/" className="relative self-start lg:hidden" aria-label="TripSplit home">
          <Logo />
        </Link>

        <main className="relative mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-10">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-4 font-display text-[2.4rem] leading-[1.05] tracking-tight text-ink-50 sm:text-[2.9rem]">
            {title}
          </h1>
          <p className="mt-3 text-ink-300">{subtitle}</p>
          <div className="mt-9">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-ink-300">{footer}</div>}
        </main>

        <p className="relative flex items-center justify-center gap-2 text-xs text-ink-500">
          <ShieldCheck className="size-3.5" aria-hidden />
          Secured by Supabase Auth. Only your trip-mates see your trips.
        </p>
      </div>
    </div>
  )
}

const highlights: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: ReceiptText, title: 'One shared ledger', text: 'Every booking, meal and cab in one place.' },
  { icon: Scale, title: 'Exact, fair splits', text: 'Equal, exact or by shares, accurate to the paisa.' },
  { icon: HandCoins, title: 'Settle up simply', text: 'See who owes whom and clear it in fewer payments.' },
]

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden border-r border-white/[0.06] bg-void-900 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_75%_35%,rgb(49_91_255/0.16),transparent_70%)]"
        aria-hidden
      />
      <Globe
        variant="compact"
        className="pointer-events-auto absolute top-[6%] -right-[28%] aspect-square w-[95%] [mask-image:radial-gradient(closest-side,black_78%,transparent)]"
      />
      {/* Shades the Earth's left edge so the brand copy above it stays readable. */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-[72%] bg-gradient-to-r from-void-900 via-void-900/75 to-transparent"
        aria-hidden
      />

      <Link to="/" className="relative self-start" aria-label="TripSplit home">
        <Logo />
      </Link>

      <div className="relative max-w-md">
        <Eyebrow>Group travel, settled</Eyebrow>
        <p className="mt-5 font-display text-5xl leading-[1.02] tracking-tight text-ink-50 xl:text-6xl">
          Every journey <span className="text-ember-300 italic">connects.</span>
        </p>
        <ul className="mt-10 space-y-5">
          {highlights.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-void-800/80">
                <Icon className="size-[18px] text-pulse-200" strokeWidth={1.7} aria-hidden />
              </span>
              <span>
                <span className="block font-medium text-ink-50">{title}</span>
                <span className="block text-sm text-ink-300">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative font-mono text-[0.7rem] tracking-wide text-ink-500">Built for the GDG IIT Patna hackathon</p>
    </aside>
  )
}
