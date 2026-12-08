import { ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { AuthLayout } from '../components/AuthLayout'
import { SignupForm } from '../components/SignupForm'

export function SignupPage() {
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null)

  if (confirmationEmail) {
    return (
      <AuthLayout
        eyebrow="Almost there"
        title="Check your inbox"
        subtitle="Confirm your email address to finish creating your TripSplit account."
      >
        <Card className="p-6">
          <div className="flex size-12 items-center justify-center rounded-lg border border-ember-500/30 bg-ember-500/10">
            <MailCheck className="size-6 text-ember-300" aria-hidden />
          </div>
          <p className="mt-5 text-ink-200">
            If an account can be created for <span className="font-medium text-ink-50">{confirmationEmail}</span>,
            you’ll get a confirmation link there shortly.
          </p>
          <p className="mt-3 text-sm text-ink-300">
            Open the link on this device to sign in. Can’t find it? Check your spam folder.
          </p>
        </Card>
        <ButtonLink to="/login" variant="secondary" size="lg" className="mt-6 w-full">
          <ArrowLeft className="size-4" aria-hidden />
          Back to log in
        </ButtonLink>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      eyebrow="Start your journey"
      title={
        <>
          Create your <span className="text-ember-300 italic">account</span>
        </>
      }
      subtitle="Plan trips with friends and split every shared cost fairly."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink-50 underline decoration-ember-500/60 underline-offset-4 hover:decoration-ember-300">
            Log in
          </Link>
        </>
      }
    >
      <SignupForm onConfirmationRequired={setConfirmationEmail} />
    </AuthLayout>
  )
}
