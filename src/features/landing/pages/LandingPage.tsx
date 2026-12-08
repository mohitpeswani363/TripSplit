import { HeroSection } from '../components/HeroSection'
import { LandingFooter } from '../components/LandingFooter'
import { LandingNav } from '../components/LandingNav'
import { AnalyticsSection } from '../sections/AnalyticsSection'
import { ExpenseTrackingSection } from '../sections/ExpenseTrackingSection'
import { FinalCtaSection } from '../sections/FinalCtaSection'
import { GroupCollaborationSection } from '../sections/GroupCollaborationSection'
import { HowItWorksSection } from '../sections/HowItWorksSection'
import { JourneyPlannerSection } from '../sections/JourneyPlannerSection'
import { SmartSettlementSection } from '../sections/SmartSettlementSection'

/** Public marketing page at "/". All figures shown are a clearly labelled example trip. */
export function LandingPage() {
  return (
    <div className="relative overflow-x-clip bg-void-950">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-lg focus:bg-void-800 focus:px-4 focus:py-2 focus:text-ink-50"
      >
        Skip to content
      </a>
      <LandingNav />
      <main id="main-content">
        <HeroSection />
        <HowItWorksSection />
        <JourneyPlannerSection />
        <GroupCollaborationSection />
        <ExpenseTrackingSection />
        <SmartSettlementSection />
        <AnalyticsSection />
        <FinalCtaSection />
      </main>
      <LandingFooter />
    </div>
  )
}
