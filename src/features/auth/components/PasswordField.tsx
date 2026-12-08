import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { TextField, type TextFieldProps } from '@/components/ui/TextField'

type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'icon' | 'trailing'>

/** Password input with a show/hide toggle. */
export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      icon={LockKeyhole}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((isVisible) => !isVisible)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="-mr-1.5 flex size-9 items-center justify-center rounded-lg text-ink-400 transition-colors hover:bg-white/[0.06] hover:text-ink-50"
        >
          <Icon className="size-[18px]" aria-hidden />
        </button>
      }
    />
  )
}
