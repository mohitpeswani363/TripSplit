import { useContext } from 'react'
import { AuthContext, type AuthContextValue } from '../context/AuthContext'

/** Access the current user, session, profile and sign-out. Must be used inside <AuthProvider>. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.')
  return context
}
