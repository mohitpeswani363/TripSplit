import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Logo } from '@/components/ui/Logo'

type NotFoundPageProps = {
  /** True outside the app shell (public URLs): renders a full page that links home. */
  standalone?: boolean
}

export function NotFoundPage({ standalone = false }: NotFoundPageProps) {
  const card = (
    <Card className={standalone ? 'w-full max-w-lg' : undefined}>
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="Looks like this route took a wrong turn. Let’s get you back on track."
        action={
          <ButtonLink to={standalone ? '/' : '/app'} variant="primary">
            <ArrowLeft className="size-4" aria-hidden />
            {standalone ? 'Back to home' : 'Back to dashboard'}
          </ButtonLink>
        }
      />
    </Card>
  )

  if (!standalone) return card

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-10 bg-void-950 px-5 py-12">
      <Link to="/" aria-label="TripSplit home">
        <Logo />
      </Link>
      {card}
    </div>
  )
}
