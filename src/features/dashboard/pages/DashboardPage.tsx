import { HowItWorks } from '../components/HowItWorks'
import { UpcomingTrips } from '../components/UpcomingTrips'
import { WelcomeHero } from '../components/WelcomeHero'

export function DashboardPage() {
  return (
    <div className="space-y-12">
      <WelcomeHero />
      <UpcomingTrips />
      <HowItWorks />
    </div>
  )
}
