import type { LucideIcon } from 'lucide-react'
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label: string
  icon?: LucideIcon
  /** Validation message. Shown in red and announced to screen readers. */
  error?: string
  /** Helper content shown under the input when there is no error. */
  hint?: ReactNode
  /** Element rendered inside the input on the right (e.g. show-password toggle). */
  trailing?: ReactNode
}

export function TextField({ label, icon: Icon, error, hint, trailing, id, className, ...inputProps }: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-message`
  const hasMessage = Boolean(error || hint)

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-2 block text-[0.8rem] font-medium tracking-wide text-ink-200">
        {label}
      </label>
      <div
        className={cn(
          'group flex h-12 items-center gap-3 rounded-lg border bg-void-800/70 px-3.5 transition-[border-color,box-shadow]',
          error
            ? 'border-red-400/50 focus-within:border-red-300 focus-within:shadow-[0_0_0_3px_rgb(248_113_113/0.15)]'
            : 'border-white/10 hover:border-white/20 focus-within:border-pulse-400/70 focus-within:shadow-[0_0_0_3px_rgb(84_139_255/0.15)]',
        )}
      >
        {Icon && (
          <Icon
            className={cn(
              'size-[18px] shrink-0 transition-colors',
              error ? 'text-red-300' : 'text-ink-400 group-focus-within:text-pulse-200',
            )}
            aria-hidden
          />
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-[0.95rem] text-ink-50 placeholder:text-ink-500 focus:outline-none disabled:opacity-60"
          {...inputProps}
        />
        {trailing}
      </div>
      {error ? (
        <p id={messageId} className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      ) : hint ? (
        <div id={messageId} className="mt-2 text-xs text-ink-400">
          {hint}
        </div>
      ) : null}
    </div>
  )
}
