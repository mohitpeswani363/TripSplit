import { ArrowLeft, type LucideIcon } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/ui/PageHeader'

type ComingSoonPageProps = {
  icon: LucideIcon
  title: string
  description: string
}

/** Placeholder for sections that will be built in a later milestone. */
export function ComingSoonPage({ icon, title, description }: ComingSoonPageProps) {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="TripSplit" title={title} description={description} />
      <Card>
        <EmptyState
          icon={icon}
          title="Coming soon"
          description="This section is part of an upcoming milestone and isn’t available yet."
          action={
            <ButtonLink to="/app" variant="secondary">
              <ArrowLeft className="size-4" aria-hidden />
              Back to dashboard
            </ButtonLink>
          }
        />
      </Card>
    </div>
  )
}
