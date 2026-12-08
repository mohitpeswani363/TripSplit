import { ArrowRight, Check, Mail, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { cn } from '@/lib/cn'
import { signUpWithEmail } from '../api/authService'
import { toAuthErrorMessage } from '../lib/authErrors'
import {
  DISPLAY_NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  getPasswordChecks,
  validateDisplayName,
  validateEmail,
  validateNewPassword,
} from '../lib/validation'
import { PasswordField } from './PasswordField'

type FieldErrors = { displayName?: string; email?: string; password?: string }

type SignupFormProps = {
  /** Called when Supabase requires the user to confirm their email before signing in. */
  onConfirmationRequired: (email: string) => void
}

export function SignupForm({ onConfirmationRequired }: SignupFormProps) {
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const errors: FieldErrors = {
      displayName: validateDisplayName(displayName),
      email: validateEmail(email),
      password: validateNewPassword(password),
    }
    setFieldErrors(errors)
    if (errors.displayName || errors.email || errors.password) return

    setSubmitting(true)
    setFormError(null)
    try {
      const result = await signUpWithEmail({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
      })
      if (result.status === 'confirmation_required') {
        onConfirmationRequired(result.email)
        setSubmitting(false)
      }
      // 'signed_in': the auth listener updates state and GuestRoute redirects into the app.
    } catch (error) {
      setFormError(toAuthErrorMessage(error))
      setSubmitting(false)
    }
  }

  const passwordChecks = getPasswordChecks(password)

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && <Alert tone="error">{formError}</Alert>}

      <TextField
        label="Your name"
        name="name"
        icon={UserRound}
        autoComplete="name"
        placeholder="What should trip-mates call you?"
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        error={fieldErrors.displayName}
        disabled={submitting}
        autoFocus
      />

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
      />

      <PasswordField
        label="Password"
        name="new-password"
        autoComplete="new-password"
        placeholder="Create a password"
        maxLength={PASSWORD_MAX_LENGTH}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password}
        disabled={submitting}
        hint={
          <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Password requirements">
            {passwordChecks.map((check) => (
              <li
                key={check.label}
                className={cn(
                  'inline-flex items-center gap-1.5 transition-colors',
                  check.met ? 'text-emerald-300' : 'text-ink-400',
                )}
              >
                <span
                  className={cn(
                    'flex size-3.5 items-center justify-center rounded-full',
                    check.met ? 'bg-emerald-500 text-void-950' : 'ring-1 ring-ink-500',
                  )}
                  aria-hidden
                >
                  {check.met && <Check className="size-2.5" strokeWidth={3} />}
                </span>
                {check.label}
                <span className="sr-only">{check.met ? '(done)' : '(required)'}</span>
              </li>
            ))}
          </ul>
        }
      />

      <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting}>
        {submitting ? 'Creating your account…' : 'Create account'}
        {!submitting && <ArrowRight className="size-4" aria-hidden />}
      </Button>
    </form>
  )
}
