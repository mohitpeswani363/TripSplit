import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Sidebar } from './Sidebar'

type MobileNavDrawerProps = {
  open: boolean
  onClose: () => void
  footer?: ReactNode
}

/** Slide-in navigation for screens smaller than lg. Closes on Escape, backdrop click or navigation. */
export function MobileNavDrawer({ open, onClose, footer }: MobileNavDrawerProps) {
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
      <button
        type="button"
        className="absolute inset-0 bg-void-950/70 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close navigation menu"
        tabIndex={-1}
      />
      <Sidebar
        className="relative flex h-full w-[min(18rem,85vw)] border-r border-white/[0.06] shadow-2xl"
        onNavigate={onClose}
        footer={footer}
        headerAction={
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-lg text-ink-300 hover:bg-white/[0.06] hover:text-ink-50"
            aria-label="Close navigation menu"
            autoFocus
          >
            <X className="size-5" aria-hidden />
          </button>
        }
      />
    </div>
  )
}
