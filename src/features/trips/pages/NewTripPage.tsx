import { PageHeader } from '@/components/ui/PageHeader'
import { BackLink } from '../components/BackLink'
import { CreateTripForm } from '../components/CreateTripForm'

export function NewTripPage() {
  return (
    <div className="space-y-8">
      <BackLink to="/app/trips">All trips</BackLink>
      <PageHeader
        eyebrow="New trip"
        title="Plan a new journey"
        description="Name your trip and set its route and dates. Shared expenses and settlements will build on it."
      />
      <CreateTripForm />
    </div>
  )
}
