import { createContext, useContext, useMemo, useState } from 'react'
import { ROLES, ROLE_META } from '../config/navigation'

const AuthContext = createContext(null)

const SESSION_STORAGE_KEY = 'ledgerline_auth_session_v1'

function loadStoredSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function saveStoredSession(session) {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY)
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
    }
  } catch {
    // Ignore storage unavailability
  }
}

function inferRoleFromEmail(email) {
  const localPart = String(email || '').trim().toLowerCase().split('@')[0]
  if (localPart.includes('account') || localPart === 'acmanager') {
    return ROLES.ACCOUNTS_MANAGER
  }
  return ROLES.ADMIN
}

/**
 * Lightweight role/session context.
 * Replace local persistence with real API auth when backend is connected.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => loadStoredSession())

  const value = useMemo(() => {
    const role = session?.role || ROLES.ADMIN
    const meta = ROLE_META[role] || ROLE_META[ROLES.ADMIN]
    const isAuthenticated = Boolean(session?.isAuthenticated)

    const displayName =
      role === ROLES.ADMIN && session?.name ? session.name : meta.userName

    return {
      role,
      isAuthenticated,
      user: {
        name: displayName,
        email: session?.email || '',
        roleTitle: meta.roleTitle,
      },
      signIn: ({ email, name }) => {
        const nextRole = inferRoleFromEmail(email)
        const nextSession = {
          isAuthenticated: true,
          email: email || '',
          name: name || '',
          role: nextRole,
        }
        setSession(nextSession)
        saveStoredSession(nextSession)
      },
      signOut: () => {
        setSession(null)
        saveStoredSession(null)
      },
    }
}, [session])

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
