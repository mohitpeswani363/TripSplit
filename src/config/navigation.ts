import {
  HandCoins,
  LayoutDashboard,
  Map as MapIcon,
  Plane,
  ReceiptText,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  label: string
  to: string
  icon: LucideIcon
  /** Only mark active on an exact path match (used for the dashboard, "/app"). */
  end?: boolean
}

export const primaryNav: NavItem[] = [
  { label: 'Dashboard', to: '/app', icon: LayoutDashboard, end: true },
  { label: 'Trips', to: '/app/trips', icon: Plane },
  { label: 'Expenses', to: '/app/expenses', icon: ReceiptText },
  { label: 'Settlements', to: '/app/settlements', icon: HandCoins },
  { label: 'Map', to: '/app/map', icon: MapIcon },
]

export const secondaryNav: NavItem[] = [{ label: 'Settings', to: '/app/settings', icon: Settings }]
