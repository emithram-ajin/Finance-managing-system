import { createContext, useContext, useMemo, useState } from 'react'
import { ROLES, ROLE_META } from '../config/navigation'

const AuthContext = createContext(null)

/**
 * Lightweight role/session context.
 * Replace the local state with real API auth when backend is connected.
 */
export function AuthProvider({ children }) {
  const [role, setRole] = useState(ROLES.ADMIN)

  const value = useMemo(() => {
    const meta = ROLE_META[role]
    return {
      role,
      user: {
        name: meta.userName,
        roleTitle: meta.roleTitle,
      },
      switchButtonLabel: meta.switchButtonLabel,
      toggleRole: () => setRole(meta.switchTo),
      signOut: () => {
        // Hook up real logout handler here
        console.info('Sign out clicked')
      },
    }
  }, [role])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}
