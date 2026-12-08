import { Link } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { LoginForm } from '../components/LoginForm'

export function LoginPage() {
  return (
    <AuthLayout
      eyebrow="Welcome back"
      title={
        <>
          Log in to <span className="text-ember-300 italic">TripSplit</span>
        </>
      }
      subtitle="Pick up where your crew left off: trips, shared costs and balances."
      footer={
        <>
          New to TripSplit?{' '}
          <Link to="/signup" className="font-medium text-ink-50 underline decoration-ember-500/60 underline-offset-4 hover:decoration-ember-300">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthLayout>
  )
}
