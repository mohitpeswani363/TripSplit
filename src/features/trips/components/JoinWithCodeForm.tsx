import { ArrowRight, KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { inviteCodeSchema } from '../lib/inviteCode'

/** Type an invitation code → opens /join/<code>, where the trip preview and Join button live. */
export function JoinWithCodeForm({ initialCode = '' }: { initialCode?: string }) {
  const navigate = useNavigate()
  const [value, setValue] = useState(initialCode)
  const [error, setError] = useState<string>()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = inviteCodeSchema.safeParse(value)
    if (!result.success) {
      setError(result.error.issues[0]?.message)
      return
    }
    navigate(`/join/${result.data}`)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <TextField
        label="Invitation code"
        icon={KeyRound}
        placeholder="ABCDE-FGH23"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="flex-1"
        value={value}
        onChange={(event) => {
          setValue(event.target.value)
          setError(undefined)
        }}
        error={error}
      />
      <Button type="submit" variant="secondary" size="lg" className="sm:mt-[1.85rem]">
        Continue
        <ArrowRight className="size-4" aria-hidden />
      </Button>
    </form>
  )
}
