import { cn } from '@/lib/cn'
import type { ExampleMember } from '../data/exampleTrip'

type MemberAvatarProps = {
  member: ExampleMember
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = {
  sm: 'size-7 text-[0.6rem]',
  md: 'size-9 text-[0.7rem]',
  lg: 'size-12 text-sm',
}

/** Initials avatar for example-trip members. */
export function MemberAvatar({ member, size = 'md', className }: MemberAvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-mono font-medium text-ink-50 ring-2 ring-void-900',
        sizes[size],
        className,
      )}
      style={{ backgroundColor: member.color }}
      aria-hidden
    >
      {member.initials}
    </span>
  )
}
