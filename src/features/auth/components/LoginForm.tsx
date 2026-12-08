import { ArrowRight, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { signInWithEmail } from '../api/authService'
import { toAuthErrorMessage } from '../lib/authErrors'
import { validateEmail } from '../lib/validation'
import { PasswordField } from './PasswordField'

type FieldErrors = { email?: string; password?: string }

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const errors: FieldErrors = {
      email: validateEmail(email),
      password: password ? undefined : 'Enter your password.',
    }
    setFieldErrors(errors)
    if (errors.email || errors.password) return

    setSubmitting(true)
    setFormError(null)
    try {
      await signInWithEmail(email.trim(), password)
      // Success: the auth listener updates state and GuestRoute redirects into the app.
    } catch (error) {
      setFormError(toAuthErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && <Alert tone="error">{formError}</Alert>}

      <TextField
        label="Email"
        type="email"
        name="email"
        icon={Mail}
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldErrors.email}
        disabled={submitting}
        autoFocus
      />

      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Your password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password}
        disabled={submitting}
      />

      <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting}>
        {submitting ? 'Logging in…' : 'Log in'}
        {!submitting && <ArrowRight className="size-4" aria-hidden />}
      </Button>
    </form>
  )
}
