import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ROLES, ROLE_META, mapBackendRole } from '../config/navigation'
import { getCurrentUser, loginUser, logoutUser } from '../services/authService'

const AuthContext = createContext(null)

function getRoleTitle(backendRole) {
  if (backendRole === 'superadmin') return 'Superadmin'
  return backendRole || ROLE_META[ROLES.ADMIN].roleTitle
}

export function AuthProvider({ children }) {
  const [authUser, setAuthUser] = useState(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadSession() {
      try {
        const data = await getCurrentUser()
        if (!cancelled) {
          setAuthUser(data?.user ?? null)
        }
      } catch {
        if (!cancelled) {
          setAuthUser(null)
        }
      } finally {
        if (!cancelled) {
          setIsAuthLoading(false)
        }
      }
    }

    loadSession()
    return () => {
      cancelled = true
    }
  }, [])

  const signIn = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password })
    setAuthUser(data.user)
    return data.user
  }, [])

  const signOut = useCallback(async () => {
    try {
      await logoutUser()
    } catch {
      // Clear local session state even if network request fails
    } finally {
      setAuthUser(null)
    }
  }, [])

  const value = useMemo(() => {
    const backendRole = authUser?.role || null
    const role = backendRole ? mapBackendRole(backendRole) : ROLES.ACCOUNTS_MANAGER
    const isSuperadmin = backendRole === 'superadmin'
    const permissions = authUser?.permissions || {}
    const canManageStaff =
      isSuperadmin || (backendRole === 'Admin' && Boolean(permissions.onboardStaff))

    return {
      role,
      backendRole,
      authUser,
      isAuthenticated: Boolean(authUser),
      isAuthLoading,
      isSuperadmin,
      canManageStaff,
      hasPermission: (key) => isSuperadmin || Boolean(permissions[key]),
      user: {
        id: authUser?.id || '',
        name: authUser?.name || '',
        email: authUser?.email || '',
        employeeCode: authUser?.employeeCode || '',
        roleTitle: getRoleTitle(backendRole),
        permissions,
      },
      signIn,
      signOut,
    }
  }, [authUser, isAuthLoading, signIn, signOut])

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
